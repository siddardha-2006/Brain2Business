import { getAdminLeaderboard } from "../services/leaderboardService.js";
import { Team } from "../models/Team.js";
import { Question } from "../models/Question.js";
import { TeamProgress } from "../models/TeamProgress.js";
import { EventSettings } from "../models/EventSettings.js";
import { logEvent } from "../utils/logger.js";

export async function getLeaderboard(req, res) {
  const roomId = typeof req.query.roomId === "string" && req.query.roomId.trim() ? req.query.roomId.trim() : null;
  const leaderboard = await getAdminLeaderboard({ roomId });
  const settings = await EventSettings.findOne().lean();

  return res.json({
    scoringStatus: settings?.scoringStatus || "pending_event_rules",
    isCompleted: Boolean(settings?.isCompleted),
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
      EventSettings.findOne().lean(),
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
      eventSettings: settings || {
        eventName: "Brain to Business",
        isActive: true,
        scoringStatus: "pending_event_rules"
      },
      leaderboardPreview: leaderboard.slice(0, 5)
    }
  });
}

export async function updateEventSettings(req, res) {
  const { eventName, isActive, isCompleted } = req.validatedBody;
  let settings = await EventSettings.findOne();
  if (!settings) {
    settings = new EventSettings();
  }

  if (eventName !== undefined) settings.eventName = eventName.trim();
  if (isActive !== undefined) settings.isActive = isActive;
  if (isCompleted !== undefined) settings.isCompleted = isCompleted;
  await settings.save();

  logEvent("admin_update_event_settings", {
    adminId: req.user.id,
    isActive: settings.isActive,
    isCompleted: settings.isCompleted
  });

  return res.json({ settings });
}
