import mongoose from "mongoose";

/**
 * Stores team puzzle submissions.
 * Intentionally avoids a unique (teamId, questionId) index so multiple-attempt
 * or single-attempt policies can be enforced in service logic once finalized.
 */
const submissionSchema = new mongoose.Schema(
  {
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      required: true,
      index: true
    },
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Question",
      required: true,
      index: true
    },
    submittedAnswer: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    },
    isCorrect: {
      type: Boolean,
      default: null
    },
    awardedScore: {
      type: Number,
      default: 0
    },
    validationStatus: {
      type: String,
      enum: ["evaluated", "pending_rules"],
      default: "pending_rules"
    },
    submittedAt: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  { timestamps: true }
);

submissionSchema.index({ teamId: 1, questionId: 1, submittedAt: -1 });

export const Submission = mongoose.model("Submission", submissionSchema);
