/**
 * Modular Answer Validation & Scoring Service
 * Supports: pending, text, numeric, mcq, multi_mcq, fill_blank, and game.
 *
 * Coin Rules:
 * - Each Easy question initially carries 500 Coins (`points: 500`).
 * - Any option-selecting question (`mcq`, `multi_mcq`, or any question with `options`
 *   such as word-bank `fill_blank`) starts at 500 Coins and drops by 50 Coins on
 *   each wrong submission (`Math.max(0, 500 - wrongAttempts * 50)`).
 */

export function resolveQuestionScoring(question = {}, priorWrongAttempts = 0) {
  const stage = question?.stage;
  const type = question?.answerType || "pending";
  const cfg = question?.answerConfig || {};
  const hasOptions = Array.isArray(cfg.options) && cfg.options.length > 0;
  const hasPerBlankChoices =
    Array.isArray(cfg.blanks) &&
    cfg.blanks.some((b) => Array.isArray(b.choices) && b.choices.length > 0);

  const rewardCoins =
    question?.points !== undefined && question?.points !== null
      ? Number(question.points)
      : stage === "easy"
        ? 500
        : stage === "medium"
          ? 1000
          : stage === "hard"
            ? 1500
            : stage === "bonus"
              ? 10000
              : 0;

  const isOptionSelecting =
    type === "mcq" || type === "multi_mcq" || hasOptions || hasPerBlankChoices;
  const wrongPenaltyCoins =
    stage === "bonus"
      ? 0
      : stage === "hard"
        ? question?.wrongPenalty !== undefined && question?.wrongPenalty !== null && Number(question.wrongPenalty) > 0
          ? Number(question.wrongPenalty)
          : 150
        : question?.wrongPenalty !== undefined && question?.wrongPenalty !== null
          ? Number(question.wrongPenalty)
          : isOptionSelecting
            ? stage === "medium"
              ? 100
              : 50
            : 0;

  const wrongCount = Math.max(0, Number(priorWrongAttempts) || 0);
  const remainingCoins = Math.max(0, rewardCoins - wrongCount * wrongPenaltyCoins);

  return {
    rewardCoins,
    wrongPenaltyCoins,
    remainingCoins,
    isOptionSelecting
  };
}

function normalizeText(val, caseSensitive = false) {
  const cleaned = String(val ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return caseSensitive ? cleaned : cleaned.toLowerCase();
}

function withCoinOutcome(base, question, priorWrongAttempts = 0) {
  const { rewardCoins, wrongPenaltyCoins, remainingCoins } = resolveQuestionScoring(
    question,
    priorWrongAttempts
  );

  if (base.validationStatus === "pending_rules") {
    return { ...base, remainingCoins };
  }

  if (base.isCorrect === true) {
    return {
      ...base,
      awardedScore: remainingCoins,
      remainingCoins
    };
  }

  if (base.isCorrect === false) {
    const nextRemaining = Math.max(0, rewardCoins - (Number(priorWrongAttempts) + 1) * wrongPenaltyCoins);
    return {
      ...base,
      awardedScore: 0,
      remainingCoins: nextRemaining,
      wrongPenaltyCoins,
      feedback:
        wrongPenaltyCoins > 0
          ? `${base.feedback} Please try again.`
          : base.feedback
    };
  }

  return { ...base, remainingCoins };
}

const validators = {
  pending: () => ({
    isCorrect: null,
    awardedScore: 0,
    validationStatus: "pending_rules",
    feedback: "Answer recorded. Scoring and final validation rules are pending event finalization."
  }),

  text: (submittedAnswer, answerConfig = {}) => {
    const rawExpected = answerConfig.acceptedAnswers ?? answerConfig.expected;
    if (rawExpected === undefined || rawExpected === null || rawExpected === "") {
      return validators.pending();
    }

    const caseSensitive = Boolean(answerConfig.caseSensitive);
    const userVal = normalizeText(submittedAnswer, caseSensitive);
    const acceptedList = Array.isArray(rawExpected) ? rawExpected : [rawExpected];
    const isCorrect = acceptedList.some((item) => normalizeText(item, caseSensitive) === userVal);

    return {
      isCorrect,
      awardedScore: 0,
      validationStatus: "evaluated",
      feedback: isCorrect
        ? "Correct answer! Puzzle piece unlocked."
        : "Incorrect answer. Check your spelling and try again."
    };
  },

  numeric: (submittedAnswer, answerConfig = {}) => {
    if (answerConfig.expected === undefined || answerConfig.expected === null) {
      return validators.pending();
    }

    const parsed = Number(submittedAnswer);
    const expected = Number(answerConfig.expected);
    const tolerance = Number(answerConfig.tolerance ?? 0);

    if (Number.isNaN(parsed) || Number.isNaN(expected)) {
      return {
        isCorrect: false,
        awardedScore: 0,
        validationStatus: "evaluated",
        feedback: "Invalid numeric answer."
      };
    }

    const isCorrect = Math.abs(parsed - expected) <= tolerance;
    return {
      isCorrect,
      awardedScore: 0,
      validationStatus: "evaluated",
      feedback: isCorrect
        ? "Correct numeric answer! Puzzle piece unlocked."
        : "Incorrect numeric answer. Try again."
    };
  },

  mcq: (submittedAnswer, answerConfig = {}) => {
    if (answerConfig.correctOption === undefined || answerConfig.correctOption === null) {
      return validators.pending();
    }

    const isCorrect =
      String(submittedAnswer ?? "").trim() === String(answerConfig.correctOption).trim();
    return {
      isCorrect,
      awardedScore: 0,
      validationStatus: "evaluated",
      feedback: isCorrect
        ? "Correct choice! Puzzle piece unlocked."
        : "Incorrect option selected."
    };
  },

  multi_mcq: (submittedAnswer, answerConfig = {}) => {
    const expectedList = Array.isArray(answerConfig.correctOptions)
      ? answerConfig.correctOptions
      : [];
    if (expectedList.length === 0) {
      return validators.pending();
    }

    const rawSubmitted = Array.isArray(submittedAnswer)
      ? submittedAnswer
      : String(submittedAnswer ?? "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

    const expectedSet = new Set(expectedList.map((o) => normalizeText(o, false)));
    const submittedSet = new Set(rawSubmitted.map((o) => normalizeText(o, false)));

    const isCorrect =
      expectedSet.size === submittedSet.size &&
      Array.from(expectedSet).every((opt) => submittedSet.has(opt));

    return {
      isCorrect,
      awardedScore: 0,
      validationStatus: "evaluated",
      feedback: isCorrect
        ? "All correct options selected! Puzzle piece unlocked."
        : "Incorrect option selection."
    };
  },

  fill_blank: (submittedAnswer, answerConfig = {}) => {
    const blanks = Array.isArray(answerConfig.blanks) ? answerConfig.blanks : null;
    if (!blanks || blanks.length === 0) {
      return validators.text(submittedAnswer, answerConfig);
    }

    const caseSensitive = Boolean(answerConfig.caseSensitive);
    const submittedList = Array.isArray(submittedAnswer)
      ? submittedAnswer
      : String(submittedAnswer ?? "")
          .split(/[,|]/)
          .map((s) => s.trim());

    if (submittedList.length < blanks.length) {
      return {
        isCorrect: false,
        awardedScore: 0,
        validationStatus: "evaluated",
        feedback: `Please fill all ${blanks.length} blanks before submitting.`
      };
    }

    const isCorrect = blanks.every((blank, idx) => {
      const userVal = normalizeText(submittedList[idx], caseSensitive);
      const accepted = Array.isArray(blank.acceptedAnswers)
        ? blank.acceptedAnswers
        : blank.expected !== undefined
          ? [blank.expected]
          : [];
      if (accepted.length === 0) return false;
      return accepted.some((item) => normalizeText(item, caseSensitive) === userVal);
    });

    return {
      isCorrect,
      awardedScore: 0,
      validationStatus: "evaluated",
      feedback: isCorrect
        ? "All blanks verified! Puzzle piece unlocked."
        : "Incorrect choice or blank answer."
    };
  },

  game: (submittedAnswer, answerConfig = {}) => {
    const payload =
      submittedAnswer && typeof submittedAnswer === "object" ? submittedAnswer : null;
    const minScore = Number(answerConfig.minScore ?? 0);
    const requiredToken = answerConfig.completionToken;

    const completed =
      payload?.completed === true ||
      String(submittedAnswer ?? "").trim().toLowerCase() === "completed" ||
      (requiredToken && String(submittedAnswer ?? "").trim() === String(requiredToken));

    const scoreOk = payload?.score === undefined || Number(payload.score) >= minScore;
    const isCorrect = Boolean(completed && scoreOk);

    return {
      isCorrect,
      awardedScore: 0,
      validationStatus: "evaluated",
      feedback: isCorrect
        ? "Mini-game challenge conquered!"
        : "Complete the mini-game objective to unlock this challenge."
    };
  }
};

export function evaluateAnswer({ question, submittedAnswer, priorWrongAttempts = 0 }) {
  const type = question?.answerType || "pending";
  const validator = validators[type] || validators.pending;
  const result = validator(submittedAnswer, question?.answerConfig || {});
  return withCoinOutcome(result, question, priorWrongAttempts);
}
