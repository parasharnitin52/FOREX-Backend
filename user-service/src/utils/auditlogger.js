

// utils/logAudit.js
import { AuditLog } from "../db/index.js";

export async function logAudit({
  userId = null,
  userName = null,
  userType,
  activity,
  entity = null,
  entityId = null,
  beforeChanges = null,
  afterChanges = null
}) {
  try {
    // Always write directly to DB inside user-service
    await AuditLog.create({
      userId,
      userName,
      userType,
      activity,
      entity,
      entityId,
      beforeChanges,
      afterChanges,
      logged_at: new Date(),
    });
  } catch (err) {
    console.error("Audit log failed:", err.message);
  }
}
