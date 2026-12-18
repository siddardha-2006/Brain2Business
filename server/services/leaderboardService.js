import { Team } from "../models/Team.js";
import { TeamProgress } from "../models/TeamProgress.js";
import { Question } from "../models/Question.js";
import { Submission } from "../models/Submission.js";
import { computeStageTimingStats, sortLeaderboardRows } from "../utils/teamAnalytics.js";

const ALL_STAGES = ["easy", "medium", "hard", "bonus"];

function computeScoreFromSubmissions(filteredSubs = []) {
  const bestByQuestion = new Map();
  for (const sub of filteredSubs) {
    const qId = String(sub.questionId);
    const pts = Number(sub.awardedScore || 0);
    const prev = bestByQuestion.get(qId) || 0;
    if (pts > prev) bestByQuestion.set(qId, pts);
  }
  let sum = 0;
  for (const val of bestByQuestion.values()) sum += val;
  return sum;
}

/**
 * Modular Leaderboard & Ranking Service
 * Evaluates rankings based on:
 * 1. Total Coins
 * 2. Completed Stages
 * 3. Completed Questions
 * 4. Fewer Wrong Attempts
 * 5. Faster Total Solve Time across completed stages
 * Supports combined all-rooms ranking (default), per-room ranking (`roomId`),
 * and stage-cutoff filtering (`stages` e.g. ["easy"] or ["easy", "medium"]).
 */
export async function getAdminLeaderboard({ roomId, stages = null } = {}) {
  if (Array.isArray(stages) && stages.length === 0) {
    return [];
  }

  const teamFilter = roomId ? { roomId } : {};
  const allowedStages = Array.isArray(stages) ? stages : ALL_STAGES;
  const allowedStageSet = new Set(allowedStages);
  const isStageFiltered = Array.isArray(stages);

  const [teams, progresses, publishedQuestions, submissions] = await Promise.all([
    Team.find(teamFilter)
      .select("name members logoUrl username roomId isActive createdAt")
      .populate("roomId", "name code")
      .lean(),
    TeamProgress.find().lean(),
    Question.find({ status: "published" }).select("_id stage").lean(),
    Submission.find().select("teamId questionId isCorrect awardedScore submittedAt").lean()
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
    const allTeamSubs = subsByTeam.get(String(team._id)) || [];
    const teamSubs = isStageFiltered
      ? allTeamSubs.filter((s) => allowedStageSet.has(questionStageMap.get(String(s.questionId))))
      : allTeamSubs;

    const stageStatus = progress?.stageStatus || {
      easy: "available",
      medium: "locked",
      hard: "locked",
      bonus: "locked"
    };

    const completedStagesCount = allowedStages.filter(
      (s) => stageStatus[s] === "completed"
    ).length;

    const completedIds = progress?.completedQuestionIds || [];
    const completedQuestionsCount = isStageFiltered
      ? completedIds.filter((qId) => allowedStageSet.has(questionStageMap.get(String(qId)))).length
      : completedIds.length;

    const totalWrongAttempts = teamSubs.filter((s) => s.isCorrect === false).length;
    const totalScore = isStageFiltered
      ? computeScoreFromSubmissions(teamSubs)
      : (progress?.totalScore ?? 0);

    const { stageTimings, totalSolveTimeMs } = computeStageTimingStats(
      progress,
      teamSubs,
      questionStageMap,
      allowedStages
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
      totalScore,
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
