import mongoose from "mongoose";

const eventSettingsSchema = new mongoose.Schema(
  {
    eventName: {
      type: String,
      default: "Brain to Business",
      trim: true
    },
    isActive: {
      type: Boolean,
      default: true
    },
    hasStarted: {
      type: Boolean,
      default: false
    },
    isCompleted: {
      type: Boolean,
      default: false
    },
    durationMinutes: {
      type: Number,
      default: 150,
      min: 1,
      max: 1440
    },
    startedAt: {
      type: Date,
      default: null
    },
    endsAt: {
      type: Date,
      default: null
    },
    stageOrder: {
      type: [String],
      default: ["easy", "medium", "hard", "bonus"]
    },
    scoringStatus: {
      type: String,
      default: "pending_event_rules"
    }
  },
  { timestamps: true }
);

export const EventSettings = mongoose.model("EventSettings", eventSettingsSchema);
