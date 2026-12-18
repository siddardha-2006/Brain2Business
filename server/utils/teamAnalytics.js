import { resolveQuestionScoring } from "../services/answerValidationService.js";

export const ANALYTICS_STAGES = ["easy", "medium", "hard", "bonus"];

/**
 * Computes per-level start/completion timestamps and solve duration in ms.
 * Prefers explicit TeamProgress.stageTimings and falls back to submission bounds.
 */
export function computeStageTimingStats(
  progress,
  teamSubmissions = [],
  questionStageMap = new Map(),
  allowedStages = ANALYTICS_STAGES
) {
  const stageFilter = new Set(allowedStages || ANALYTICS_STAGES);
  const stageBounds = {
    easy: { minAt: null, maxAt: null },
    medium: { minAt: null, maxAt: null },
    hard: { minAt: null, maxAt: null },
    bonus: { minAt: null, maxAt: null }
  };

  for (const sub of teamSubmissions) {
    const qId = String(sub.questionId?._id || sub.questionId);
    const stage = sub.questionId?.stage || questionStageMap.get(qId);
    if (!stage || !stageBounds[stage] || !sub.submittedAt) continue;

    const ts = new Date(sub.submittedAt).getTime();
    if (Number.isNaN(ts)) continue;
    if (stageBounds[stage].minAt === null || ts < stageBounds[stage].minAt) {
      stageBounds[stage].minAt = ts;
    }
    if (stageBounds[stage].maxAt === null || ts > stageBounds[stage].maxAt) {
      stageBounds[stage].maxAt = ts;
    }
  }

  const stageTimings = {};
  let totalSolveTimeMs = 0;

  for (const stage of ANALYTICS_STAGES) {
    const status = progress?.stageStatus?.[stage] || (stage === "easy" ? "available" : "locked");
    const recorded = progress?.stageTimings?.[stage] || {};
    const rawStart = recorded.startedAt ? new Date(recorded.startedAt).getTime() : stageBounds[stage].minAt;
    const rawEnd = recorded.completedAt
      ? new Date(recorded.completedAt).getTime()
      : status === "completed"
        ? stageBounds[stage].maxAt
        : null;

    const durationMs =
      rawStart !== null && rawEnd !== null && rawEnd >= rawStart ? rawEnd - rawStart : null;

    if (durationMs !== null && stageFilter.has(stage)) {
      totalSolveTimeMs += durationMs;
    }

    stageTimings[stage] = {
      status,
      startedAt: rawStart !== null ? new Date(rawStart).toISOString() : null,
      completedAt: rawEnd !== null ? new Date(rawEnd).toISOString() : null,
      durationMs
    };
  }

  return {
    stageTimings,
    totalSolveTimeMs
  };
}

/**
 * Builds per-question wrong attempts, coins earned, and status for a team.
 */
export function buildTeamQuestionBreakdown(questions = [], progress = null, teamSubmissions = []) {
  const completedSet = new Set((progress?.completedQuestionIds || []).map((id) => String(id)));
  const statsByQuestion = new Map();

  for (const sub of teamSubmissions) {
    const qId = String(sub.questionId?._id || sub.questionId);
    const current = statsByQuestion.get(qId) || {
      wrongAttempts: 0,
      totalAttempts: 0,
      coinsEarned: 0,
      solvedAt: null,
      hasCorrect: false,
      isWrong: false
    };

    current.totalAttempts += 1;
    if (sub.isCorrect === false) {
      current.wrongAttempts += 1;
      current.isWrong = true;
    }
    if (sub.isCorrect === true) {
      current.hasCorrect = true;
    }
    if ((sub.awardedScore || 0) > current.coinsEarned) {
      current.coinsEarned = Number(sub.awardedScore) || 0;
    }
    if (sub.isCorrect === true && sub.submittedAt) {
      current.solvedAt = new Date(sub.submittedAt).toISOString();
    }

    statsByQuestion.set(qId, current);
  }

  const stageRank = { easy: 1, medium: 2, hard: 3, bonus: 4 };
  const sortedQuestions = [...questions].sort((a, b) => {
    const sr = (stageRank[a.stage] || 99) - (stageRank[b.stage] || 99);
    if (sr !== 0) return sr;
    return (a.order || 0) - (b.order || 0);
  });

  let totalWrongAttempts = 0;

  const breakdown = sortedQuestions.map((q) => {
    const qId = String(q._id);
    const st = statsByQuestion.get(qId) || {
      wrongAttempts: 0,
      totalAttempts: 0,
      coinsEarned: 0,
      solvedAt: null,
      hasCorrect: false,
      isWrong: false
    };
    totalWrongAttempts += st.wrongAttempts;

    const { rewardCoins } = resolveQuestionScoring(q);
    const isSubmitted = completedSet.has(qId) || st.totalAttempts > 0;
    const isSolved = st.hasCorrect || (completedSet.has(qId) && !st.isWrong);

    return {
      questionId: qId,
      stage: q.stage,
      order: q.order,
      title: q.title || `Question ${q.order}`,
      answerType: q.answerType,
      maxCoins: rewardCoins,
      isSubmitted,
      isSolved,
      isWrongOnly: !st.hasCorrect && st.isWrong,
      wrongAttempts: st.wrongAttempts,
      totalAttempts: st.totalAttempts,
      coinsEarned: st.coinsEarned,
      solvedAt: st.solvedAt
    };
  });

  return {
    questionBreakdown: breakdown,
    totalWrongAttempts
  };
}

/**
 * Evaluates leaderboard rankings using:
 * 1. Total Coins (higher first — already reflects per-question penalties)
 * 2. Completed Stages (more first)
 * 3. Completed Questions (more first)
 * 4. Total Wrong Attempts (fewer first)
 * 5. Total Level Solve Time (faster first among teams with measured level times)
 */
export function sortLeaderboardRows(rows = []) {
  return [...rows].sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if (b.completedStagesCount !== a.completedStagesCount) {
      return b.completedStagesCount - a.completedStagesCount;
    }
    if (b.completedQuestionsCount !== a.completedQuestionsCount) {
      return b.completedQuestionsCount - a.completedQuestionsCount;
    }
    const wrongA = a.totalWrongAttempts ?? 0;
    const wrongB = b.totalWrongAttempts ?? 0;
    if (wrongA !== wrongB) return wrongA - wrongB;

    const timeA = a.totalSolveTimeMs > 0 ? a.totalSolveTimeMs : Number.MAX_SAFE_INTEGER;
    const timeB = b.totalSolveTimeMs > 0 ? b.totalSolveTimeMs : Number.MAX_SAFE_INTEGER;
    if (timeA !== timeB) return timeA - timeB;

    return new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
  });
}
