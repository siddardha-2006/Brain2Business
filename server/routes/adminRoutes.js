import { Router } from "express";
import { z } from "zod";
import {
  createTeam,
  deactivateOrDeleteTeam,
  getTeamById,
  getTeamProgressForAdmin,
  listTeams,
  resetTeamPassword,
  updateTeam,
  updateTeamStageAccess
} from "../controllers/teamController.js";
import {
  archiveOrDeleteQuestion,
  createQuestion,
  getQuestionById,
  listQuestions,
  updateQuestion
} from "../controllers/questionController.js";
import {
  getAdminOverview,
  getLeaderboard,
  resetEventProgress,
  startEvent,
  updateEventSettings
} from "../controllers/leaderboardController.js";
import {
  assignTeamsToRoom,
  createRoom,
  createRoomAdmin,
  deleteRoom,
  deleteRoomAdmin,
  getRoomProgressForAdmin,
  listRooms,
  updateRoom,
  updateRoomAdmin
} from "../controllers/roomController.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRole } from "../middleware/authorizeRole.js";
import { validateBody } from "../middleware/validateRequest.js";

const router = Router();

router.use(authenticate, authorizeRole("admin"));

const createTeamSchema = z.object({
  name: z.string().trim().min(2, "Team name is required.").max(100),
  members: z.array(z.string().trim().min(1)).min(1, "At least one member is required."),
  logoUrl: z.string().trim().optional().default(""),
  username: z.string().trim().min(3, "Username must be at least 3 characters.").max(64),
  password: z.string().min(6, "Password must be at least 6 characters.").max(128),
  roomId: z.string().trim().nullable().optional(),
  isActive: z.boolean().optional()
});

const updateTeamSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  members: z.array(z.string().trim().min(1)).min(1).optional(),
  logoUrl: z.string().trim().optional(),
  username: z.string().trim().min(3).max(64).optional(),
  roomId: z.string().trim().nullable().optional(),
  isActive: z.boolean().optional()
});

const resetPasswordSchema = z.object({
  password: z.string().min(6, "Password must be at least 6 characters.").max(128)
});

const questionStages = z.enum(["easy", "medium", "hard", "bonus"]);
const questionStatuses = z.enum(["draft", "published", "archived"]);

const createQuestionSchema = z.object({
  title: z.string().trim().max(160).optional().default(""),
  questionText: z.string().trim().min(1, "Question text is required."),
  stage: questionStages,
  imageUrl: z.string().trim().optional().default(""),
  imageAlt: z.string().trim().max(240).optional().default(""),
  order: z.coerce.number().int().min(0).optional().default(1),
  answerType: z.string().trim().optional().default("pending"),
  answerConfig: z.record(z.string(), z.unknown()).optional().default({}),
  points: z.coerce.number().min(0).nullable().optional(),
  wrongPenalty: z.coerce.number().min(0).nullable().optional(),
  status: questionStatuses.optional().default("draft")
});

const updateQuestionSchema = createQuestionSchema.partial();

const eventSettingsSchema = z.object({
  eventName: z.string().trim().min(1).max(120).optional(),
  isActive: z.boolean().optional(),
  isCompleted: z.boolean().optional(),
  durationMinutes: z.coerce.number().int().min(1).max(1440).optional()
});

const startEventSchema = z.object({
  durationMinutes: z.coerce.number().int().min(1).max(1440).optional()
});

const resetEventSchema = z.object({
  secretKey: z.string().trim().min(1, "Secret key is required.").max(128),
  eventName: z.string().trim().min(1).max(120).optional()
});

const createRoomSchema = z.object({
  name: z.string().trim().min(2, "Room name is required.").max(80),
  code: z.string().trim().min(1, "Room code is required.").max(20),
  capacity: z.coerce.number().int().min(1).max(12).optional().default(12),
  isActive: z.boolean().optional()
});

const updateRoomSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  code: z.string().trim().min(1).max(20).optional(),
  capacity: z.coerce.number().int().min(1).max(12).optional(),
  isActive: z.boolean().optional()
});

const assignRoomTeamsSchema = z.object({
  teamIds: z.array(z.string().trim().min(1)).max(12)
});

const createRoomAdminSchema = z.object({
  username: z.string().trim().min(3, "Username must be at least 3 characters.").max(64),
  password: z.string().min(6, "Password must be at least 6 characters.").max(128),
  displayName: z.string().trim().max(80).optional(),
  isActive: z.boolean().optional()
});

const updateRoomAdminSchema = z.object({
  displayName: z.string().trim().max(80).optional(),
  password: z.string().min(6).max(128).optional().or(z.literal("")),
  roomId: z.string().trim().min(1).optional(),
  isActive: z.boolean().optional()
});

const teamStageAccessSchema = z.object({
  stages: z.array(z.enum(["easy", "medium", "hard", "bonus"])).max(4),
  bypassEventWait: z.boolean().optional()
});

// Overview & Event Settings
router.get("/overview", getAdminOverview);
router.patch("/settings", validateBody(eventSettingsSchema), updateEventSettings);
router.post("/start-event", validateBody(startEventSchema), startEvent);
router.post("/reset-event", validateBody(resetEventSchema), resetEventProgress);

// Rooms & Room Admins
router.get("/rooms", listRooms);
router.post("/rooms", validateBody(createRoomSchema), createRoom);
router.patch("/rooms/:id", validateBody(updateRoomSchema), updateRoom);
router.delete("/rooms/:id", deleteRoom);
router.put("/rooms/:id/teams", validateBody(assignRoomTeamsSchema), assignTeamsToRoom);
router.get("/rooms/:id/progress", getRoomProgressForAdmin);
router.post("/rooms/:id/admins", validateBody(createRoomAdminSchema), createRoomAdmin);
router.patch("/room-admins/:id", validateBody(updateRoomAdminSchema), updateRoomAdmin);
router.delete("/room-admins/:id", deleteRoomAdmin);

// Teams
router.post("/teams", validateBody(createTeamSchema), createTeam);
router.get("/teams", listTeams);
router.get("/teams/:id", getTeamById);
router.patch("/teams/:id", validateBody(updateTeamSchema), updateTeam);
router.delete("/teams/:id", deactivateOrDeleteTeam);
router.post("/teams/:id/reset-password", validateBody(resetPasswordSchema), resetTeamPassword);
router.get("/teams/:id/progress", getTeamProgressForAdmin);
router.put("/teams/:id/stage-access", validateBody(teamStageAccessSchema), updateTeamStageAccess);

// Questions
router.post("/questions", validateBody(createQuestionSchema), createQuestion);
router.get("/questions", listQuestions);
router.get("/questions/:id", getQuestionById);
router.patch("/questions/:id", validateBody(updateQuestionSchema), updateQuestion);
router.delete("/questions/:id", archiveOrDeleteQuestion);

// Leaderboard
router.get("/leaderboard", getLeaderboard);

export default router;
