import express from "express";
import { assignPermissionsToRole, getRolePermissions } from "../controllers/rolepermission.controller.js";

const router = express.Router();

// Assign permissions to role
router.post("/:roleId/permissions", assignPermissionsToRole);

// Get permissions of role
router.get("/:roleId/permissions", getRolePermissions);

export default router;
