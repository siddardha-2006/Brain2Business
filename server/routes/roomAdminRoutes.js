import { Router } from "express";
import { getRoomAdminBoard } from "../controllers/roomController.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRole } from "../middleware/authorizeRole.js";

const router = Router();

router.use(authenticate, authorizeRole("room_admin"));

router.get("/board", getRoomAdminBoard);

export default router;
