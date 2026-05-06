import express from "express";
import { getDashboardSummary } from "../controllers/dashboard.controller.js";

const router = express.Router();

import {  verifyAdmin} from "../middlewares/auth.middleware.js";

// Admin dashboard API
router.get("/",verifyAdmin, getDashboardSummary);


export default router;
