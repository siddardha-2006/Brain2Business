import { Team } from "../models/Team.js";
import { TeamProgress } from "../models/TeamProgress.js";

/**
 * Modular Leaderboard & Ranking Service
 * Supports combined all-rooms ranking (default) or per-room ranking (`roomId`).
 */
export async function getAdminLeaderboard({ roomId } = {}) {
  const teamFilter = roomId ? { roomId } : {};

  const [teams, progresses] = await Promise.all([
    Team.find(teamFilter)
      .select("name members logoUrl username roomId isActive createdAt")
      .populate("roomId", "name code")
      .lean(),
    TeamProgress.find().lean()
  ]);

  const progressMap = new Map(progresses.map((p) => [String(p.teamId), p]));

  const rows = teams.map((team) => {
    const progress = progressMap.get(String(team._id));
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
      stageStatus,
      completedStagesCount,
      completedQuestionsCount,
      updatedAt: progress?.updatedAt || team.createdAt
    };
  });

  rows.sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if (b.completedStagesCount !== a.completedStagesCount) {
      return b.completedStagesCount - a.completedStagesCount;
    }
    if (b.completedQuestionsCount !== a.completedQuestionsCount) {
      return b.completedQuestionsCount - a.completedQuestionsCount;
    }
    return new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
  });

  return rows.map((row, index) => ({
    rank: index + 1,
    ...row
  }));
}
