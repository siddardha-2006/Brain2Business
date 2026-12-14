import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { Admin } from "../models/Admin.js";
import { RoomAdmin } from "../models/RoomAdmin.js";
import { Team } from "../models/Team.js";
import {
  AUTH_COOKIE_NAME,
  getAuthCookieOptions,
  getClearCookieOptions
} from "../utils/cookies.js";
import { logEvent } from "../utils/logger.js";

function signToken(sub, role) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured.");
  }
  const expiresIn = process.env.JWT_EXPIRES_IN || "1d";
  return jwt.sign({ sub, role }, secret, { expiresIn });
}

export async function adminLogin(req, res) {
  const { username, password } = req.validatedBody;
  const normalizedUsername = username.trim().toLowerCase();

  const admin = await Admin.findOne({ username: normalizedUsername }).select("+passwordHash");
  if (admin && admin.isActive && (await bcrypt.compare(password, admin.passwordHash))) {
    const token = signToken(String(admin._id), "admin");
    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());

    logEvent("admin_login", { adminId: String(admin._id), username: admin.username });

    return res.json({
      token,
      account: {
        id: String(admin._id),
        username: admin.username,
        role: "admin"
      }
    });
  }

  // Fallback check for Room Admin accounts using the dedicated admin login link
  const roomAdmin = await RoomAdmin.findOne({ username: normalizedUsername })
    .select("+passwordHash")
    .populate("roomId", "name code isActive");

  const validRoomAdmin =
    roomAdmin &&
    roomAdmin.isActive &&
    roomAdmin.roomId &&
    (await bcrypt.compare(password, roomAdmin.passwordHash));

  if (!validRoomAdmin) {
    return res.status(401).json({ message: "Invalid username or password." });
  }

  const token = signToken(String(roomAdmin._id), "room_admin");
  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());

  logEvent("room_admin_login", {
    roomAdminId: String(roomAdmin._id),
    roomId: String(roomAdmin.roomId._id),
    username: roomAdmin.username
  });

  return res.json({
    token,
    account: {
      id: String(roomAdmin._id),
      username: roomAdmin.username,
      displayName: roomAdmin.displayName || roomAdmin.username,
      roomId: String(roomAdmin.roomId._id),
      roomName: roomAdmin.roomId.name,
      role: "room_admin"
    }
  });
}

export async function teamLogin(req, res) {
  const { username, password } = req.validatedBody;
  const normalizedUsername = username.trim().toLowerCase();

  const team = await Team.findOne({ username: normalizedUsername }).select("+passwordHash");
  const isValid = team && team.isActive && (await bcrypt.compare(password, team.passwordHash));

  if (!isValid) {
    return res.status(401).json({ message: "Invalid username or password." });
  }

  const token = signToken(String(team._id), "team");
  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());

  logEvent("team_login", { teamId: String(team._id), username: team.username });

  return res.json({
    token,
    account: {
      id: String(team._id),
      username: team.username,
      name: team.name,
      members: team.members,
      logoUrl: team.logoUrl,
      role: "team"
    }
  });
}

export async function logout(req, res) {
  res.clearCookie(AUTH_COOKIE_NAME, getClearCookieOptions());
  return res.json({ message: "Logged out successfully." });
}

export async function getMe(req, res) {
  if (req.user.role === "admin") {
    return res.json({
      account: {
        id: req.user.id,
        username: req.user.username,
        role: "admin"
      }
    });
  }

  if (req.user.role === "room_admin") {
    return res.json({
      account: {
        id: req.user.id,
        username: req.user.username,
        displayName: req.user.displayName,
        roomId: req.user.roomId,
        roomName: req.user.roomName,
        role: "room_admin"
      }
    });
  }

  const team = await Team.findById(req.user.id)
    .select("name members logoUrl username isActive")
    .lean();

  if (!team || !team.isActive) {
    return res.status(401).json({ message: "Account is inactive or unavailable." });
  }

  return res.json({
    token,
    account: {
      id: String(team._id),
      username: team.username,
      name: team.name,
      members: team.members,
      logoUrl: team.logoUrl,
      role: "team"
    }
  });
}
