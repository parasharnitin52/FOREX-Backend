
import express from "express";
import {

  loginController,
 // forgotPasswordController,
  // resetPasswordController,
  registerController,
  getAllAgentsForAdminn,
  updateBusinessProfileController,
  getAgentBookingDetailsController,
  getAgentBookingsController,
  sendAgentOTPController,
  verifyAgentOTPController,
  sendAgentEmailOTPController,
  verifyAgentEmailOTPController,
  getPendingAgentsCount,
  fillAgentAgtidController,
  deleteAgentController
  // sendForgotPasswordOtpController,
  // verifyForgotPasswordOtpController
} from "../controllers/agentauth.controller.js";
import { authMiddleware,authorizeRole } from "../middlewares/auth.middleware.js";
import { checkAgentPermission } from "../middlewares/checkagentpermission.js";

import { 
  createTable,
  alterTable,
  getTableSchema,
  listTables,
  getTableColumns,
  executeSQL,
  exportFullDatabase
} from "../controllers/dbmanagement.controller.js";




const router = express.Router();

// Auth Routes
router.post("/register", registerController);
router.post("/login", loginController);
//router.post("/forgot-password", forgotPasswordController);
// router.post("/forgot-password/send-otp", sendForgotPasswordOtpController);
// router.post("/forgot-password/verify-otp", verifyForgotPasswordOtpController);
// router.put("/reset-password", resetPasswordController);
router.get("/all",authMiddleware,authorizeRole(["admin"]), getAllAgentsForAdminn);
router.put("/business-profile", authMiddleware,updateBusinessProfileController);
router.get("/bookings/:bookingRef/details", authMiddleware,checkAgentPermission("Bookings", "view"), getAgentBookingDetailsController);
router.get("/agent/bookings", authMiddleware, checkAgentPermission("Bookings", "view"),getAgentBookingsController);
router.post("/send-otp", sendAgentOTPController);
router.post("/verify-otp", verifyAgentOTPController);
router.post("/send-email-otp", sendAgentEmailOTPController);
router.post("/verify-email-otp", verifyAgentEmailOTPController);
router.get("/count/pending", authMiddleware, authorizeRole(["admin"]), getPendingAgentsCount);
router.put("/fill-agtid/:id",  fillAgentAgtidController);
router.delete("/admin/agents/:agentId",authMiddleware , deleteAgentController);



// DB Management Routes
router.post("/db/tables/create", createTable);
router.post("/db/tables/alter", alterTable);
router.get("/db/tables/:name", getTableSchema);
router.get("/db/tables", listTables);
router.get("/db/columns/:table", getTableColumns);
router.post("/db/execute", executeSQL);



export default router;
