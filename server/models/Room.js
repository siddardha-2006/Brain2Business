import mongoose from "mongoose";

const roomSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 2,
      maxlength: 80
    },
    code: {
      type: String,
      default: "",
      trim: true,
      maxlength: 16
    },
    capacity: {
      type: Number,
      default: 12,
      min: 1,
      max: 12
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

export const Room = mongoose.model("Room", roomSchema);
