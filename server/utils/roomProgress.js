export const ROOM_STAGES = ["easy", "medium", "hard", "bonus"];

export function resolveCurrentStage(stageStatus = {}) {
  for (const s of ROOM_STAGES) {
    if (stageStatus[s] === "available") return s;
  }
  if (ROOM_STAGES.every((s) => stageStatus[s] === "completed")) return "completed";
  return "easy";
}

function toPct(solved, total) {
  if (!total || total <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((solved / total) * 100)));
}

/**
 * Computes round-specific completion percentages and active-round progress
 * so Room Admin cards track the current round only and reset to 0% when
 * a team advances into a newly unlocked round.
 */
export function computeTeamRoundProgress({
  stageStatus = {},
  stageSolved = {},
  stageTotals = {},
  completedQuestionsCount = 0,
  totalPublishedQuestions = 0
} = {}) {
  const currentStage = resolveCurrentStage(stageStatus);

  const stagePct = {};
  for (const stage of ROOM_STAGES) {
    const solved = Number(stageSolved[stage] || 0);
    const total = Number(stageTotals[stage] || 0);
    stagePct[stage] = stageStatus[stage] === "completed" && total > 0 ? 100 : toPct(solved, total);
  }

  if (currentStage === "completed") {
    return {
      currentStage,
      stagePct,
      currentRoundSolved: completedQuestionsCount,
      currentRoundTotal: totalPublishedQuestions,
      currentRoundPct: 100
    };
  }

  const currentRoundSolved = Number(stageSolved[currentStage] || 0);
  const currentRoundTotal = Number(stageTotals[currentStage] || 0);
  const currentRoundPct = toPct(currentRoundSolved, currentRoundTotal);

  return {
    currentStage,
    stagePct,
    currentRoundSolved,
    currentRoundTotal,
    currentRoundPct
  };
}

/**
 * Evaluates cumulative stage-gated leaderboard visibility for a Room Admin:
 * - Stage S unlocks in the room leaderboard ONLY once every active team in that room
 *   has completed Stage S (and all preceding stages sequentially).
 * - Reports how many teams remain to complete the next stage.
 */
export function computeRoomLeaderboardGate(roomTeams = []) {
  const activeTeams = roomTeams.filter((t) => t.isActive !== false);
  const pool = activeTeams.length > 0 ? activeTeams : roomTeams;
  const totalTeams = pool.length;

  const stageCounts = {};
  for (const stage of ROOM_STAGES) {
    const completed = pool.filter((t) => t.stageStatus?.[stage] === "completed").length;
    const remaining = Math.max(0, totalTeams - completed);
    stageCounts[stage] = {
      completed,
      remaining,
      total: totalTeams
    };
  }

  let unlockedUpToStage = null;
  const includedStages = [];

  if (totalTeams > 0) {
    for (const stage of ROOM_STAGES) {
      if (stageCounts[stage].remaining === 0) {
        unlockedUpToStage = stage;
        includedStages.push(stage);
      } else {
        break;
      }
    }
  }

  const nextStage =
    includedStages.length < ROOM_STAGES.length ? ROOM_STAGES[includedStages.length] : null;
  const remainingToUnlockNext = nextStage ? stageCounts[nextStage].remaining : 0;

  return {
    totalTeams,
    leaderboardUnlocked: Boolean(unlockedUpToStage),
    unlockedUpToStage,
    includedStages,
    nextStage,
    remainingToUnlockNext,
    stageCounts
  };
}
