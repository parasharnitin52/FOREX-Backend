// // src/middlewares/auditLog.middleware.js
// import { createAuditLog } from "../services/auditLog.service.js";

// export const auditLogMiddleware = (action) => {
//   return async (req, res, next) => {
//     res.on("finish", async () => {
//       if (req.user) {
//         await createAuditLog({
//           userId: req.user.id,
//           userName: req.user.name,
//           userType: req.user.role,
//           action,
//           details: { body: req.body, params: req.params },
//           req,
//         });
//       }
//     });
//     next();
//   };
// };


// src/middlewares/auditLog.middleware.js
import { createAuditLog } from "../services/auditlog.service.js";

/**
 * Audit Log Middleware
 * @param {string} activity - Description of the activity to log
 * @param {function} getBeforeAfter - Optional function to provide before/after snapshots for updates
 */
export const auditLogMiddleware = (activity, getBeforeAfter = null) => {
  return async (req, res, next) => {
    // Execute after response is finished
    res.on("finish", async () => {
      if (!req.userId) return; // Skip if user is not authenticated

      let beforeChanges = null;
      let afterChanges = null;

      if (typeof getBeforeAfter === "function") {
        try {
          const changes = await getBeforeAfter(req, res);
          beforeChanges = changes.beforeChanges || null;
          afterChanges = changes.afterChanges || null;
        } catch (err) {
          console.error("Failed to get before/after changes for audit:", err);
        }
      }

      try {
        await createAuditLog({
          userId: req.userId,
          userName: req.user?.fullName,
          userType: req.user?.role,
          activity,
          beforeChanges,
          afterChanges,
        });
      } catch (err) {
        console.error("Audit log failed:", err);
      }
    });

    next();
  };
};
