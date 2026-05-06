import express from "express";
import {
  getScheduler,
  updateScheduler,
  manualRefresh,
  createScheduler,   // <-- add this
} from "../controllers/adminscheduler.controller.js";

const router = express.Router();

// Get scheduler
router.get("/", getScheduler);

// Create scheduler (missing one)
router.post("/", createScheduler);

// Update scheduler
router.put("/", updateScheduler);

// Manual refresh
router.post("/refresh", manualRefresh);

export default router;
