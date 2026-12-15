import { Team } from "../models/Team.js";
import { TeamProgress } from "../models/TeamProgress.js";
import { Question } from "../models/Question.js";
import { Submission } from "../models/Submission.js";
import { computeStageTimingStats, sortLeaderboardRows } from "../utils/teamAnalytics.js";

/**
 * Modular Leaderboard & Ranking Service
 * Evaluates rankings based on:
 * 1. Total Coins (reflects question rewards minus wrong-attempt penalties)
 * 2. Completed Stages
 * 3. Completed Questions
 * 4. Fewer Wrong Attempts
 * 5. Faster Total Solve Time across completed stages
 * Supports combined all-rooms ranking (default) or per-room ranking (`roomId`).
 */
export async function getAdminLeaderboard({ roomId } = {}) {
  const teamFilter = roomId ? { roomId } : {};

  const [teams, progresses, publishedQuestions, submissions] = await Promise.all([
    Team.find(teamFilter)
      .select("name members logoUrl username roomId isActive createdAt")
      .populate("roomId", "name code")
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

  const rows = teams.map((team) => {
    const progress = progressMap.get(String(team._id));
    const teamSubs = subsByTeam.get(String(team._id)) || [];
    const stageStatus = progress?.stageStatus || {
      easy: "available",
      medium: "locked",
      hard: "locked",
      bonus: "locked"
    };

    const completedStagesCount = ["easy", "medium", "hard", "bonus"].filter(
      (s) => stageStatus[s] === "completed"
    ).length;

    const completedQuestionsCount = progress?.completedQuestionIds?.length || 0;
    const totalWrongAttempts = teamSubs.filter((s) => s.isCorrect === false).length;
    const { stageTimings, totalSolveTimeMs } = computeStageTimingStats(
      progress,
      teamSubs,
      questionStageMap
    );

    return {
      teamId: team._id,
      name: team.name,
      members: team.members,
      logoUrl: team.logoUrl,
      username: team.username,
      roomId: team.roomId?._id ? String(team.roomId._id) : null,
      roomName: team.roomId?.name || "Unassigned",
      roomCode: team.roomId?.code || "",
      isActive: team.isActive,
      totalScore: progress?.totalScore ?? 0,
      totalWrongAttempts,
      totalSolveTimeMs,
      stageTimings,
      stageStatus,
      completedStagesCount,
      completedQuestionsCount,
      updatedAt: progress?.updatedAt || team.createdAt
    };
  });

  const sorted = sortLeaderboardRows(rows);

  return sorted.map((row, index) => ({
    rank: index + 1,
    ...row
  }));
}
