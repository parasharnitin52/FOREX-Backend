// utils/logAudit.js
import axios from "axios";

const USER_SERVICE_URL = process.env.USER_SERVICE_URL || "http://localhost:8080";

export async function logAudit({
  userId = null,
  userName = null,
  userType,
  activity,
  entity = null,
  entityId = null,
  // beforeChanges = null,
  // afterChanges = null
}) {
  try {
    await axios.post(`${USER_SERVICE_URL}/v1/auth`, {
      userId,
      userName,
      userType,
      activity,
      entity,
      entityId,
      // beforeChanges,
      // afterChanges,
      logged_at: new Date(),
    });
  } catch (err) {
    console.error("Audit log failed:", err.message);
  }
}
