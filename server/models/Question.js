import mongoose from "mongoose";

export const STAGES = ["easy", "medium", "hard", "bonus"];
export const QUESTION_STATUSES = ["draft", "published", "archived"];

const questionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      default: "",
      trim: true,
      maxlength: 160
    },
    questionText: {
      type: String,
      required: true,
      trim: true
    },
    stage: {
      type: String,
      enum: STAGES,
      required: true,
      index: true
    },
    imageUrl: {
      type: String,
      default: "",
      trim: true
    },
    imageAlt: {
      type: String,
      default: "",
      trim: true,
      maxlength: 240
    },
    order: {
      type: Number,
      required: true,
      default: 1,
      min: 0
    },
    /**
     * Modular answer format & validation config.
     * Kept generic until organizer rules are finalized.
     * Examples: "pending", "text", "numeric", "mcq"
     */
    answerType: {
      type: String,
      default: "pending",
      trim: true
    },
    /**
     * Server-private validation config (correct answer, options, rules).
     * NEVER expose this field to team clients.
     */
    answerConfig: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
      select: false
    },
    points: {
      type: Number,
      default: null,
      min: 0
    },
    wrongPenalty: {
      type: Number,
      default: null,
      min: 0
    },
    status: {
      type: String,
      enum: QUESTION_STATUSES,
      default: "draft",
      index: true
    }
  },
  { timestamps: true }
);

questionSchema.index({ stage: 1, status: 1, order: 1 });

export const Question = mongoose.model("Question", questionSchema);
