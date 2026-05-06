// src/routes/auditLog.routes.js
import express from "express";
import { getAuditLogsController } from "../controllers/auditlog.controller.js";
import { deleteAuditLogById, deleteAllAuditLogs } from "../controllers/auditlog.controller.js";

import { AuditLog } from "../db/index.js";
const router = express.Router();

router.get("/audit-logs", getAuditLogsController);
// Delete a specific audit log by ID
router.delete("/audit-logs/:id", deleteAuditLogById);

// Delete all audit logs (optional)

router.post("/", async (req, res) => {
  try {
    const log = await AuditLog.create({ ...req.body });
    res.status(201).json({ success: true, data: log });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});



export default router;
