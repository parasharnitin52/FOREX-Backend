// utils/logAudit.js
import axios from "axios";

const AUDIT_SERVICE_URL = process.env.AUDIT_SERVICE_URL || "http://localhost:8080/v1/auth/audit-logs";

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
    await axios.post(AUDIT_SERVICE_URL, {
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
