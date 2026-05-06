import express from "express";
import { createPermission, getPermissions } from "../controllers/permission.controller.js";

const router = express.Router();

router.post("/", createPermission);   // Create permission
router.get("/", getPermissions);      // Get all permissions

export default router;
