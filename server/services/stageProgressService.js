import { Question } from "../models/Question.js";
import { TeamProgress } from "../models/TeamProgress.js";

export const MAIN_STAGES = ["easy", "medium", "hard"];
export const ALL_STAGES = ["easy", "medium", "hard", "bonus"];

export const STAGE_PREREQUISITES = {
  easy: null,
  medium: "easy",
  hard: "medium",
  bonus: "all_main_stages"
};

/**
 * Ensures a TeamProgress document exists for a team.
 */
export async function getOrCreateTeamProgress(teamId) {
  let progress = await TeamProgress.findOne({ teamId });
  if (!progress) {
    progress = await TeamProgress.create({
      teamId,
      stageStatus: {
        easy: "available",
        medium: "locked",
        hard: "locked",
        bonus: "locked"
      },
      completedQuestionIds: [],
      totalScore: 0
    });
  }
  return progress;
}

/**
 * Checks if a specific stage is unlocked for a team.
 */
export function isStageUnlocked(progress, stage) {
  if (!progress?.stageStatus) return false;
  if (Array.isArray(progress?.testingAccess?.unlockedStages) && progress.testingAccess.unlockedStages.includes(stage)) {
    return true;
  }
  const status = progress.stageStatus[stage];
  return status === "available" || status === "completed";
}

/**
 * Returns a human-readable lock explanation for a locked stage.
 */
export function getStageLockReason(stage) {
  switch (stage) {
    case "medium":
      return "Complete Stage 1 (Easy) before accessing Stage 2 (Medium).";
    case "hard":
      return "Complete Stage 2 (Medium) before accessing Stage 3 (Hard).";
    case "bonus":
      return "Complete all three main stages (Easy, Medium, and Hard) to unlock the Bonus Stage.";
    default:
      return "This stage is currently locked.";
  }
}

/**
 * Determines whether a submission marks a question completed/submitted.
 * Teams can submit each question only once: any valid submission (whether
 * evaluated right/wrong or pending rules) marks that question submitted so
 * it cannot be reattempted and counts toward unlocking the next level.
 */
export function shouldMarkQuestionCompleted(evaluation) {
  if (!evaluation) return false;
  return (
    evaluation.validationStatus === "pending_rules" ||
    evaluation.validationStatus === "evaluated" ||
    typeof evaluation.isCorrect === "boolean"
  );
}

/**
 * Recomputes stage completion & sequential unlocks on the server.
 * - Stage 1 (easy) completion unlocks Stage 2 (medium)
 * - Stage 2 (medium) completion unlocks Stage 3 (hard)
 * - Completing easy + medium + hard unlocks Bonus (bonus)
 */
export async function syncStageProgression(progress) {
  const publishedQuestions = await Question.find({ status: "published" })
    .select("_id stage")
    .lean();

  const completedSet = new Set(progress.completedQuestionIds.map((id) => String(id)));

  const questionsByStage = {
    easy: [],
    medium: [],
    hard: [],
    bonus: []
  };

  for (const q of publishedQuestions) {
    if (questionsByStage[q.stage]) {
      questionsByStage[q.stage].push(String(q._id));
    }
  }

  const isStageComplete = (stage) => {
    const stageIds = questionsByStage[stage];
    if (!stageIds || stageIds.length === 0) {
      return false;
    }
    return stageIds.every((id) => completedSet.has(id));
  };

  const unlockedStages = [];
  const now = new Date();
  if (!progress.stageTimings) {
    progress.stageTimings = {
      easy: { startedAt: null, completedAt: null },
      medium: { startedAt: null, completedAt: null },
      hard: { startedAt: null, completedAt: null },
      bonus: { startedAt: null, completedAt: null }
    };
  }

  const markStageCompleted = (stage) => {
    progress.stageStatus[stage] = "completed";
    if (!progress.stageTimings[stage]) {
      progress.stageTimings[stage] = { startedAt: now, completedAt: now };
    } else {
      if (!progress.stageTimings[stage].startedAt) {
        progress.stageTimings[stage].startedAt = now;
      }
      if (!progress.stageTimings[stage].completedAt) {
        progress.stageTimings[stage].completedAt = now;
      }
    }
  };

  const testUnlocked = new Set(progress?.testingAccess?.unlockedStages || []);

  // Easy
  if (isStageComplete("easy")) {
    markStageCompleted("easy");
    if (progress.stageStatus.medium === "locked") {
      progress.stageStatus.medium = "available";
      unlockedStages.push("medium");
    }
  } else if (progress.stageStatus.easy === "locked") {
    progress.stageStatus.easy = "available";
  }

  // Medium
  if ((progress.stageStatus.easy === "completed" || testUnlocked.has("medium")) && isStageComplete("medium")) {
    markStageCompleted("medium");
    if (progress.stageStatus.hard === "locked") {
      progress.stageStatus.hard = "available";
      unlockedStages.push("hard");
    }
  }

  // Hard
  if ((progress.stageStatus.medium === "completed" || testUnlocked.has("hard")) && isStageComplete("hard")) {
    markStageCompleted("hard");
  }

  // Bonus unlocks ONLY after Easy, Medium, and Hard are ALL completed (or granted testing access)
  const allMainCompleted =
    progress.stageStatus.easy === "completed" &&
    progress.stageStatus.medium === "completed" &&
    progress.stageStatus.hard === "completed";

  if (allMainCompleted || testUnlocked.has("bonus")) {
    if (progress.stageStatus.bonus === "locked") {
      progress.stageStatus.bonus = "available";
      unlockedStages.push("bonus");
    } else if (isStageComplete("bonus")) {
      markStageCompleted("bonus");
    }
  }

  await progress.save();
  return { progress, unlockedStages };
}
