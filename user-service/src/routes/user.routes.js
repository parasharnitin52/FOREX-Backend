import express from "express";
//import { updateUserByAdmin } from "../controllers/user.controller.js";//new
////
import { exportUsersToCsvController} from "../controllers/user.controller.js";
//////////////////////
import {
  assignRoleController,
  registerUserController,
  loginUserController,
  logoutUserController,
  refreshTokenController,
  //forgotPasswordSendVerificationCode,
  //forgotPasswordVerifyVerificationCode,
  resetPasswordController,
  //forgotPasswordController,
  sendForgotPasswordOtpController,
  verifyForgotPasswordOtpController,
  checkEmailController,
  getUserByIdController,
  updateUserController,
  //sendOtpController,
  getProfileDetailsController,
  editProfileContoller,
  changePasswordController,
  addUserInterestResponses,
  getProfilePicUrl,
  uploadProfilePic,
  //addRole,
  deleteAccountController,
 // getAllRoles,
  socialLogin,
  verifyEmail,
  resendEmailVerification,
  getAllAgentsAdmin,
  getAgentProfileForAdmin,
  putagentstatus,
  verifyOtpController,
  sendOtpController,
  sendEmailOtpController,
  verifyEmailOtpController,
  updateVerifyEmailController,
  updateSendEmailController,
  updatePhoneverifyOtpController,
  updatePhonesendOtpController,
  sendLoginEmailOtpController,
  loginWithOtpController,
  checkPhoneVerified,
  checkEmailVerified,
  createRoleController,
  getAllRolesController,
  updatePincodeServiceabilityController,
  deleteUserController

} from "../controllers/user.controller.js";
import { verifyToken, verifyAdmin, verifyJWT } from "../middlewares/auth.middleware.js";


// import { authMiddleware } from "../middlewares/auth.middleware.js";

import { verifyJWT as authMiddleware } from "../middlewares/auth.middleware.js";
// import { verifyAdminToken as authMiddleware } from "../middlewares/auth.middleware.js";


const router = express.Router();

////////////////////
router.get('/export-csv',verifyAdmin, exportUsersToCsvController );
//////////////////////
//router.put("/:id/admin-update", verifyAdmin, updateUserByAdmin);//new
// Auth routes (no auth required)
router.post("/register", registerUserController);
router.post("/login", loginUserController);
router.post("/verify-otp", verifyOtpController);
router.post("/send-otp", sendOtpController);
router.post("/send-email-otp", sendEmailOtpController);
router.post("/verify-email-otp", verifyEmailOtpController);


//Login new Routes
router.post("/send-login-email-otp", sendLoginEmailOtpController);
router.post("/login-with-otp", loginWithOtpController);

router.post("/refresh-token", refreshTokenController);
//router.post("/send-otp", sendOtpController);
router.post("/social-login", socialLogin);
router.post("/assign-role", verifyToken, verifyAdmin, assignRoleController);

//router.post("/forgot-password/send-code", forgotPasswordSendVerificationCode);
//router.post("/forgot-password/verify-code", forgotPasswordVerifyVerificationCode);
router.post("/forgot-password/send-otp", sendForgotPasswordOtpController);
router.post("/forgot-password/verify-otp", verifyForgotPasswordOtpController);
router.put("/reset-password", resetPasswordController);
//router.post("/forgot-password", forgotPasswordController);
router.post("/check-email",checkEmailController),
router.get("/users/me",verifyToken, getUserByIdController);
router.put("/users/me",verifyToken, updateUserController);
router.post("/update/send-email", verifyToken, updateSendEmailController);
router.post("/update/verify-email", verifyToken, updateVerifyEmailController);  
router.post("/update/send-otp", verifyToken, updatePhonesendOtpController);
router.post("/update/verify-otp", verifyToken, updatePhoneverifyOtpController);

router.post("/verify-email", verifyEmail);
router.post("/resend-verification-email", resendEmailVerification);

// Auth routes (auth required)
router.post("/logout", verifyJWT, logoutUserController);

// User profile routes (auth required)
router.get("/user/profile/:userId",verifyToken, getProfileDetailsController);
router.put("/user/profile", editProfileContoller);
router.put("/user/change-password", authMiddleware, changePasswordController);
router.post("/user/interest-responses", authMiddleware, addUserInterestResponses);

router.get("/user/profile-pic", authMiddleware, getProfilePicUrl);
router.post("/user/profile-pic", authMiddleware, uploadProfilePic);

router.delete("/user/delete-account", authMiddleware, deleteAccountController);
router.delete("/userdeletebyadmin",verifyAdmin,deleteAccountController);

// Role management (auth required — add role-based middleware if needed)
//router.post("/user/role", authMiddleware, addRole);
//router.get("/user/roles", authMiddleware, getAllRoles);
router.get("/users", async(req, res) => {
  res.send("User route is working");
});

//role and access control

router.post("/user/role", verifyAdmin, createRoleController);
router.get("/user/roles", verifyAdmin, getAllRolesController);

//IsPINCODESERVICIABLE UPDATION
// PUT /api/users/serviceability
router.put("/serviceability",verifyAdmin, updatePincodeServiceabilityController);




// ✅ Phone verification route
router.get("/is-phone-verified/:phoneNumber", checkPhoneVerified);

// ✅ Email verification route
router.get("/is-email-verified/:email", checkEmailVerified);







//<<<<<<< HEAD
router.get("/agents",verifyAdmin, getAllAgentsAdmin);
//=======
//router.get("/agents",verifyAdmin, getAllAgentsAdmin);
router.get("/admin/agents/:agentUserId/profile",verifyAdmin, getAgentProfileForAdmin);
//router.put("/admin/agents/:agentId/:verification_status",verifyAdmin, putagentstatus);
router.put("/admin/agents/:userId/verification-status/:verification_status", verifyAdmin, putagentstatus);
//>>>>>>> main

router.delete("/admin/users/:userId", deleteUserController);

export default router;
