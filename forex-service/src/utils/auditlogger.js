import { v4 as uuidv4 } from 'uuid';
import db from '../db/index.js';

export async function logAudit({ userId, activity, beforeChanges = null, afterChanges = null }) {
  const id = uuidv4();

  try {
    await db.query(
      `INSERT INTO audit_logs (id, activity, logged_at, user_id, beforechanges, afterchanges)
       VALUES ($1, $2, NOW(), $3, $4, $5)`,
      [id, activity, userId, beforeChanges, afterChanges]
    );
  } catch (error) {
    console.error('Failed to insert audit log:', error);
  }
}
