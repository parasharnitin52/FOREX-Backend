// src/controllers/auditLog.controller.js
import { AuditLog } from "../db/index.js";
import { getAuditLogs } from "../services/auditlog.service.js";
export const deleteAuditLogById = async (req, res) => {
  const { id } = req.params;

  try {
    const log = await AuditLog.findByPk(id);
    if (!log) {
      return res.status(404).json({ success: false, message: "Audit log not found" });
    }

    await log.destroy();
    return res.json({ success: true, message: "Audit log deleted successfully" });
  } catch (error) {
    console.error("Error deleting audit log:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// Delete all audit logs
export const deleteAllAuditLogs = async (req, res) => {
  try {
    const count = await AuditLog.destroy({ where: {} });
    return res.json({ success: true, message: `Deleted ${count} audit logs` });
  } catch (error) {
    console.error("Error deleting all audit logs:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};
export const getAuditLogsController = async (req, res) => {
  try {
     let { page = 1, limit = 20 } = req.query;

    // Convert to numbers and validate
    page = parseInt(page);
    limit = parseInt(limit);

    if (isNaN(page) || page < 1) page = 1;
    if (isNaN(limit) || limit < 1 || limit > 100) limit = 20;


    const data = await getAuditLogs({ page, limit});
    res.json({ success: true, data, message: "Audit logs fetched successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
