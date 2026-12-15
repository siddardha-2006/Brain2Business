import crypto from "node:crypto";
import { getAdminLeaderboard } from "../services/leaderboardService.js";
import { Team } from "../models/Team.js";
import { Question } from "../models/Question.js";
import { TeamProgress } from "../models/TeamProgress.js";
import { Submission } from "../models/Submission.js";
import { EventSettings } from "../models/EventSettings.js";
import { getSyncedEventSettings, serializeEventStatus } from "../utils/eventLifecycle.js";
import { logEvent } from "../utils/logger.js";

export function verifyEventResetSecret(providedKey) {
  const configured = (process.env.EVENT_RESET_SECRET || "B2B-RESET-2026").trim();
  const candidate = String(providedKey ?? "").trim();
  if (!configured || !candidate) return false;

  const expectedBuf = Buffer.from(configured, "utf8");
  const candidateBuf = Buffer.from(candidate, "utf8");
  if (expectedBuf.length !== candidateBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, candidateBuf);
}

export async function getLeaderboard(req, res) {
  const roomId = typeof req.query.roomId === "string" && req.query.roomId.trim() ? req.query.roomId.trim() : null;
  const [leaderboard, settings] = await Promise.all([
    getAdminLeaderboard({ roomId }),
    getSyncedEventSettings()
  ]);

  return res.json({
    scoringStatus: settings?.scoringStatus || "pending_event_rules",
    isCompleted: Boolean(settings?.isCompleted),
    eventSettings: serializeEventStatus(settings),
    roomId,
    leaderboard
  });
}

export async function getAdminOverview(req, res) {
  const [totalTeams, activeTeams, questionsByStage, progresses, settings, leaderboard] =
    await Promise.all([
      Team.countDocuments(),
      Team.countDocuments({ isActive: true }),
      Question.aggregate([
        { $match: { status: { $ne: "archived" } } },
        { $group: { _id: { stage: "$stage", status: "$status" }, count: { $sum: 1 } } }
      ]),
      TeamProgress.find().lean(),
      getSyncedEventSettings(),
      getAdminLeaderboard()
    ]);

  const stageSummary = {
    easy: { published: 0, draft: 0 },
    medium: { published: 0, draft: 0 },
    hard: { published: 0, draft: 0 },
    bonus: { published: 0, draft: 0 }
  };

  let totalQuestions = 0;
  for (const row of questionsByStage) {
    const st = row._id.stage;
    const status = row._id.status;
    if (stageSummary[st] && stageSummary[st][status] !== undefined) {
      stageSummary[st][status] = row.count;
      totalQuestions += row.count;
    }
  }

  const stageCompletions = { easy: 0, medium: 0, hard: 0, bonus: 0 };
  for (const p of progresses) {
    for (const s of ["easy", "medium", "hard", "bonus"]) {
      if (p.stageStatus?.[s] === "completed") {
        stageCompletions[s] += 1;
      }
    }
  }

  return res.json({
    overview: {
      totalTeams,
      activeTeams,
      totalQuestions,
      stageSummary,
      stageCompletions,
      eventSettings: serializeEventStatus(settings),
      leaderboardPreview: leaderboard.slice(0, 5)
    }
  });
}

export async function updateEventSettings(req, res) {
  const { eventName, isActive, isCompleted, durationMinutes } = req.validatedBody;
  const settings = await getSyncedEventSettings();

  if (eventName !== undefined) settings.eventName = eventName.trim();
  if (isActive !== undefined) settings.isActive = isActive;
  if (isCompleted !== undefined) settings.isCompleted = isCompleted;
  if (durationMinutes !== undefined) {
    settings.durationMinutes = durationMinutes;
    if (settings.hasStarted && settings.startedAt && !settings.isCompleted) {
      settings.endsAt = new Date(new Date(settings.startedAt).getTime() + durationMinutes * 60_000);
    }
  }
  await settings.save();

  logEvent("admin_update_event_settings", {
    adminId: req.user.id,
    isActive: settings.isActive,
    isCompleted: settings.isCompleted,
    durationMinutes: settings.durationMinutes
  });

  return res.json({ settings: serializeEventStatus(settings) });
}

export async function startEvent(req, res) {
  const { durationMinutes } = req.validatedBody || {};
  const settings = await getSyncedEventSettings();
  const minutes = durationMinutes || settings.durationMinutes || 150;
  const now = new Date();

  settings.hasStarted = true;
  settings.isActive = true;
  settings.isCompleted = false;
  settings.durationMinutes = minutes;
  settings.startedAt = now;
  settings.endsAt = new Date(now.getTime() + minutes * 60_000);
  await settings.save();

  logEvent("admin_start_event", {
    adminId: req.user.id,
    durationMinutes: minutes,
    startedAt: settings.startedAt,
    endsAt: settings.endsAt
  });

  return res.json({
    message: `Event started for ${minutes} minutes.`,
    settings: serializeEventStatus(settings)
  });
}

export async function resetEventProgress(req, res) {
  const { secretKey, eventName } = req.validatedBody;
  if (!verifyEventResetSecret(secretKey)) {
    return res.status(403).json({ message: "Invalid event reset secret key." });
  }

  const freshStageStatus = {
    easy: "available",
    medium: "locked",
    hard: "locked",
    bonus: "locked"
  };
  const freshStageTimings = {
    easy: { startedAt: null, completedAt: null },
    medium: { startedAt: null, completedAt: null },
    hard: { startedAt: null, completedAt: null },
    bonus: { startedAt: null, completedAt: null }
  };

  const [subDeleteRes, teams] = await Promise.all([
    Submission.deleteMany({}),
    Team.find().select("_id").lean()
  ]);

  await TeamProgress.updateMany(
    {},
    {
      stageStatus: freshStageStatus,
      stageTimings: freshStageTimings,
      testingAccess: { bypassEventWait: false, unlockedStages: [] },
      completedQuestionIds: [],
      totalScore: 0
    }
  );

  // Ensure every registered team has a fresh TeamProgress document
  const existingProgresses = await TeamProgress.find().select("teamId").lean();
  const existingTeamIds = new Set(existingProgresses.map((p) => String(p.teamId)));
  const missingDocs = teams
    .filter((t) => !existingTeamIds.has(String(t._id)))
    .map((t) => ({
      teamId: t._id,
      stageStatus: freshStageStatus,
      stageTimings: freshStageTimings,
      completedQuestionIds: [],
      totalScore: 0
    }));

  if (missingDocs.length > 0) {
    await TeamProgress.insertMany(missingDocs);
  }

  let settings = await EventSettings.findOne();
  if (!settings) {
    settings = new EventSettings();
  }
  if (eventName !== undefined) {
    settings.eventName = eventName.trim();
  }
  settings.isActive = true;
  settings.hasStarted = false;
  settings.isCompleted = false;
  settings.startedAt = null;
  settings.endsAt = null;
  await settings.save();

  logEvent("admin_reset_event", {
    adminId: req.user.id,
    teamsReset: teams.length,
    submissionsCleared: subDeleteRes.deletedCount || 0
  });

  return res.json({
    message: "All teams progress reset. Click Start Event when ready to begin the new event.",
    teamsReset: teams.length,
    submissionsCleared: subDeleteRes.deletedCount || 0,
    settings: serializeEventStatus(settings)
  });
}
