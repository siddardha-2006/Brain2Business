import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/authRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import teamRoutes from "./routes/teamRoutes.js";
import roomAdminRoutes from "./routes/roomAdminRoutes.js";
import { errorHandler } from "./middleware/errorHandler.js";

export function getAllowedOrigins() {
  const raw = [
    process.env.CLIENT_URLS,
    process.env.CLIENT_URL,
    process.env.TEAM_URL,
    process.env.ADMIN_URL,
    process.env.ROOM_ADMIN_URL
  ]
    .filter(Boolean)
    .join(",");

  const parsed = raw
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  if (parsed.length > 0) {
    return Array.from(new Set(parsed));
  }

  return ["http://localhost:5173", "http://localhost:5174", "http://localhost:5175"];
}

export function createApp() {
  const app = express();

  // Required behind Render's TLS reverse proxy for secure cookies & rate limiting
  app.set("trust proxy", 1);

  const allowedOrigins = getAllowedOrigins();
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          return callback(null, true);
        }
        const normalized = origin.trim().replace(/\/+$/, "");
        if (allowedOrigins.includes(normalized)) {
          return callback(null, true);
        }
        return callback(new Error("CORS origin not allowed."));
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"]
    })
  );

  app.use(express.json({ limit: "256kb" }));
  app.use(cookieParser());

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", service: "b2b-event-platform" });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/admin", adminRoutes);
  app.use("/api/room-admin", roomAdminRoutes);
  app.use("/api/team", teamRoutes);

  app.use((_req, res) => {
    res.status(404).json({ message: "API endpoint not found." });
  });

  app.use(errorHandler);

  return app;
}
