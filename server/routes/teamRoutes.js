import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import {
  getOwnProgress,
  getOwnScore,
  getOwnTeamProfile,
  getSingleTeamQuestion,
  getStageQuestions,
  submitTeamAnswer
} from "../controllers/progressController.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRole } from "../middleware/authorizeRole.js";
import { validateBody } from "../middleware/validateRequest.js";

const router = Router();

router.use(authenticate, authorizeRole("team"));

const submitSchema = z.object({
  answer: z.union([
    z.string().trim().min(1, "Answer cannot be empty."),
    z.number(),
    z.boolean(),
    z.array(z.string().trim().min(1, "Each answer field must be filled.")).min(1),
    z.record(z.string(), z.unknown())
  ])
});

const submitLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many submissions in a short window. Please wait a moment." }
});

router.get("/me", getOwnTeamProfile);
router.get("/progress", getOwnProgress);
router.get("/score", getOwnScore);
router.get("/stages/:stage/questions", getStageQuestions);
router.get("/questions/:id", getSingleTeamQuestion);
router.post("/questions/:id/submit", submitLimiter, validateBody(submitSchema), submitTeamAnswer);

export default router;
