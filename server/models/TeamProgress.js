import mongoose from "mongoose";

export const STAGE_STATES = ["locked", "available", "completed"];

const teamProgressSchema = new mongoose.Schema(
  {
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      required: true,
      unique: true,
      index: true
    },
    stageStatus: {
      easy: { type: String, enum: STAGE_STATES, default: "available" },
      medium: { type: String, enum: STAGE_STATES, default: "locked" },
      hard: { type: String, enum: STAGE_STATES, default: "locked" },
      bonus: { type: String, enum: STAGE_STATES, default: "locked" }
    },
    stageTimings: {
      easy: {
        startedAt: { type: Date, default: null },
        completedAt: { type: Date, default: null }
      },
      medium: {
        startedAt: { type: Date, default: null },
        completedAt: { type: Date, default: null }
      },
      hard: {
        startedAt: { type: Date, default: null },
        completedAt: { type: Date, default: null }
      },
      bonus: {
        startedAt: { type: Date, default: null },
        completedAt: { type: Date, default: null }
      }
    },
    completedQuestionIds: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: "Question",
      default: []
    },
    testingAccess: {
      bypassEventWait: { type: Boolean, default: false },
      unlockedStages: { type: [String], enum: ["easy", "medium", "hard", "bonus"], default: [] }
    },
    totalScore: {
      type: Number,
      default: 0
    }
  },
  { timestamps: true }
);

export const TeamProgress = mongoose.model("TeamProgress", teamProgressSchema);
