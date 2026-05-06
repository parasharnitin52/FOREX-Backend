import axios from "axios";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";

dotenv.config();

/**
 * Middleware factory to verify agent permission for a given module & action.
 *
 * @param {string} moduleName - e.g. "Bookings"
 * @param {string} actionName - e.g. "create", "edit", "view", etc.
 */
export const checkAgentPermission = (moduleName, actionName) => {
  return async (req, res, next) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized: Missing token",
        });
      }

      const token = authHeader.split(" ")[1];

      // ✅ Decode token (without verifying signature, since we just need the role)
      const decoded = jwt.decode(token);

      // If token doesn’t contain role info, reject
      if (!decoded || !decoded.role) {
        return res.status(400).json({
          success: false,
          message: "Invalid token: Role not found",
        });
      }

      // ✅ If the role is USER → Skip permission check
      if (decoded.role.toLowerCase() === "user") {
        return next();
      }

      // ✅ If the role is AGENT → Check agent permissions
      if (decoded.role.toLowerCase() === "agent") {
        const response = await axios.get(
          `${process.env.USER_SERVICE_URL}/api/v1/admin/agent-role-permissions/Agent`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        const permissions = response.data?.data || [];

        // Find module permission
        const modulePermission = permissions.find(
          (perm) =>
            perm.moduleName?.toLowerCase() === moduleName.toLowerCase()
        );

        if (!modulePermission) {
          return res.status(403).json({
            success: false,
            message: `Access denied: No permissions for module '${moduleName}'`,
          });
        }

        // Check if specific action is allowed
        const allowed =
          modulePermission.actions?.[actionName?.toLowerCase()] === 1;

        if (!allowed) {
          return res.status(403).json({
            success: false,
            message: `Access denied: Action '${actionName}' is not allowed for module '${moduleName}'`,
          });
        }

        return next();
      }

      // ✅ For other roles (like Admin), you can decide what to do
      return next();
    } catch (error) {
      console.error("❌ Permission check failed:", error.message);

      return res.status(500).json({
        success: false,
        message: "Failed to verify permissions",
        error: error.message,
      });
    }
  };
};