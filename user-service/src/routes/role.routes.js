import express from "express";
import {
  createRole,
  getRoles,
  assignPermissionsToRole,
  assignRoleToUser
} from "../controllers/role.controller.js";

const router = express.Router();

// Role CRUD
router.post("/", createRole);       // Create role
router.get("/", getRoles);          // Get all roles

// Role Permissions
router.post("/assign-permissions", assignPermissionsToRole);

// Assign Role to User
router.post("/assign-user", assignRoleToUser);

export default router;
