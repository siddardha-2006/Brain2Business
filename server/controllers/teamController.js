import bcrypt from "bcrypt";
import { Team } from "../models/Team.js";
import { Room } from "../models/Room.js";
import { TeamProgress } from "../models/TeamProgress.js";
import { Question } from "../models/Question.js";
import { Submission } from "../models/Submission.js";
import { getOrCreateTeamProgress } from "../services/stageProgressService.js";
import {
  buildTeamQuestionBreakdown,
  computeStageTimingStats
} from "../utils/teamAnalytics.js";
import { validateAndNormalizeImageUrl } from "../utils/urlValidator.js";
import { logEvent } from "../utils/logger.js";

const BCRYPT_ROUNDS = 12;

export async function createTeam(req, res) {
  const { name, members, logoUrl, username, password, roomId, isActive } = req.validatedBody;

  const urlCheck = validateAndNormalizeImageUrl(logoUrl);
  if (!urlCheck.valid) {
    return res.status(400).json({ message: urlCheck.error });
  }

  let resolvedRoomId = null;
  if (roomId) {
    const room = await Room.findById(roomId);
    if (!room) {
      return res.status(404).json({ message: "Selected room not found." });
    }
    const count = await Team.countDocuments({ roomId: room._id });
    if (count >= room.capacity) {
      return res.status(400).json({
        message: `${room.name} is already full (${count}/${room.capacity} teams).`
      });
    }
    resolvedRoomId = room._id;
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const team = await Team.create({
    name: name.trim(),
    members: members.map((m) => m.trim()).filter(Boolean),
    logoUrl: urlCheck.url,
    username: username.trim().toLowerCase(),
    passwordHash,
    roomId: resolvedRoomId,
    isActive: isActive ?? true
  });

  await getOrCreateTeamProgress(team._id);

  logEvent("admin_create_team", {
    adminId: req.user.id,
    teamId: String(team._id),
    username: team.username
  });

  return res.status(201).json({
    team: {
      _id: team._id,
      name: team.name,
      members: team.members,
      logoUrl: team.logoUrl,
      username: team.username,
      roomId: team.roomId,
      isActive: team.isActive,
      createdAt: team.createdAt,
      updatedAt: team.updatedAt
    }
  });
}

export async function listTeams(req, res) {
  const filter = req.query.roomId ? { roomId: req.query.roomId } : {};
  const [teams, progresses, publishedQuestions, submissions] = await Promise.all([
    Team.find(filter)
      .select("-passwordHash")
      .populate("roomId", "name code capacity")
      .sort({ createdAt: -1 })
      .lean(),
    TeamProgress.find().lean(),
    Question.find({ status: "published" }).select("_id stage").lean(),
    Submission.find().select("teamId questionId isCorrect submittedAt").lean()
  ]);

  const progressMap = new Map(progresses.map((p) => [String(p.teamId), p]));
  const questionStageMap = new Map(publishedQuestions.map((q) => [String(q._id), q.stage]));
  const subsByTeam = new Map();

  for (const sub of submissions) {
    const tId = String(sub.teamId);
    if (!subsByTeam.has(tId)) subsByTeam.set(tId, []);
    subsByTeam.get(tId).push(sub);
  }

  const enriched = teams.map((team) => {
    const progress = progressMap.get(String(team._id));
    const teamSubs = subsByTeam.get(String(team._id)) || [];
    const totalWrongAttempts = teamSubs.filter((s) => s.isCorrect === false).length;
    const { stageTimings, totalSolveTimeMs } = computeStageTimingStats(
      progress,
      teamSubs,
      questionStageMap
    );

    return {
      ...team,
      progress: progress
        ? {
            stageStatus: progress.stageStatus,
            testingAccess: progress.testingAccess || { bypassEventWait: false, unlockedStages: [] },
            completedQuestionCount: progress.completedQuestionIds?.length || 0,
            totalScore: progress.totalScore,
            totalWrongAttempts,
            totalSolveTimeMs,
            stageTimings
          }
        : null
    };
  });

  return res.json({ teams: enriched });
}

export async function getTeamById(req, res) {
  const team = await Team.findById(req.params.id).select("-passwordHash").lean();
  if (!team) {
    return res.status(404).json({ message: "Team not found." });
  }
  const progress = await TeamProgress.findOne({ teamId: team._id }).lean();
  return res.json({ team, progress });
}

export async function updateTeam(req, res) {
  const { name, members, logoUrl, username, roomId, isActive } = req.validatedBody;
  const team = await Team.findById(req.params.id);
  if (!team) {
    return res.status(404).json({ message: "Team not found." });
  }

  if (logoUrl !== undefined) {
    const urlCheck = validateAndNormalizeImageUrl(logoUrl);
    if (!urlCheck.valid) {
      return res.status(400).json({ message: urlCheck.error });
    }
    team.logoUrl = urlCheck.url;
  }

  if (roomId !== undefined) {
    if (!roomId) {
      team.roomId = null;
    } else if (String(team.roomId || "") !== String(roomId)) {
      const room = await Room.findById(roomId);
      if (!room) {
        return res.status(404).json({ message: "Selected room not found." });
      }
      const count = await Team.countDocuments({ roomId: room._id, _id: { $ne: team._id } });
      if (count >= room.capacity) {
        return res.status(400).json({
          message: `${room.name} is already full (${count}/${room.capacity} teams).`
        });
      }
      team.roomId = room._id;
    }
  }

  if (name !== undefined) team.name = name.trim();
  if (members !== undefined) team.members = members.map((m) => m.trim()).filter(Boolean);
  if (username !== undefined) team.username = username.trim().toLowerCase();
  if (isActive !== undefined) team.isActive = isActive;

  await team.save();

  logEvent("admin_update_team", {
    adminId: req.user.id,
    teamId: String(team._id),
    isActive: team.isActive
  });

  const safeTeam = team.toObject();
  delete safeTeam.passwordHash;
  return res.json({ team: safeTeam });
}

export async function deactivateOrDeleteTeam(req, res) {
  const team = await Team.findById(req.params.id);
  if (!team) {
    return res.status(404).json({ message: "Team not found." });
  }

  // Prefer deactivation over permanent deletion to preserve event records
  team.isActive = false;
  await team.save();

  logEvent("admin_deactivate_team", {
    adminId: req.user.id,
    teamId: String(team._id)
  });

  return res.json({
    message: "Team deactivated successfully.",
    team: {
      _id: team._id,
      name: team.name,
      isActive: team.isActive
    }
  });
}

export async function resetTeamPassword(req, res) {
  const { password } = req.validatedBody;
  const team = await Team.findById(req.params.id);
  if (!team) {
    return res.status(404).json({ message: "Team not found." });
  }

  team.passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  await team.save();

  logEvent("admin_reset_team_password", {
    adminId: req.user.id,
    teamId: String(team._id)
  });

  return res.json({ message: "Team password reset successfully." });
}

export async function getTeamProgressForAdmin(req, res) {
  const team = await Team.findById(req.params.id)
    .select("-passwordHash")
    .populate("roomId", "name code")
    .lean();
  if (!team) {
    return res.status(404).json({ message: "Team not found." });
  }

  const [progress, publishedQuestions, allSubmissions] = await Promise.all([
    getOrCreateTeamProgress(team._id),
    Question.find({ status: "published" })
      .select("+answerConfig")
      .sort({ stage: 1, order: 1, createdAt: 1 })
      .lean(),
    Submission.find({ teamId: team._id })
      .populate("questionId", "title stage order")
      .sort({ submittedAt: -1 })
      .lean()
  ]);

  const questionStageMap = new Map(publishedQuestions.map((q) => [String(q._id), q.stage]));
  const { stageTimings, totalSolveTimeMs } = computeStageTimingStats(
    progress,
    allSubmissions,
    questionStageMap
  );
  const { questionBreakdown, totalWrongAttempts } = buildTeamQuestionBreakdown(
    publishedQuestions,
    progress,
    allSubmissions
  );

  return res.json({
    team,
    progress,
    stageTimings,
    totalSolveTimeMs,
    totalWrongAttempts,
    questionBreakdown,
    submissions: allSubmissions.slice(0, 50)
  });
}

export async function updateTeamStageAccess(req, res) {
  const team = await Team.findById(req.params.id);
  if (!team) {
    return res.status(404).json({ message: "Team not found." });
  }

  const { stages = [], bypassEventWait } = req.validatedBody;
  const progress = await getOrCreateTeamProgress(team._id);
  const validStages = ["easy", "medium", "hard", "bonus"];
  const selectedSet = new Set(stages.filter((s) => validStages.includes(s)));

  progress.testingAccess = {
    bypassEventWait:
      bypassEventWait !== undefined ? Boolean(bypassEventWait) : selectedSet.size > 0,
    unlockedStages: Array.from(selectedSet)
  };

  for (const st of validStages) {
    if (selectedSet.has(st)) {
      if (progress.stageStatus[st] === "locked") {
        progress.stageStatus[st] = "available";
      }
    } else if (progress.stageStatus[st] !== "completed") {
      // Restore normal baseline progression when testing override is removed
      if (st === "easy") {
        progress.stageStatus.easy = "available";
      } else if (st === "medium") {
        progress.stageStatus.medium =
          progress.stageStatus.easy === "completed" ? "available" : "locked";
      } else if (st === "hard") {
        progress.stageStatus.hard =
          progress.stageStatus.medium === "completed" ? "available" : "locked";
      } else if (st === "bonus") {
        const allMain =
          progress.stageStatus.easy === "completed" &&
          progress.stageStatus.medium === "completed" &&
          progress.stageStatus.hard === "completed";
        progress.stageStatus.bonus = allMain ? "available" : "locked";
      }
    }
  }

  await progress.save();

  logEvent("admin_update_team_stage_access", {
    adminId: req.user.id,
    teamId: String(team._id),
    unlockedStages: progress.testingAccess.unlockedStages,
    bypassEventWait: progress.testingAccess.bypassEventWait
  });

  return res.json({
    message: `Updated testing round access for ${team.name}.`,
    progress
  });
}
