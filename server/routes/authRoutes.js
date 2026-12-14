import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { adminLogin, getMe, logout, teamLogin } from "../controllers/authController.js";
import { authenticate } from "../middleware/authenticate.js";
import { validateBody } from "../middleware/validateRequest.js";

const router = Router();

const loginSchema = z.object({
  username: z.string().trim().min(1, "Username is required.").max(64),
  password: z.string().min(1, "Password is required.").max(128)
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many login attempts. Please try again shortly." }
});

router.post("/admin/login", loginLimiter, validateBody(loginSchema), adminLogin);
router.post("/team/login", loginLimiter, validateBody(loginSchema), teamLogin);
router.post("/logout", authenticate, logout);
router.get("/me", authenticate, getMe);

export default router;
