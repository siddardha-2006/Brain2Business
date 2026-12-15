import test from "node:test";
import assert from "node:assert/strict";
import { validateAndNormalizeImageUrl } from "../utils/urlValidator.js";
import { evaluateAnswer } from "../services/answerValidationService.js";
import {
  getStageLockReason,
  isStageUnlocked,
  shouldMarkQuestionCompleted
} from "../services/stageProgressService.js";
import { shuffleQuestionsForTeam } from "../utils/questionShuffle.js";
import {
  buildTeamQuestionBreakdown,
  computeStageTimingStats,
  sortLeaderboardRows
} from "../utils/teamAnalytics.js";
import { verifyEventResetSecret } from "../controllers/leaderboardController.js";
import { computeEventRemainingMs, serializeEventStatus } from "../utils/eventLifecycle.js";

test("urlValidator accepts empty URLs and valid HTTPS URLs", () => {
  assert.deepEqual(validateAndNormalizeImageUrl(""), {
    valid: true,
    url: "",
    normalized: false
  });

  const httpsRes = validateAndNormalizeImageUrl("https://example.com/logo.png");
  assert.equal(httpsRes.valid, true);
  assert.equal(httpsRes.url, "https://example.com/logo.png");
});

test("urlValidator normalizes Google Drive file share links", () => {
  const driveShare = validateAndNormalizeImageUrl(
    "https://drive.google.com/file/d/1AbC_dEfGhIjKlMnOpQrStUvWxYz/view?usp=sharing"
  );
  assert.equal(driveShare.valid, true);
  assert.equal(driveShare.normalized, true);
  assert.equal(
    driveShare.url,
    "https://drive.google.com/thumbnail?id=1AbC_dEfGhIjKlMnOpQrStUvWxYz&sz=w1600"
  );
});

test("urlValidator rejects unsafe schemes and Drive folder links", () => {
  assert.equal(validateAndNormalizeImageUrl("javascript:alert(1)").valid, false);
  assert.equal(validateAndNormalizeImageUrl("data:image/png;base64,abc").valid, false);
  assert.equal(validateAndNormalizeImageUrl("http://insecure.example.com/img.png").valid, false);
  assert.equal(
    validateAndNormalizeImageUrl("https://drive.google.com/drive/folders/12345").valid,
    false
  );
});

test("answerValidationService handles pending rules without hard-coding scores", () => {
  const res = evaluateAnswer({
    question: { answerType: "pending", answerConfig: {} },
    submittedAnswer: "Net Revenue Retention"
  });
  assert.equal(res.validationStatus, "pending_rules");
  assert.equal(res.isCorrect, null);
  assert.equal(res.awardedScore, 0);
  assert.equal(shouldMarkQuestionCompleted(res), true);
});

test("answerValidationService evaluates modular text, numeric, and mcq strategies", () => {
  const textOk = evaluateAnswer({
    question: {
      answerType: "text",
      answerConfig: { expected: "NRR", caseSensitive: false }
    },
    submittedAnswer: " nrr "
  });
  assert.equal(textOk.isCorrect, true);
  assert.equal(shouldMarkQuestionCompleted(textOk), true);

  const numFail = evaluateAnswer({
    question: {
      answerType: "numeric",
      answerConfig: { expected: 4000, tolerance: 5 }
    },
    submittedAnswer: 3500
  });
  assert.equal(numFail.isCorrect, false);
  assert.equal(shouldMarkQuestionCompleted(numFail), false);

  const mcqOk = evaluateAnswer({
    question: {
      answerType: "mcq",
      answerConfig: { options: ["A", "B", "C"], correctOption: "B" }
    },
    submittedAnswer: "B"
  });
  assert.equal(mcqOk.isCorrect, true);

  const multiOk = evaluateAnswer({
    question: {
      answerType: "multi_mcq",
      answerConfig: { options: ["A", "B", "C"], correctOptions: ["A", "C"] }
    },
    submittedAnswer: ["c", "a"]
  });
  assert.equal(multiOk.isCorrect, true);

  const multiFail = evaluateAnswer({
    question: {
      answerType: "multi_mcq",
      answerConfig: { options: ["A", "B", "C"], correctOptions: ["A", "C"] }
    },
    submittedAnswer: ["A"]
  });
  assert.equal(multiFail.isCorrect, false);

  const fillOk = evaluateAnswer({
    question: {
      answerType: "fill_blank",
      answerConfig: {
        blanks: [
          { label: "1a", acceptedAnswers: ["Delivery"] },
          { label: "1b", acceptedAnswers: ["Retailing"] }
        ]
      }
    },
    submittedAnswer: ["delivery", " RETAILING "]
  });
  assert.equal(fillOk.isCorrect, true);

  const unileverOk = evaluateAnswer({
    question: {
      stage: "easy",
      answerType: "text",
      answerConfig: { expected: "Unilever", acceptedAnswers: ["Unilever"], caseSensitive: false }
    },
    submittedAnswer: "UNILEVER"
  });
  assert.equal(unileverOk.isCorrect, true);
  assert.equal(unileverOk.awardedScore, 500);

  const easyMcqWrong1 = evaluateAnswer({
    question: {
      stage: "easy",
      answerType: "mcq",
      answerConfig: { options: ["A", "B"], correctOption: "B" }
    },
    submittedAnswer: "A",
    priorWrongAttempts: 0
  });
  assert.equal(easyMcqWrong1.isCorrect, false);
  assert.equal(easyMcqWrong1.awardedScore, 0);
  assert.equal(easyMcqWrong1.remainingCoins, 450);

  const easyMcqSolvedAfter2Wrongs = evaluateAnswer({
    question: {
      stage: "easy",
      answerType: "mcq",
      answerConfig: { options: ["A", "B"], correctOption: "B" }
    },
    submittedAnswer: "B",
    priorWrongAttempts: 2
  });
  assert.equal(easyMcqSolvedAfter2Wrongs.isCorrect, true);
  assert.equal(easyMcqSolvedAfter2Wrongs.awardedScore, 400);

  const easyFillWithOptionsWrong = evaluateAnswer({
    question: {
      stage: "easy",
      answerType: "fill_blank",
      answerConfig: {
        options: ["Delivery", "Revenue"],
        blanks: [{ label: "1a", acceptedAnswers: ["Delivery"] }]
      }
    },
    submittedAnswer: ["Revenue"],
    priorWrongAttempts: 1
  });
  assert.equal(easyFillWithOptionsWrong.isCorrect, false);
  assert.equal(easyFillWithOptionsWrong.awardedScore, 0);
  assert.equal(easyFillWithOptionsWrong.remainingCoins, 400);

  const easyMultiWrong = evaluateAnswer({
    question: {
      stage: "easy",
      answerType: "multi_mcq",
      answerConfig: { options: ["A", "B", "C"], correctOptions: ["A", "C"] }
    },
    submittedAnswer: ["A"],
    priorWrongAttempts: 0
  });
  assert.equal(easyMultiWrong.isCorrect, false);
  assert.equal(easyMultiWrong.awardedScore, 0);
  assert.equal(easyMultiWrong.remainingCoins, 450);

  const easyTextWrong = evaluateAnswer({
    question: {
      stage: "easy",
      answerType: "text",
      answerConfig: { expected: "Renault", acceptedAnswers: ["Renault"] }
    },
    submittedAnswer: "Peugeot",
    priorWrongAttempts: 0
  });
  assert.equal(easyTextWrong.isCorrect, false);
  assert.equal(easyTextWrong.awardedScore, 0);
  assert.equal(easyTextWrong.remainingCoins, 500);

  const medMcqWrong1 = evaluateAnswer({
    question: {
      stage: "medium",
      answerType: "mcq",
      answerConfig: { options: ["A) Booking.com", "B) Airbnb"], correctOption: "B) Airbnb" }
    },
    submittedAnswer: "A) Booking.com",
    priorWrongAttempts: 0
  });
  assert.equal(medMcqWrong1.isCorrect, false);
  assert.equal(medMcqWrong1.awardedScore, 0);
  assert.equal(medMcqWrong1.remainingCoins, 900);

  const medMcqSolvedAfter2Wrongs = evaluateAnswer({
    question: {
      stage: "medium",
      answerType: "mcq",
      answerConfig: { options: ["A) Booking.com", "B) Airbnb"], correctOption: "B) Airbnb" }
    },
    submittedAnswer: "B) Airbnb",
    priorWrongAttempts: 2
  });
  assert.equal(medMcqSolvedAfter2Wrongs.isCorrect, true);
  assert.equal(medMcqSolvedAfter2Wrongs.awardedScore, 800);

  const medTextOk = evaluateAnswer({
    question: {
      stage: "medium",
      answerType: "text",
      answerConfig: { expected: "CINEMATOGRAPHY", acceptedAnswers: ["CINEMATOGRAPHY"], caseSensitive: false }
    },
    submittedAnswer: "cinematography",
    priorWrongAttempts: 1
  });
  assert.equal(medTextOk.isCorrect, true);
  assert.equal(medTextOk.awardedScore, 1000);

  const hardMatchWrong1 = evaluateAnswer({
    question: {
      stage: "hard",
      answerType: "fill_blank",
      answerConfig: {
        blanks: [
          { label: "1", choices: ["A", "B"], acceptedAnswers: ["B"] },
          { label: "2", choices: ["A", "B"], acceptedAnswers: ["A"] }
        ]
      }
    },
    submittedAnswer: ["A", "A"],
    priorWrongAttempts: 0
  });
  assert.equal(hardMatchWrong1.isCorrect, false);
  assert.equal(hardMatchWrong1.remainingCoins, 1350);

  const hardMatchOkAfter1Wrong = evaluateAnswer({
    question: {
      stage: "hard",
      answerType: "fill_blank",
      answerConfig: {
        blanks: [
          { label: "1", choices: ["A", "B"], acceptedAnswers: ["B"] },
          { label: "2", choices: ["A", "B"], acceptedAnswers: ["A"] }
        ]
      }
    },
    submittedAnswer: ["B", "A"],
    priorWrongAttempts: 1
  });
  assert.equal(hardMatchOkAfter1Wrong.isCorrect, true);
  assert.equal(hardMatchOkAfter1Wrong.awardedScore, 1350);

  // Hard non-option fill_blank / text questions also start at 1500 and lose 150 per wrong answer
  const hardBlankWrong1 = evaluateAnswer({
    question: {
      stage: "hard",
      answerType: "fill_blank",
      wrongPenalty: 0, // even if an earlier DB record had 0, Hard applies -150 per wrong answer
      answerConfig: {
        blanks: [{ label: "a", acceptedAnswers: ["500000"] }]
      }
    },
    submittedAnswer: ["400000"],
    priorWrongAttempts: 0
  });
  assert.equal(hardBlankWrong1.isCorrect, false);
  assert.equal(hardBlankWrong1.wrongPenaltyCoins, 150);
  assert.equal(hardBlankWrong1.remainingCoins, 1350);

  const hardBlankOkAfter2Wrong = evaluateAnswer({
    question: {
      stage: "hard",
      answerType: "fill_blank",
      answerConfig: {
        blanks: [{ label: "a", acceptedAnswers: ["500000"] }]
      }
    },
    submittedAnswer: ["500000"],
    priorWrongAttempts: 2
  });
  assert.equal(hardBlankOkAfter2Wrong.isCorrect, true);
  assert.equal(hardBlankOkAfter2Wrong.awardedScore, 1200);

  // Bonus stage chests award 10,000 Coins with 0 negative penalty on wrong attempts
  const bonusGameWrong = evaluateAnswer({
    question: {
      stage: "bonus",
      answerType: "game",
      answerConfig: { gameId: "ceo_logo_match", minScore: 6 }
    },
    submittedAnswer: { completed: false, score: 2 },
    priorWrongAttempts: 3
  });
  assert.equal(bonusGameWrong.isCorrect, false);
  assert.equal(bonusGameWrong.wrongPenaltyCoins, 0);
  assert.equal(bonusGameWrong.remainingCoins, 10000);

  const bonusGameWin = evaluateAnswer({
    question: {
      stage: "bonus",
      answerType: "game",
      answerConfig: { gameId: "ceo_logo_match", minScore: 6 }
    },
    submittedAnswer: { completed: true, score: 6 },
    priorWrongAttempts: 3
  });
  assert.equal(bonusGameWin.isCorrect, true);
  assert.equal(bonusGameWin.awardedScore, 10000);

  // Bonus Chest 2 (MCQ) & Chest 3 (2-part table dropdowns): 10,000 Coins, 0 penalty
  const bonus2Ok = evaluateAnswer({
    question: {
      stage: "bonus",
      answerType: "mcq",
      answerConfig: {
        options: [
          "A) Net profit is growing faster than revenue.",
          "B) The company's debt has increased.",
          "C) The company's capital efficiency has improved.",
          "D) Operating cash flow has declined."
        ],
        correctOption: "C) The company's capital efficiency has improved."
      }
    },
    submittedAnswer: "C) The company's capital efficiency has improved.",
    priorWrongAttempts: 2
  });
  assert.equal(bonus2Ok.isCorrect, true);
  assert.equal(bonus2Ok.awardedScore, 10000);

  const bonus3Ok = evaluateAnswer({
    question: {
      stage: "bonus",
      answerType: "fill_blank",
      answerConfig: {
        blanks: [
          { label: "1", acceptedAnswers: ["C) 22.5%", "22.5%"] },
          { label: "2", acceptedAnswers: ["B) Operating margin declined", "Operating margin declined"] }
        ]
      }
    },
    submittedAnswer: ["C) 22.5%", "B) Operating margin declined"],
    priorWrongAttempts: 1
  });
  assert.equal(bonus3Ok.isCorrect, true);
  assert.equal(bonus3Ok.awardedScore, 10000);
});

test("urlValidator accepts safe local /assets/ logo paths", () => {
  const res = validateAndNormalizeImageUrl("/assets/logos/logo-q8.png");
  assert.equal(res.valid, true);
  assert.equal(res.url, "/assets/logos/logo-q8.png");
});

test("stageProgressService checks locked and unlocked stage states", () => {
  const progress = {
    stageStatus: {
      easy: "available",
      medium: "locked",
      hard: "locked",
      bonus: "locked"
    }
  };
  assert.equal(isStageUnlocked(progress, "easy"), true);
  assert.equal(isStageUnlocked(progress, "medium"), false);
  assert.equal(isStageUnlocked(progress, "hard"), false);
  assert.equal(isStageUnlocked(progress, "bonus"), false);
  assert.match(getStageLockReason("bonus"), /Easy, Medium, and Hard/i);
});

test("shuffleQuestionsForTeam preserves exact questions and shuffles deterministically per team", () => {
  const sample = Array.from({ length: 9 }, (_, idx) => ({ _id: `q${idx + 1}`, order: idx + 1 }));

  const teamA1 = shuffleQuestionsForTeam(sample, "team_alpha", "easy").map((q) => q._id);
  const teamA2 = shuffleQuestionsForTeam(sample, "team_alpha", "easy").map((q) => q._id);
  const teamB = shuffleQuestionsForTeam(sample, "team_beta", "easy").map((q) => q._id);
  const teamAMed = shuffleQuestionsForTeam(sample, "team_alpha", "medium").map((q) => q._id);

  // Exact same questions preserved, original input unmutated
  assert.deepEqual([...teamA1].sort(), sample.map((q) => q._id).sort());
  assert.deepEqual([...teamB].sort(), sample.map((q) => q._id).sort());
  assert.deepEqual(sample.map((q) => q._id), ["q1", "q2", "q3", "q4", "q5", "q6", "q7", "q8", "q9"]);

  // Deterministic across reloads for the same team + stage
  assert.deepEqual(teamA1, teamA2);

  // Different teams and different stages receive distinct shuffled orders
  assert.notDeepEqual(teamA1, teamB);
  assert.notDeepEqual(teamA1, teamAMed);
});

test("teamAnalytics computes per-question wrong attempts, coins, stage durations, and leaderboard ranking", () => {
  const questions = [
    { _id: "q1", stage: "easy", order: 1, title: "Q1", answerType: "mcq", points: 500, wrongPenalty: 50 },
    { _id: "q2", stage: "hard", order: 1, title: "Q2", answerType: "fill_blank", points: 1500, wrongPenalty: 150 }
  ];
  const progress = {
    completedQuestionIds: ["q1", "q2"],
    stageStatus: { easy: "completed", medium: "locked", hard: "completed", bonus: "locked" },
    stageTimings: {
      easy: { startedAt: "2026-12-15T10:00:00.000Z", completedAt: "2026-12-15T10:03:00.000Z" },
      hard: { startedAt: "2026-12-15T10:05:00.000Z", completedAt: "2026-12-15T10:10:00.000Z" }
    }
  };
  const submissions = [
    { questionId: "q1", isCorrect: false, awardedScore: 0, submittedAt: "2026-12-15T10:01:00.000Z" },
    { questionId: "q1", isCorrect: true, awardedScore: 450, submittedAt: "2026-12-15T10:03:00.000Z" },
    { questionId: "q2", isCorrect: false, awardedScore: 0, submittedAt: "2026-12-15T10:06:00.000Z" },
    { questionId: "q2", isCorrect: false, awardedScore: 0, submittedAt: "2026-12-15T10:07:00.000Z" },
    { questionId: "q2", isCorrect: true, awardedScore: 1200, submittedAt: "2026-12-15T10:10:00.000Z" }
  ];

  const { questionBreakdown, totalWrongAttempts } = buildTeamQuestionBreakdown(
    questions,
    progress,
    submissions
  );
  assert.equal(totalWrongAttempts, 3);
  assert.equal(questionBreakdown[0].wrongAttempts, 1);
  assert.equal(questionBreakdown[0].coinsEarned, 450);
  assert.equal(questionBreakdown[1].wrongAttempts, 2);
  assert.equal(questionBreakdown[1].coinsEarned, 1200);

  const { stageTimings, totalSolveTimeMs } = computeStageTimingStats(
    progress,
    submissions,
    new Map([["q1", "easy"], ["q2", "hard"]])
  );
  assert.equal(stageTimings.easy.durationMs, 180000);
  assert.equal(stageTimings.hard.durationMs, 300000);
  assert.equal(totalSolveTimeMs, 480000);

  // Leaderboard evaluation: Coins -> Stages -> Qs -> Fewer Wrong Attempts -> Faster Solve Time
  const ranked = sortLeaderboardRows([
    { name: "TieSlow", totalScore: 1500, completedStagesCount: 2, completedQuestionsCount: 5, totalWrongAttempts: 2, totalSolveTimeMs: 420000, updatedAt: "2026-12-15T10:10:00Z" },
    { name: "TieMoreWrong", totalScore: 1500, completedStagesCount: 2, completedQuestionsCount: 5, totalWrongAttempts: 4, totalSolveTimeMs: 200000, updatedAt: "2026-12-15T10:05:00Z" },
    { name: "TieFastest", totalScore: 1500, completedStagesCount: 2, completedQuestionsCount: 5, totalWrongAttempts: 2, totalSolveTimeMs: 310000, updatedAt: "2026-12-15T10:12:00Z" },
    { name: "TopCoins", totalScore: 2000, completedStagesCount: 2, completedQuestionsCount: 5, totalWrongAttempts: 5, totalSolveTimeMs: 600000, updatedAt: "2026-12-15T10:15:00Z" }
  ]);
  assert.deepEqual(
    ranked.map((r) => r.name),
    ["TopCoins", "TieFastest", "TieSlow", "TieMoreWrong"]
  );
});

test("verifyEventResetSecret validates configured EVENT_RESET_SECRET safely", () => {
  const prev = process.env.EVENT_RESET_SECRET;
  try {
    process.env.EVENT_RESET_SECRET = "MyEventKey!99";
    assert.equal(verifyEventResetSecret("MyEventKey!99"), true);
    assert.equal(verifyEventResetSecret("wrong-key"), false);
    assert.equal(verifyEventResetSecret(""), false);
  } finally {
    if (prev === undefined) delete process.env.EVENT_RESET_SECRET;
    else process.env.EVENT_RESET_SECRET = prev;
  }
});

test("eventLifecycle computes countdown remainingMs for 2.5h duration and expiration", () => {
  const start = new Date("2026-12-15T10:00:00.000Z");
  const endsAt = new Date(start.getTime() + 150 * 60_000); // 2.5 hours

  const notStarted = serializeEventStatus({ hasStarted: false, durationMinutes: 150 });
  assert.equal(notStarted.hasStarted, false);
  assert.equal(notStarted.remainingMs, null);

  const midRemaining = computeEventRemainingMs(
    { hasStarted: true, isCompleted: false, endsAt },
    start.getTime() + 30 * 60_000
  );
  assert.equal(midRemaining, 120 * 60_000);

  const expiredRemaining = computeEventRemainingMs(
    { hasStarted: true, isCompleted: false, endsAt },
    endsAt.getTime() + 5000
  );
  assert.equal(expiredRemaining, 0);
});

test("isStageUnlocked grants per-team testingAccess without affecting normal teams", () => {
  const normalTeam = {
    stageStatus: { easy: "available", medium: "locked", hard: "locked", bonus: "locked" },
    testingAccess: { bypassEventWait: false, unlockedStages: [] }
  };
  assert.equal(isStageUnlocked(normalTeam, "easy"), true);
  assert.equal(isStageUnlocked(normalTeam, "medium"), false);
  assert.equal(isStageUnlocked(normalTeam, "hard"), false);
  assert.equal(isStageUnlocked(normalTeam, "bonus"), false);

  const testTeam = {
    stageStatus: { easy: "available", medium: "locked", hard: "locked", bonus: "available" },
    testingAccess: { bypassEventWait: true, unlockedStages: ["bonus", "hard"] }
  };
  assert.equal(isStageUnlocked(testTeam, "easy"), true);
  assert.equal(isStageUnlocked(testTeam, "medium"), false);
  assert.equal(isStageUnlocked(testTeam, "hard"), true);
  assert.equal(isStageUnlocked(testTeam, "bonus"), true);
});
