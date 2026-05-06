import express from "express";
import {
  getSchedulerStatus,
  updateSchedulerSettings,
  triggerManualRateUpdate,
} from "../controllers/scheduler.controller.js";

import {verifyAdmin} from "../middlewares/auth.middleware.js";

const router = express.Router();

router.get("/status",verifyAdmin, getSchedulerStatus); // get scheduler info
router.post("/update-config",verifyAdmin, updateSchedulerSettings); // enable/disable & change frequency
router.post("/manual-update",verifyAdmin, triggerManualRateUpdate); // manual trigger

export default router;
