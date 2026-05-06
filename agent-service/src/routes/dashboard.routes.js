import express from "express";
import { getDashboardData } from "../controllers/dashboard.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { checkAgentPermission } from "../middlewares/checkagentpermission.js";

const router = express.Router();

// GET /api/dashboard?startDate=2024-07-01&endDate=2024-07-31
router.get("/",authMiddleware,checkAgentPermission("Dashboard", "view"), getDashboardData);

export default router;
