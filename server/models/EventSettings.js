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
    isCompleted: {
      type: Boolean,
      default: false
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
