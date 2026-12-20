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
import { computeRoomLeaderboardGate, computeTeamRoundProgress } from "../utils/roomProgress.js";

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
  assert.equal(shouldMarkQuestionCompleted(numFail), true);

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

  const easyMcqWrong = evaluateAnswer({
    question: {
      stage: "easy",
      answerType: "mcq",
      answerConfig: { options: ["A", "B"], correctOption: "B" }
    },
    submittedAnswer: "A"
  });
  assert.equal(easyMcqWrong.isCorrect, false);
  assert.equal(easyMcqWrong.awardedScore, 0);
  assert.equal(easyMcqWrong.wrongPenaltyCoins, 0);
  assert.equal(shouldMarkQuestionCompleted(easyMcqWrong), true);

  const easyMcqOk = evaluateAnswer({
    question: {
      stage: "easy",
      answerType: "mcq",
      answerConfig: { options: ["A", "B"], correctOption: "B" }
    },
    submittedAnswer: "B"
  });
  assert.equal(easyMcqOk.isCorrect, true);
  assert.equal(easyMcqOk.awardedScore, 500);
  assert.equal(shouldMarkQuestionCompleted(easyMcqOk), true);

  const easyFillWithOptionsWrong = evaluateAnswer({
    question: {
      stage: "easy",
      answerType: "fill_blank",
      answerConfig: {
        options: ["Delivery", "Revenue"],
        blanks: [{ label: "1a", acceptedAnswers: ["Delivery"] }]
      }
    },
    submittedAnswer: ["Revenue"]
  });
  assert.equal(easyFillWithOptionsWrong.isCorrect, false);
  assert.equal(easyFillWithOptionsWrong.awardedScore, 0);
  assert.equal(easyFillWithOptionsWrong.wrongPenaltyCoins, 0);

  const easyMultiWrong = evaluateAnswer({
    question: {
      stage: "easy",
      answerType: "multi_mcq",
      answerConfig: { options: ["A", "B", "C"], correctOptions: ["A", "C"] }
    },
    submittedAnswer: ["A"]
  });
  assert.equal(easyMultiWrong.isCorrect, false);
  assert.equal(easyMultiWrong.awardedScore, 0);
  assert.equal(easyMultiWrong.wrongPenaltyCoins, 0);

  const easyTextWrong = evaluateAnswer({
    question: {
      stage: "easy",
      answerType: "text",
      answerConfig: { expected: "Renault", acceptedAnswers: ["Renault"] }
    },
    submittedAnswer: "Peugeot"
  });
  assert.equal(easyTextWrong.isCorrect, false);
  assert.equal(easyTextWrong.awardedScore, 0);
  assert.equal(easyTextWrong.wrongPenaltyCoins, 0);

  const medMcqWrong = evaluateAnswer({
    question: {
      stage: "medium",
      answerType: "mcq",
      answerConfig: { options: ["A) Booking.com", "B) Airbnb"], correctOption: "B) Airbnb" }
    },
    submittedAnswer: "A) Booking.com"
  });
  assert.equal(medMcqWrong.isCorrect, false);
  assert.equal(medMcqWrong.awardedScore, 0);
  assert.equal(medMcqWrong.wrongPenaltyCoins, 0);

  const medMcqOk = evaluateAnswer({
    question: {
      stage: "medium",
      answerType: "mcq",
      answerConfig: { options: ["A) Booking.com", "B) Airbnb"], correctOption: "B) Airbnb" }
    },
    submittedAnswer: "B) Airbnb"
  });
  assert.equal(medMcqOk.isCorrect, true);
  assert.equal(medMcqOk.awardedScore, 1000);

  const medTextOk = evaluateAnswer({
    question: {
      stage: "medium",
      answerType: "text",
      answerConfig: { expected: "CINEMATOGRAPHY", acceptedAnswers: ["CINEMATOGRAPHY"], caseSensitive: false }
    },
    submittedAnswer: "cinematography"
  });
  assert.equal(medTextOk.isCorrect, true);
  assert.equal(medTextOk.awardedScore, 1000);

  const hardMatchWrong = evaluateAnswer({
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
    submittedAnswer: ["A", "A"]
  });
  assert.equal(hardMatchWrong.isCorrect, false);
  assert.equal(hardMatchWrong.awardedScore, 0);
  assert.equal(hardMatchWrong.wrongPenaltyCoins, 0);
  assert.equal(shouldMarkQuestionCompleted(hardMatchWrong), true);

  const hardMatchOk = evaluateAnswer({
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
    submittedAnswer: ["B", "A"]
  });
  assert.equal(hardMatchOk.isCorrect, true);
  assert.equal(hardMatchOk.awardedScore, 1500);

  const hardBlankWrong = evaluateAnswer({
    question: {
      stage: "hard",
      answerType: "fill_blank",
      answerConfig: {
        blanks: [{ label: "a", acceptedAnswers: ["500000"] }]
      }
    },
    submittedAnswer: ["400000"]
  });
  assert.equal(hardBlankWrong.isCorrect, false);
  assert.equal(hardBlankWrong.wrongPenaltyCoins, 0);
  assert.equal(hardBlankWrong.awardedScore, 0);

  const hardBlankOk = evaluateAnswer({
    question: {
      stage: "hard",
      answerType: "fill_blank",
      answerConfig: {
        blanks: [{ label: "a", acceptedAnswers: ["500000"] }]
      }
    },
    submittedAnswer: ["500000"]
  });
  assert.equal(hardBlankOk.isCorrect, true);
  assert.equal(hardBlankOk.awardedScore, 1500);

  // Bonus stage chests award 10,000 Coins if right, 0 if wrong, with 0 negative decrement
  const bonusGameWrong = evaluateAnswer({
    question: {
      stage: "bonus",
      answerType: "game",
      answerConfig: { gameId: "ceo_logo_match", minScore: 6 }
    },
    submittedAnswer: { completed: false, score: 2 }
  });
  assert.equal(bonusGameWrong.isCorrect, false);
  assert.equal(bonusGameWrong.wrongPenaltyCoins, 0);
  assert.equal(bonusGameWrong.awardedScore, 0);

  const bonusGameWin = evaluateAnswer({
    question: {
      stage: "bonus",
      answerType: "game",
      answerConfig: { gameId: "ceo_logo_match", minScore: 6 }
    },
    submittedAnswer: { completed: true, score: 6 }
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
    submittedAnswer: "C) The company's capital efficiency has improved."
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
    submittedAnswer: ["C) 22.5%", "B) Operating margin declined"]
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

test("computeTeamRoundProgress tracks current round only and resets to 0% on new round start", () => {
  const stageTotals = { easy: 12, medium: 13, hard: 9, bonus: 3 };

  const easyMid = computeTeamRoundProgress({
    stageStatus: { easy: "available", medium: "locked", hard: "locked", bonus: "locked" },
    stageSolved: { easy: 6, medium: 0, hard: 0, bonus: 0 },
    stageTotals,
    completedQuestionsCount: 6,
    totalPublishedQuestions: 37
  });
  assert.equal(easyMid.currentStage, "easy");
  assert.equal(easyMid.currentRoundSolved, 6);
  assert.equal(easyMid.currentRoundTotal, 12);
  assert.equal(easyMid.currentRoundPct, 50);

  // Upon completing Easy (12/12) and unlocking Medium, currentRoundPct resets to 0%
  const mediumStart = computeTeamRoundProgress({
    stageStatus: { easy: "completed", medium: "available", hard: "locked", bonus: "locked" },
    stageSolved: { easy: 12, medium: 0, hard: 0, bonus: 0 },
    stageTotals,
    completedQuestionsCount: 12,
    totalPublishedQuestions: 37
  });
  assert.equal(mediumStart.currentStage, "medium");
  assert.equal(mediumStart.currentRoundSolved, 0);
  assert.equal(mediumStart.currentRoundTotal, 13);
  assert.equal(mediumStart.currentRoundPct, 0);
  assert.equal(mediumStart.stagePct.easy, 100);
  assert.equal(mediumStart.stagePct.medium, 0);

  const allDone = computeTeamRoundProgress({
    stageStatus: { easy: "completed", medium: "completed", hard: "completed", bonus: "completed" },
    stageSolved: { easy: 12, medium: 13, hard: 9, bonus: 3 },
    stageTotals,
    completedQuestionsCount: 37,
    totalPublishedQuestions: 37
  });
  assert.equal(allDone.currentStage, "completed");
  assert.equal(allDone.currentRoundPct, 100);
});

test("computeRoomLeaderboardGate unlocks stage-by-stage only when all room teams finish that stage", () => {
  // 1 of 2 teams completed Easy, 1 still remaining -> locked on Easy with 1 remaining
  const waitingEasy = computeRoomLeaderboardGate([
    { isActive: true, stageStatus: { easy: "completed", medium: "available", hard: "locked", bonus: "locked" } },
    { isActive: true, stageStatus: { easy: "available", medium: "locked", hard: "locked", bonus: "locked" } }
  ]);
  assert.equal(waitingEasy.leaderboardUnlocked, false);
  assert.equal(waitingEasy.unlockedUpToStage, null);
  assert.deepEqual(waitingEasy.includedStages, []);
  assert.equal(waitingEasy.nextStage, "easy");
  assert.equal(waitingEasy.remainingToUnlockNext, 1);

  // Both completed Easy, 1 also finished Medium -> unlocked up to Easy only, 1 remaining for Medium
  const easyCleared = computeRoomLeaderboardGate([
    { isActive: true, stageStatus: { easy: "completed", medium: "completed", hard: "available", bonus: "locked" } },
    { isActive: true, stageStatus: { easy: "completed", medium: "available", hard: "locked", bonus: "locked" } }
  ]);
  assert.equal(easyCleared.leaderboardUnlocked, true);
  assert.equal(easyCleared.unlockedUpToStage, "easy");
  assert.deepEqual(easyCleared.includedStages, ["easy"]);
  assert.equal(easyCleared.nextStage, "medium");
  assert.equal(easyCleared.remainingToUnlockNext, 1);

  // Both completed all 4 stages -> unlocked through Bonus, 0 remaining
  const allCleared = computeRoomLeaderboardGate([
    { isActive: true, stageStatus: { easy: "completed", medium: "completed", hard: "completed", bonus: "completed" } },
    { isActive: true, stageStatus: { easy: "completed", medium: "completed", hard: "completed", bonus: "completed" } }
  ]);
  assert.equal(allCleared.leaderboardUnlocked, true);
  assert.equal(allCleared.unlockedUpToStage, "bonus");
  assert.deepEqual(allCleared.includedStages, ["easy", "medium", "hard", "bonus"]);
  assert.equal(allCleared.nextStage, null);
  assert.equal(allCleared.remainingToUnlockNext, 0);
});

test("mcq validator accepts exact option, equivalent Rs./₹ currency format, and bare letter", () => {
  const exact = evaluateAnswer({
    question: {
      stage: "medium",
      answerType: "mcq",
      answerConfig: {
        options: ["A) ₹96,000", "B) ₹96,500", "C) ₹96,800", "D) ₹98,000"],
        correctOption: "C) ₹96,800"
      }
    },
    submittedAnswer: "C) ₹96,800"
  });
  assert.equal(exact.isCorrect, true);
  assert.equal(exact.awardedScore, 1000);

  const rsLegacy = evaluateAnswer({
    question: {
      stage: "medium",
      answerType: "mcq",
      answerConfig: {
        options: ["A) ₹96,000", "B) ₹96,500", "C) ₹96,800", "D) ₹98,000"],
        correctOption: "Rs.96,800"
      }
    },
    submittedAnswer: "C) ₹96,800"
  });
  assert.equal(rsLegacy.isCorrect, true);
  assert.equal(rsLegacy.awardedScore, 1000);

  const bareLetter = evaluateAnswer({
    question: {
      stage: "medium",
      answerType: "mcq",
      answerConfig: {
        options: ["A) ₹96,000", "B) ₹96,500", "C) ₹96,800", "D) ₹98,000"],
        correctOption: "C"
      }
    },
    submittedAnswer: "C) ₹96,800"
  });
  assert.equal(bareLetter.isCorrect, true);

  const wrong = evaluateAnswer({
    question: {
      stage: "medium",
      answerType: "mcq",
      answerConfig: {
        options: ["A) ₹96,000", "B) ₹96,500", "C) ₹96,800", "D) ₹98,000"],
        correctOption: "C) ₹96,800"
      }
    },
    submittedAnswer: "A) ₹96,000"
  });
  assert.equal(wrong.isCorrect, false);
  assert.equal(wrong.awardedScore, 0);
});

test("answerValidationService tolerates case, accents, punctuation, Ltd./Limited, apostrophes, and currency formats", () => {
  // Currency & comma text answer (e.g. Easy Q5 / Medium Q8)
  const q5Res = evaluateAnswer({
    question: {
      stage: "easy",
      answerType: "text",
      answerConfig: { expected: "600", acceptedAnswers: ["600", "Rs.600"], caseSensitive: false }
    },
    submittedAnswer: "  ₹ 600.00 "
  });
  assert.equal(q5Res.isCorrect, true);
  assert.equal(q5Res.awardedScore, 500);

  // Business suffix Ltd. <-> Limited & trailing period (Hard Q6)
  const fullFormRes = evaluateAnswer({
    question: {
      stage: "hard",
      answerType: "fill_blank",
      answerConfig: {
        blanks: [
          { label: "A", acceptedAnswers: ["Madras Rubber Factory"] },
          { label: "B", acceptedAnswers: ["Western India Vegetable Products Limited"] },
          { label: "C", acceptedAnswers: ["National Securities Depository Limited"] }
        ]
      }
    },
    submittedAnswer: [
      "madras rubber factory.",
      "western india vegetable products ltd.",
      "NATIONAL SECURITIES DEPOSITORY LTD"
    ]
  });
  assert.equal(fullFormRes.isCorrect, true);
  assert.equal(fullFormRes.awardedScore, 1500);

  // Apostrophes & curly quotes (Hard Q2)
  const equityRes = evaluateAnswer({
    question: {
      stage: "hard",
      answerType: "fill_blank",
      answerConfig: {
        blanks: [{ label: "a4", acceptedAnswers: ["SHAREHOLDERS EQUITY"] }]
      }
    },
    submittedAnswer: ["Shareholder’s Equity"]
  });
  assert.equal(equityRes.isCorrect, true);

  // Indian/international commas & currency symbols (Hard Q9)
  const balanceSheetRes = evaluateAnswer({
    question: {
      stage: "hard",
      answerType: "fill_blank",
      answerConfig: {
        blanks: [
          { label: "a", acceptedAnswers: ["500000"] },
          { label: "b", acceptedAnswers: ["600000"] },
          { label: "c", acceptedAnswers: ["1000000"] }
        ]
      }
    },
    submittedAnswer: ["Rs. 5,00,000", "₹600,000", "INR 1,000,000.00"]
  });
  assert.equal(balanceSheetRes.isCorrect, true);
  assert.equal(balanceSheetRes.awardedScore, 1500);
});
