import mongoose from "mongoose";

const roomAdminSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      minlength: 3,
      maxlength: 64
    },
    displayName: {
      type: String,
      default: "",
      trim: true,
      maxlength: 80
    },
    passwordHash: {
      type: String,
      required: true,
      select: false
    },
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Room",
      required: true,
      index: true
    },
    role: {
      type: String,
      enum: ["room_admin"],
      default: "room_admin",
      immutable: true
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

export const RoomAdmin = mongoose.model("RoomAdmin", roomAdminSchema);
