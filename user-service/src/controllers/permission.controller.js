import { Permission } from "../models/index.js";


import { updateRolePermission, getRolePermissionsByRoleName } from "../services/user.service.js"

import {ApiResponse} from "../utils/apiresponse.js";

export const createPermission = async (req, res) => {
  try {
    const { module, action } = req.body;
    const permission = await Permission.create({ module, action });

    return res.status(201).json({
      statusCode: 201,
      success: true,
      message: "Permission created successfully",
      data: permission
    });
  } catch (error) {
    return res.status(500).json({
      statusCode: 500,
      success: false,
      message: error.message
    });
  }
};

export const getPermissions = async (req, res) => {
  try {
    const permissions = await Permission.findAll();
    return res.status(200).json({
      statusCode: 200,
      success: true,
      data: permissions
    });
  } catch (error) {
    return res.status(500).json({
      statusCode: 500,
      success: false,
      message: error.message
    });
  }
};


export const updateRolePermissionController = async (req, res) => {
  try {
    const { roleId, modules } = req.body;

    // ✅ Check if body is empty
    if (!req.body || Object.keys(req.body).length === 0) {
      return res
        .status(400)
        .json(new ApiResponse(400, null, "Request body cannot be empty", false));
    }

    // ✅ Validate roleId exists
    if (!roleId) {
      return res
        .status(400)
        .json(new ApiResponse(400, null, "roleId is required in request body", false));
    }

    // ✅ Validate modules exists
    if (!modules) {
      return res
        .status(400)
        .json(new ApiResponse(400, null, "modules field is required in request body", false));
    }

    // ✅ Validate modules is an array
    if (!Array.isArray(modules)) {
      return res
        .status(400)
        .json(new ApiResponse(400, null, `modules must be an array, received: ${typeof modules}`, false));
    }

    // ✅ Validate modules is not empty
    if (modules.length === 0) {
      return res
        .status(400)
        .json(new ApiResponse(400, null, "modules array cannot be empty. At least one module is required", false));
    }

    // ✅ Update all permissions (service will handle detailed validation)
    const updated = await updateRolePermission(roleId, modules);

    return res
      .status(200)
      .json(new ApiResponse(200, updated, "All permissions updated successfully", true));
  } catch (error) {
    console.error("❌ Update Permissions Error:", error);
    
    // Return detailed error message from service
    return res
      .status(error.statusCode || 500)
      .json(
        new ApiResponse(
          error.statusCode || 500,
          null,
          error.message || "Internal Server Error",
          false
        )
      );
  }
};


export const getRolePermissionsByRoleNameController = async (req, res) => {
  try {
    const { roleName } = req.params;

    const permissions = await getRolePermissionsByRoleName(roleName);

    return res
      .status(200)
      .json(new ApiResponse(200, permissions, "Permissions fetched successfully", true));
  } catch (error) {
    console.error("Get Permissions Error:", error);
    return res
      .status(error.statusCode || 500)
      .json(
        new ApiResponse(
          error.statusCode || 500,
          null,
          error.message || "Internal Server Error",
          false
        )
      );
  }
};