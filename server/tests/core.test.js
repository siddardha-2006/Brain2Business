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
