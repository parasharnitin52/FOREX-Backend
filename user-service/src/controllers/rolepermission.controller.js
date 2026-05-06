import { Role, Permission, RolePermission } from "../models/index.js";

// Assign permissions to a role
export const assignPermissionsToRole = async (req, res, next) => {
  try {
    const { roleId } = req.params; // from URL
    const { permissionIds } = req.body; // from body

    if (!roleId) {
      return res.status(400).json({
        success: false,
        message: "Role ID is required"
      });
    }

    if (!permissionIds || !Array.isArray(permissionIds) || permissionIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "permissionIds must be a non-empty array"
      });
    }

    // 1. Find role
    const role = await Role.findByPk(roleId);
    if (!role) {
      return res.status(404).json({
        success: false,
        message: "Role not found"
      });
    }

    // 2. Find all permissions
    const permissions = await Permission.findAll({
      where: { id: permissionIds }
    });

    if (permissions.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No valid permissions found"
      });
    }

    // 3. Assign permissions (through junction table)
    await role.setPermissions(permissions); // or addPermissions() if you want to keep existing

    return res.status(200).json({
      success: true,
      message: "Permissions assigned successfully",
      data: { role, permissions }
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal server error"
    });
  }
};

// Get permissions of a role
export const getRolePermissions = async (req, res) => {
  try {
    const { roleId } = req.params;

    const role = await Role.findByPk(roleId, {
      include: {
        model: Permission,
        through: { attributes: [] } // hide join table
      }
    });

    if (!role) {
      return res.status(404).json({
        statusCode: 404,
        success: false,
        message: "Role not found",
      });
    }

    return res.status(200).json({
      statusCode: 200,
      success: true,
      data: role,
    });
  } catch (error) {
    return res.status(500).json({
      statusCode: 500,
      success: false,
      message: error.message,
    });
  }
};
