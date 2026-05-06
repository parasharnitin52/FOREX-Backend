import express from "express";
import { getProfile,updateProfile,updateVerificationStatus} from "../controllers/profile.controller.js";
import { authMiddleware, authorizeRole } from "../middlewares/auth.middleware.js";
import { checkAgentPermission } from "../middlewares/checkagentpermission.js";


const router = express.Router();

router.get("/",authMiddleware,authorizeRole(["agent","admin"]), getProfile);
router.get("/booking/:userId", getProfile);
router.put("/",authMiddleware,authorizeRole(["agent","admin"]), updateProfile);
router.patch("/:userId/verification-status",authMiddleware,authorizeRole(["admin"]), updateVerificationStatus);


export default router;
