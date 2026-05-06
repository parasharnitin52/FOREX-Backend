import { Role, Permission, RolePermission, UserRole } from "../models/index.js";

// ✅ Create Role
export const createRole = async (req, res) => {
  try {
    const { roleName, description } = req.body;

    const role = await Role.create({ roleName, description });

    return res.status(201).json({
      statusCode: 201,
      success: true,
      message: "Role created successfully",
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

// ✅ Get Roles with Permissions
export const getRoles = async (req, res) => {
  try {
    const roles = await Role.findAll({
      include: [
        {
          model: Permission,
          through: { attributes: [] }, // hide junction table
        },
      ],
    });

    return res.status(200).json({
      statusCode: 200,
      success: true,
      data: roles,
      message: "Roles fetched successfully",
    });
  } catch (error) {
    return res.status(500).json({
      statusCode: 500,
      success: false,
      message: error.message,
    });
  }
};

// ✅ Assign Permissions to Role
export const assignPermissionsToRole = async (req, res) => {
  try {
    const { roleId, permissionIds } = req.body; // expects an array of permissionIds

    const role = await Role.findByPk(roleId);
    if (!role) {
      return res.status(404).json({ success: false, message: "Role not found" });
    }

    // Clear old permissions & assign new ones
    await RolePermission.destroy({ where: { roleId } });
    const newAssignments = permissionIds.map((pid) => ({
      roleId,
      permissionId: pid,
    }));
    await RolePermission.bulkCreate(newAssignments);

    return res.status(200).json({
      success: true,
      message: "Permissions assigned successfully",
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ✅ Assign Role to User
export const assignRoleToUser = async (req, res) => {
  try {
    const { userId, roleId } = req.body;

    const role = await Role.findByPk(roleId);
    if (!role) {
      return res.status(404).json({ success: false, message: "Role not found" });
    }

    await UserRole.create({ userId, roleId });

    return res.status(200).json({
      success: true,
      message: "Role assigned to user successfully",
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
