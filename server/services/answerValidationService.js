/**
 * Modular Answer Validation & Scoring Service
 * Supports: pending, text, numeric, mcq, multi_mcq, fill_blank, and game.
 *
 * Single-Submission Coin Rules:
 * - Teams may submit only ONCE per question across every level.
 * - Correct answer: awards the question's full Coins (Easy 500, Medium 1000, Hard 1500, Bonus 10000).
 * - Wrong answer: awards 0 Coins (no penalty decrement and no reattempts).
 */

export function resolveQuestionScoring(question = {}) {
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

  return {
    rewardCoins,
    wrongPenaltyCoins: 0,
    remainingCoins: rewardCoins,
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

function withCoinOutcome(base, question) {
  const { rewardCoins } = resolveQuestionScoring(question);

  if (base.validationStatus === "pending_rules") {
    return { ...base, awardedScore: 0, remainingCoins: rewardCoins, wrongPenaltyCoins: 0 };
  }

  if (base.isCorrect === true) {
    return {
      ...base,
      awardedScore: rewardCoins,
      remainingCoins: rewardCoins,
      wrongPenaltyCoins: 0
    };
  }

  if (base.isCorrect === false) {
    return {
      ...base,
      awardedScore: 0,
      remainingCoins: 0,
      wrongPenaltyCoins: 0,
      feedback: `${base.feedback} No points awarded. Only one submission is allowed per question.`
    };
  }

  return { ...base, remainingCoins: rewardCoins, wrongPenaltyCoins: 0 };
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
        ? "Correct answer! Puzzle piece completed."
        : "Incorrect answer."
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
        ? "Correct numeric answer! Puzzle piece completed."
        : "Incorrect numeric answer."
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

export function evaluateAnswer({ question, submittedAnswer }) {
  const type = question?.answerType || "pending";
  const validator = validators[type] || validators.pending;
  const result = validator(submittedAnswer, question?.answerConfig || {});
  return withCoinOutcome(result, question);
}
