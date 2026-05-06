
import express from "express";
import {
  createAgentRate,
  updateAgentRate,
  getAgentRates,
  getAgentRateByCurrency,
  triggerAgentRateSync,
  manualSyncAgentRates,
  getAdminRateController,
  currencyConvertorController,
  getAgentVerificationStatus
  
} from "../controllers/rate.controller.js";
import { authMiddleware ,authorizeRole} from "../middlewares/auth.middleware.js";// Your auth middleware
import { checkAgentPermission } from "../middlewares/checkagentpermission.js";

const router = express.Router();

// Protected agent routes (require authentication)
router.post("/create", authMiddleware, authorizeRole(["agent"]),checkAgentPermission("Rates & Margin", "create"),  createAgentRate);
router.put("/:id",authMiddleware, authorizeRole(["agent"]),checkAgentPermission("Rates & Margin", "edit"),  updateAgentRate);
router.get("/list",authMiddleware, authorizeRole(["agent"]),checkAgentPermission("Rates & Margin", "view"),  getAgentRates);
router.get("/:fromCurrency/:toCurrency", authMiddleware, authorizeRole(["agent"]), getAgentRateByCurrency);
router.post("/sync",  manualSyncAgentRates);
router.post("/convert", authMiddleware, authorizeRole(["agent"]), currencyConvertorController);
// Webhook endpoint (called by Admin service - add webhook auth if needed)
router.post("/webhook/sync", triggerAgentRateSync);

router.get("/admin-rate/:fromCurrency/:toCurrency", getAdminRateController);
router.get("/verification-status", authMiddleware, authorizeRole(["agent"]), getAgentVerificationStatus);

//test

export default router;

