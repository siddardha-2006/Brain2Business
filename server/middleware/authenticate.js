import jwt from "jsonwebtoken";
import { Admin } from "../models/Admin.js";
import { RoomAdmin } from "../models/RoomAdmin.js";
import { Team } from "../models/Team.js";
import { AUTH_COOKIE_NAME } from "../utils/cookies.js";

/**
 * Verifies JWT from HttpOnly cookie (or Authorization Bearer fallback),
 * loads the active account from MongoDB, and attaches req.user.
 */
export async function authenticate(req, res, next) {
  try {
    const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
    const authHeader = req.headers.authorization;
    const bearerToken =
      authHeader && authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;

    const token = cookieToken || bearerToken;
    if (!token) {
      return res.status(401).json({ message: "Authentication required." });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error("JWT_SECRET is not configured.");
    }

    const payload = jwt.verify(token, secret);
    if (!payload?.sub || !payload?.role) {
      return res.status(401).json({ message: "Invalid authentication token." });
    }

    if (payload.role === "admin") {
      const admin = await Admin.findById(payload.sub).select("username role isActive").lean();
      if (!admin || !admin.isActive) {
        return res.status(401).json({ message: "Account is inactive or unavailable." });
      }
      req.user = {
        id: String(admin._id),
        role: "admin",
        username: admin.username
      };
      return next();
    }

    if (payload.role === "room_admin") {
      const roomAdmin = await RoomAdmin.findById(payload.sub)
        .select("username displayName roomId role isActive")
        .populate("roomId", "name code isActive")
        .lean();
      if (!roomAdmin || !roomAdmin.isActive || !roomAdmin.roomId) {
        return res.status(401).json({ message: "Room Admin account is inactive or unassigned." });
      }
      req.user = {
        id: String(roomAdmin._id),
        role: "room_admin",
        username: roomAdmin.username,
        displayName: roomAdmin.displayName || roomAdmin.username,
        roomId: String(roomAdmin.roomId._id),
        roomName: roomAdmin.roomId.name
      };
      return next();
    }

    if (payload.role === "team") {
      const team = await Team.findById(payload.sub)
        .select("name members logoUrl username isActive")
        .lean();
      if (!team || !team.isActive) {
        return res.status(401).json({ message: "Team account is inactive or unavailable." });
      }
      req.user = {
        id: String(team._id),
        role: "team",
        username: team.username,
        name: team.name
      };
      return next();
    }

    return res.status(401).json({ message: "Unsupported account role." });
  } catch (err) {
    if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
      return res.status(401).json({ message: "Session expired or invalid. Please log in again." });
    }
    return next(err);
  }
}
