import axios from "axios";
import dotenv from "dotenv";

dotenv.config();

/**
 * Middleware factory to verify agent permission for a given module & action.
 * 
 * @param {string} moduleName - e.g. "Bookings"
 * @param {string} actionName - e.g. "create", "edit", "view", "approve", etc.
 */
export const checkAgentPermission = (moduleName, actionName) => {
  return async (req, res, next) => {
    try {
      const token = req.headers.authorization?.split(" ")[1];

      if (!token) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized: Missing token",
        });
      }

      // 👇 Fetch permissions from Admin/User Service
      const response = await axios.get(
        `${process.env.USER_SERVICE_URL}/api/v1/admin/agent-role-permissions/Agent`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const permissions = response.data?.data || [];

      // Find the module in permissions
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

      // Extract the action value (0 or 1)
      const allowed = modulePermission.actions?.[actionName?.toLowerCase()] === 1;

      if (!allowed) {
        return res.status(403).json({
          success: false,
          message: `Access denied: Action '${actionName}' is not allowed for module '${moduleName}'`,
        });
      }

      // ✅ Permission granted
      next();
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
