import { Team } from "../models/Team.js";
import { Question } from "../models/Question.js";
import { Submission } from "../models/Submission.js";
import { EventSettings } from "../models/EventSettings.js";
import { evaluateAnswer } from "../services/answerValidationService.js";
import {
  ALL_STAGES,
  getOrCreateTeamProgress,
  getStageLockReason,
  isStageUnlocked,
  shouldMarkQuestionCompleted,
  syncStageProgression
} from "../services/stageProgressService.js";
import { logEvent } from "../utils/logger.js";
import { shuffleQuestionsForTeam } from "../utils/questionShuffle.js";
import { getSyncedEventSettings, serializeEventStatus } from "../utils/eventLifecycle.js";

/**
 * Strips server-private fields (answerConfig) from any question sent to a team.
 */
function sanitizeQuestionForTeam(question, completedSet, latestSubmissionMap) {
  const qId = String(question._id);
  const cfg = question.answerConfig || {};
  const safeAnswerConfig = {};

  if (
    (question.answerType === "mcq" ||
      question.answerType === "multi_mcq" ||
      question.answerType === "fill_blank") &&
    Array.isArray(cfg.options)
  ) {
    // Expose only public choices/word-bank options, never correct answers
    safeAnswerConfig.options = cfg.options;
  }

  if (question.answerType === "fill_blank" && Array.isArray(cfg.blanks)) {
    // Expose only blank labels, prompts, and public choices, never acceptedAnswers
    safeAnswerConfig.blanks = cfg.blanks.map((b, idx) => ({
      label: b.label || `Blank ${idx + 1}`,
      prompt: b.prompt || "",
      choices: Array.isArray(b.choices) ? b.choices : null
    }));
  }

  if (Array.isArray(cfg.tables)) {
    safeAnswerConfig.tables = cfg.tables;
  }

  if (question.answerType === "game" && cfg.gameId) {
    safeAnswerConfig.gameConfig = {
      gameId: cfg.gameId,
      instructions: cfg.instructions || ""
    };
  }

  const latestSubmission = latestSubmissionMap?.get(qId) || null;

  return {
    _id: question._id,
    title: question.title,
    questionText: question.questionText,
    stage: question.stage,
    imageUrl: question.imageUrl,
    imageAlt: question.imageAlt,
    order: question.order,
    answerType: question.answerType,
    options: safeAnswerConfig.options || null,
    blanks: safeAnswerConfig.blanks || null,
    tables: safeAnswerConfig.tables || null,
    gameConfig: safeAnswerConfig.gameConfig || null,
    isCompleted: completedSet.has(qId),
    latestSubmission: latestSubmission
      ? {
          submittedAnswer: latestSubmission.submittedAnswer,
          isCorrect: latestSubmission.isCorrect,
          validationStatus: latestSubmission.validationStatus,
          submittedAt: latestSubmission.submittedAt
        }
      : null
  };
}

async function ensureEventActive() {
  return getSyncedEventSettings();
}

function getEventBlockError(settings, progress = null, stage = null) {
  const hasTestBypass = Boolean(
    progress?.testingAccess?.bypassEventWait ||
      (stage && progress?.testingAccess?.unlockedStages?.includes(stage))
  );
  if (!settings?.hasStarted && !hasTestBypass) {
    return {
      status: 403,
      body: {
        message: "Waiting for the Event Admin to start the event.",
        waitingForStart: true
      }
    };
  }
  if (settings?.isCompleted) {
    return {
      status: 403,
      body: {
        message: "Event time has ended. The competition is now completed.",
        eventCompleted: true
      }
    };
  }
  if (!settings?.isActive) {
    return {
      status: 403,
      body: {
        message: "The event is currently paused or inactive."
      }
    };
  }
  return null;
}

export async function getOwnTeamProfile(req, res) {
  const team = await Team.findById(req.user.id).select("-passwordHash").lean();
  if (!team) {
    return res.status(404).json({ message: "Team not found." });
  }
  return res.json({ team });
}

export async function getOwnProgress(req, res) {
  const [progress, settings, publishedCounts] = await Promise.all([
    getOrCreateTeamProgress(req.user.id),
    ensureEventActive(),
    Question.aggregate([
      { $match: { status: "published" } },
      { $group: { _id: "$stage", count: { $sum: 1 } } }
    ])
  ]);

  const countByStage = { easy: 0, medium: 0, hard: 0, bonus: 0 };
  for (const row of publishedCounts) {
    if (countByStage[row._id] !== undefined) {
      countByStage[row._id] = row.count;
    }
  }

  const completedSet = new Set(progress.completedQuestionIds.map((id) => String(id)));
  const publishedQuestions = await Question.find({ status: "published" })
    .select("_id stage")
    .lean();

  const completedByStage = { easy: 0, medium: 0, hard: 0, bonus: 0 };
  for (const q of publishedQuestions) {
    if (completedSet.has(String(q._id)) && completedByStage[q.stage] !== undefined) {
      completedByStage[q.stage] += 1;
    }
  }

  return res.json({
    event: serializeEventStatus(settings),
    progress: {
      stageStatus: progress.stageStatus,
      completedQuestionIds: progress.completedQuestionIds,
      questionCounts: countByStage,
      completedCounts: completedByStage,
      testingAccess: {
        bypassEventWait: Boolean(progress?.testingAccess?.bypassEventWait),
        unlockedStages: progress?.testingAccess?.unlockedStages || []
      }
    }
  });
}

export async function getOwnScore(req, res) {
  const settings = await ensureEventActive();
  return res.json({
    hidden: true,
    scoringStatus: settings.scoringStatus,
    message: "Coin scores are visible only on the Admin Dashboard."
  });
}

export async function getStageQuestions(req, res) {
  const { stage } = req.params;
  if (!ALL_STAGES.includes(stage)) {
    return res.status(400).json({ message: "Invalid stage requested." });
  }

  const settings = await ensureEventActive();
  const progress = await getOrCreateTeamProgress(req.user.id);
  const blockErr = getEventBlockError(settings, progress, stage);
  if (blockErr) {
    return res.status(blockErr.status).json(blockErr.body);
  }
  if (!isStageUnlocked(progress, stage)) {
    return res.status(403).json({
      message: getStageLockReason(stage),
      locked: true,
      stage
    });
  }

  if (!progress.stageTimings?.[stage]?.startedAt) {
    progress.stageTimings = progress.stageTimings || {};
    progress.stageTimings[stage] = {
      ...(progress.stageTimings[stage]?.toObject?.() || progress.stageTimings[stage] || {}),
      startedAt: new Date(),
      completedAt: progress.stageTimings[stage]?.completedAt || null
    };
    await progress.save();
  }

  const rawQuestions = await Question.find({ stage, status: "published" })
    .select("+answerConfig")
    .sort({ order: 1, createdAt: 1 })
    .lean();

  const questions =
    stage === "bonus" ? rawQuestions : shuffleQuestionsForTeam(rawQuestions, req.user.id, stage);

  const questionIds = questions.map((q) => q._id);
  const submissions = await Submission.find({
    teamId: req.user.id,
    questionId: { $in: questionIds }
  })
    .sort({ submittedAt: -1 })
    .lean();

  const latestSubmissionMap = new Map();
  for (const sub of submissions) {
    const qId = String(sub.questionId);
    if (!latestSubmissionMap.has(qId)) {
      latestSubmissionMap.set(qId, sub);
    }
  }

  const completedSet = new Set(progress.completedQuestionIds.map((id) => String(id)));

  return res.json({
    stage,
    stageStatus: progress.stageStatus[stage],
    scoringStatus: settings.scoringStatus,
    questions: questions.map((q) =>
      sanitizeQuestionForTeam(q, completedSet, latestSubmissionMap)
    )
  });
}

export async function getSingleTeamQuestion(req, res) {
  const settings = await ensureEventActive();
  const question = await Question.findOne({ _id: req.params.id, status: "published" })
    .select("+answerConfig")
    .lean();

  if (!question) {
    return res.status(404).json({ message: "Question not found." });
  }

  const progress = await getOrCreateTeamProgress(req.user.id);
  const blockErr = getEventBlockError(settings, progress, question.stage);
  if (blockErr) {
    return res.status(blockErr.status).json(blockErr.body);
  }
  if (!isStageUnlocked(progress, question.stage)) {
    return res.status(403).json({
      message: getStageLockReason(question.stage),
      locked: true,
      stage: question.stage
    });
  }

  if (!progress.stageTimings?.[question.stage]?.startedAt) {
    progress.stageTimings = progress.stageTimings || {};
    progress.stageTimings[question.stage] = {
      ...(progress.stageTimings[question.stage]?.toObject?.() || progress.stageTimings[question.stage] || {}),
      startedAt: new Date(),
      completedAt: progress.stageTimings[question.stage]?.completedAt || null
    };
  }

  const completedSet = new Set(progress.completedQuestionIds.map((id) => String(id)));
  return res.json({
    question: sanitizeQuestionForTeam(question, completedSet)
  });
}

export async function submitTeamAnswer(req, res) {
  const settings = await ensureEventActive();
  const question = await Question.findOne({ _id: req.params.id, status: "published" })
    .select("+answerConfig")
    .lean();

  if (!question) {
    return res.status(404).json({ message: "Question not found or unavailable." });
  }

  const progress = await getOrCreateTeamProgress(req.user.id);
  const blockErr = getEventBlockError(settings, progress, question.stage);
  if (blockErr) {
    return res.status(blockErr.status).json(blockErr.body);
  }
  if (!isStageUnlocked(progress, question.stage)) {
    return res.status(403).json({
      message: getStageLockReason(question.stage),
      locked: true,
      stage: question.stage
    });
  }

  if (!progress.stageTimings?.[question.stage]?.startedAt) {
    progress.stageTimings = progress.stageTimings || {};
    progress.stageTimings[question.stage] = {
      ...(progress.stageTimings[question.stage]?.toObject?.() || progress.stageTimings[question.stage] || {}),
      startedAt: new Date(),
      completedAt: progress.stageTimings[question.stage]?.completedAt || null
    };
  }

  const qIdStr = String(question._id);
  const alreadySolved = progress.completedQuestionIds.some((id) => String(id) === qIdStr);
  if (alreadySolved) {
    return res.status(409).json({
      message: "This question has already been answered correctly and does not accept another answer.",
      locked: true,
      alreadySolved: true
    });
  }

  const priorWrongAttempts = await Submission.countDocuments({
    teamId: req.user.id,
    questionId: question._id,
    isCorrect: false
  });

  const { answer } = req.validatedBody;
  const evaluation = evaluateAnswer({
    question,
    submittedAnswer: answer,
    priorWrongAttempts
  });

  const submission = await Submission.create({
    teamId: req.user.id,
    questionId: question._id,
    submittedAnswer: answer,
    isCorrect: evaluation.isCorrect,
    awardedScore: evaluation.awardedScore,
    validationStatus: evaluation.validationStatus
  });

  if (shouldMarkQuestionCompleted(evaluation)) {
    progress.completedQuestionIds.push(question._id);
    progress.totalScore += evaluation.awardedScore;
  }

  const nextWrongAttempts =
    evaluation.isCorrect === false ? priorWrongAttempts + 1 : priorWrongAttempts;

  const { progress: updatedProgress, unlockedStages } = await syncStageProgression(progress);

  logEvent("team_submit_answer", {
    teamId: req.user.id,
    questionId: String(question._id),
    stage: question.stage,
    validationStatus: evaluation.validationStatus,
    unlockedStages
  });

  return res.json({
    submission: {
      id: submission._id,
      questionId: question._id,
      isCorrect: submission.isCorrect,
      validationStatus: submission.validationStatus,
      feedback: evaluation.feedback,
      submittedAt: submission.submittedAt
    },
    progress: {
      stageStatus: updatedProgress.stageStatus,
      completedQuestionIds: updatedProgress.completedQuestionIds
    },
    unlockedStages
  });
}
