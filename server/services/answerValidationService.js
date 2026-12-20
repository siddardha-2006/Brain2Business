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
    .replace(/[\u2018\u2019`]/g, "'")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return caseSensitive ? cleaned : cleaned.toLowerCase();
}

function normalizeFlexibleText(val, caseSensitive = false) {
  return normalizeText(val, caseSensitive)
    .replace(/[.]+$/g, "")
    .replace(/\bltd\b/gi, "limited")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeMcqText(val) {
  return normalizeFlexibleText(val, false)
    .replace(/₹/g, "rs ")
    .replace(/\brs\.?\s*/gi, "rs ")
    .replace(/\binr\s*/gi, "rs ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Extracts a canonical numeric string from a currency/comma-formatted value
 * (e.g. "Rs. 5,00,000", "₹500,000.00", "500000" -> "500000").
 * Returns null if the input is not a pure numeric/currency value.
 */
function parseCurrencyNumber(val) {
  const cleaned = normalizeText(val, false)
    .replace(/₹/g, "")
    .replace(/\brs\.?/gi, "")
    .replace(/\binr\b/gi, "")
    .replace(/,/g, "")
    .replace(/\s+/g, "")
    .trim();

  if (!cleaned || !/^[+-]?\d+(\.\d+)?$/.test(cleaned)) {
    return null;
  }

  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function matchesAcceptedValue(submitted, expected, caseSensitive = false) {
  const subNorm = normalizeText(submitted, caseSensitive);
  const expNorm = normalizeText(expected, caseSensitive);
  if (!subNorm || !expNorm) return false;
  if (subNorm === expNorm) return true;

  // Allow harmless trailing punctuation or "Ltd." <-> "Limited"
  const subFlex = normalizeFlexibleText(submitted, caseSensitive);
  const expFlex = normalizeFlexibleText(expected, caseSensitive);
  if (subFlex === expFlex) return true;

  // Allow apostrophe variants ("Shareholder's Equity" <-> "Shareholders Equity")
  if (!caseSensitive) {
    const subNoApos = subFlex.replace(/'/g, "");
    const expNoApos = expFlex.replace(/'/g, "");
    if (subNoApos === expNoApos) return true;
  }

  // Allow equivalent currency/comma formatting ("Rs. 5,00,000" <-> "500000" <-> "₹5,00,000")
  const subNum = parseCurrencyNumber(submitted);
  const expNum = parseCurrencyNumber(expected);
  if (subNum !== null && expNum !== null && Math.abs(subNum - expNum) < 1e-9) {
    return true;
  }

  // Allow option letter prefix mismatch when only one side carries the prefix
  if (!caseSensitive) {
    const prefixRe = /^([a-e])\s*[).:-]\s*/i;
    const subMcq = normalizeMcqText(submitted);
    const expMcq = normalizeMcqText(expected);
    const subMatch = subMcq.match(prefixRe);
    const expMatch = expMcq.match(prefixRe);
    const subBare = subMcq.replace(prefixRe, "").trim();
    const expBare = expMcq.replace(prefixRe, "").trim();
    if ((!subMatch || !expMatch) && subBare && expBare && subBare === expBare) {
      return true;
    }
    if (/^[a-e]$/i.test(expMcq) && subMatch && subMatch[1].toLowerCase() === expMcq) {
      return true;
    }
    if (/^[a-e]$/i.test(subMcq) && expMatch && expMatch[1].toLowerCase() === subMcq) {
      return true;
    }
  }

  return false;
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
    if (
      rawExpected === undefined ||
      rawExpected === null ||
      rawExpected === "" ||
      (Array.isArray(rawExpected) && rawExpected.length === 0)
    ) {
      return validators.pending();
    }

    const caseSensitive = Boolean(answerConfig.caseSensitive);
    const acceptedList = Array.isArray(rawExpected) ? rawExpected : [rawExpected];
    const isCorrect = acceptedList.some((item) =>
      matchesAcceptedValue(submittedAnswer, item, caseSensitive)
    );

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
    if (answerConfig.expected === undefined || answerConfig.expected === null || answerConfig.expected === "") {
      return validators.pending();
    }

    const parsed = parseCurrencyNumber(submittedAnswer);
    const expected = parseCurrencyNumber(answerConfig.expected);
    const tolerance = Number(answerConfig.tolerance ?? 0);

    if (parsed === null || expected === null) {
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

    const subNorm = normalizeMcqText(submittedAnswer);
    const expNorm = normalizeMcqText(answerConfig.correctOption);
    const prefixRe = /^([a-e])\s*[).:-]\s*/i;
    const subMatch = subNorm.match(prefixRe);
    const expMatch = expNorm.match(prefixRe);
    const subBare = subNorm.replace(prefixRe, "").trim();
    const expBare = expNorm.replace(prefixRe, "").trim();
    const expIsBareLetter = /^[a-e]$/i.test(expNorm);

    const isCorrect =
      subNorm === expNorm ||
      ((!subMatch || !expMatch) && subBare.length > 0 && subBare === expBare) ||
      Boolean(expIsBareLetter && subMatch && subMatch[1].toLowerCase() === expNorm.toLowerCase());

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

    if (rawSubmitted.length !== expectedList.length) {
      return {
        isCorrect: false,
        awardedScore: 0,
        validationStatus: "evaluated",
        feedback: "Incorrect option selection."
      };
    }

    const usedIdx = new Set();
    const isCorrect = expectedList.every((exp) => {
      const idx = rawSubmitted.findIndex(
        (sub, i) => !usedIdx.has(i) && matchesAcceptedValue(sub, exp, false)
      );
      if (idx === -1) return false;
      usedIdx.add(idx);
      return true;
    });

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
      const accepted = Array.isArray(blank.acceptedAnswers)
        ? blank.acceptedAnswers
        : blank.expected !== undefined
          ? [blank.expected]
          : [];
      if (accepted.length === 0) return false;
      return accepted.some((item) => matchesAcceptedValue(submittedList[idx], item, caseSensitive));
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
