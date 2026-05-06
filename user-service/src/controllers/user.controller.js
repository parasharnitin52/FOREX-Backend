import { Op, where } from "sequelize";  // Add at top if not already imported


import { fetchAllUsers } from '../services/user.service.js';
import { Parser } from 'json2csv';
import { ApiError } from "../utils/apierror.js";
import { ApiResponse } from "../utils/apiresponse.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import axios from "axios";
import { AdminAgent  } from "../db/index.js";
import { UniqueConstraintError } from "sequelize";
import { sendOTP, verifyOTP, isPhoneVerified } from "../services/otpservice.js";
import { sendEmailOTP, verifyEmailOTP, isEmailVerified,sendWelcomeEmaill } from "../services/emailotpservice.js";
import { getAllUsersService } from "../services/admin.service.js";

import { AuditLog } from "../db/index.js";

import { getRedisClient } from "../redis/redisclient.js";



import {
  registerUser,
  loginUser,
  logoutUser,
  refreshAccessToken,
  //sendOtp,
  //sendVerificationCodeOnEmail,
  //verifyVerificationCodeOfEmail,
  updateNewPassword,
  fetchUserDetails,
  updateProfileDetails,
  updateUserPassword,
  // setProfileImage,

  deleteUser,
  fetchAllRoles,
  createWallet,
  addReferralAmount,
  checkCurrentPasswordValidity,
  verifyEmailWithOtp,
  fetchUserDetailsWithEmail,
  registerUserSocialLogin,
  createRole,
  getAllRoles,
  updatePincodeServiceabilityByUserId
} from "../services/user.service.js";
import { sequelize } from "../db/index.js";
import { saveUserInterestResponse } from "../services/admin.service.js";
import { ensureObjectExists, generatePresignedUrl } from "../services/s3.service.js";
import { sendEmailVerificationMail, sendWelcomeEmail } from "../utils/emailtemplates.js";

import { Role, UserRole } from "../db/index.js"; // Adjust path if needed


import { User } from '../db/index.js';




import { logAudit } from "../utils/auditlogger.js"; // make sure this is at the top

import emailValidator from "email-validator";


export async function registerUserController(req, res) {
  try {
    // console.log("📩 Received request in UserService /register:", req.body);

    const { fullName, email, phoneNumber, password, role, isAgent } = req.body;

    // 1️⃣ Required fields check
    if (![fullName, email, phoneNumber, password].every(Boolean)) {
      return res
        .status(400)
        .json(new ApiResponse(400, {}, "All fields are required"));
    }

    // 2️⃣ Only allow User or Admin (not Agent)
    const validRoles = ["User", "Admin", "Agent"];
    const finalRole = role || (isAgent ? "Agent" : "User"); // Default to User
    if (!validRoles.includes(finalRole)) {
      return res
        .status(400)
        .json(new ApiResponse(400, {}, "Invalid role. Only User or Admin or Agent can be registered here."));
    }

    // 3️⃣ Only one Admin allowed
    if (finalRole === "Admin") {
      const existingAdmin = await User.findOne({ where: { role: "Admin" } });
      if (existingAdmin) {
        return res
          .status(403)
          .json(new ApiResponse(403, {}, "An Admin already exists. You cannot register another Admin."));
      }
    }

    // 4️⃣ Phone verification
    if (!(await isPhoneVerified(phoneNumber))) {
      return res
        .status(400)
        .json(new ApiResponse(400, {}, "Phone number not verified. Please verify OTP first."));
    }

    // 5️⃣ Email verification
    if (!(await isEmailVerified(email, "verifyEmail"))) {
      return res
        .status(400)
        .json(new ApiResponse(400, {}, "Email not verified. Please verify your email first."));
    }

    // 6️⃣ Register User/Admin
    const user = await registerUser({ fullName, email, phoneNumber, password, role: finalRole });

        try {
      await sendWelcomeEmaill(user.fullName, user.email);
      console.log(`✅ Welcome email sent to ${user.email}`);
    } catch (emailError) {
      console.error('❌ Failed to send welcome email:', emailError);
      // Don't fail registration if email fails
    }

    // 7️⃣ Log audit
    await logAudit({
      userId: user.id,
      userName: user.fullName,
      userType: user.role,
      activity: "User registered"
    });

    // 8️⃣ Success response
    return res
      .status(201)
      .json(new ApiResponse(201, { user }, "User registered successfully"));

  } catch (err) {
    return res
      .status(500)
      .json(new ApiResponse(500, {}, err.message));
  }
}
/*
export const createRoleController = async (req, res) => {
  try {
    const { roleName, description } = req.body;

    // ✅ Input validation
    if (!roleName || typeof roleName !== "string" || roleName.trim().length < 3) {
      return res
        .status(400)
        .json(new ApiResponse(400, null, "Invalid or missing roleName", false));
    }

    // ✅ Only allow "Admin" or "Agent"
    const allowedRoles = ["Admin", "Agent"];
    if (!allowedRoles.includes(roleName.trim())) {
      return res
        .status(400)
        .json(
          new ApiResponse(
            400,
            null,
            "Invalid role name. Only 'Admin' and 'Agent' roles are allowed.",
            false
          )
        );
    }

    if (description && description.length > 255) {
      return res
        .status(400)
        .json(
          new ApiResponse(400, null, "Description too long (max 255 chars)", false)
        );
    }

    // ✅ Call service
    const role = await createRole(roleName.trim(), description?.trim());

    return res
      .status(201)
      .json(new ApiResponse(201, role, "Role created successfully", true));
  } catch (error) {
    console.error("Create Role Error:", error);

    const statusCode = error.statusCode || 500;
    const message =
      error.message || "An error occurred while creating the role";

    return res.status(statusCode).json(new ApiResponse(statusCode, null, message, false));
  }
};*/
export const createRoleController = async (req, res) => {
  try {
    const { roleName, description } = req.body;

    // ✅ Input validation
    if (!roleName || typeof roleName !== "string" || roleName.trim().length < 3) {
      return res
        .status(400)
        .json(new ApiResponse(400, null, "Invalid or missing roleName", false));
    }

    // ✅ Only allow "Admin" or "Agent"
    const allowedRoles = ["Admin", "Agent"];
    if (!allowedRoles.includes(roleName.trim())) {
      return res
        .status(400)
        .json(
          new ApiResponse(
            400,
            null,
            "Invalid role name. Only 'Admin' and 'Agent' roles are allowed.",
            false
          )
        );
    }

    if (description && description.length > 255) {
      return res
        .status(400)
        .json(
          new ApiResponse(400, null, "Description too long (max 255 chars)", false)
        );
    }

    // ✅ Create Role and Default Permissions
    const role = await createRole(roleName.trim(), description?.trim());

    return res
      .status(201)
      .json(new ApiResponse(201, role, "Role created successfully", true));
  } catch (error) {
    console.error("Create Role Error:", error);

    const statusCode = error.statusCode || 500;
    const message =
      error.message || "An error occurred while creating the role";

    return res
      .status(statusCode)
      .json(new ApiResponse(statusCode, null, message, false));
  }
};

//Get role controller 
export const getAllRolesController = async (req, res) => {
  try {
    const roles = await getAllRoles();

    return res
      .status(200)
      .json(new ApiResponse(200, roles, "Roles fetched successfully", true));
  } catch (error) {
    console.error("Get All Roles Controller Error:", error);
    const statusCode = error.statusCode || 500;
    return res
      .status(statusCode)
      .json(
        new ApiResponse(
          statusCode,
          null,
          error.message || "Failed to fetch roles",
          false
        )
      );
  }
};
//send otp controller
export async function sendOtpController(req, res) {
  try {
    const { phoneNumber } = req.body;

    if (!phoneNumber) {
      return res.status(400).json({ statusCode: 400, success: false, message: "Phone number is required" });
    }

    // Check if the number is already registered
    const existingUser = await User.findOne({ where: { phoneNumber } });
    if (existingUser) {
      return res.status(400).json({ statusCode: 400, success: false, message: "Phone number already registered" });
    }

    // Generate & send OTP
    const otpResult = await sendOTP(phoneNumber);

    if (!otpResult.success) {
      // Twilio unverified number error
      return res.status(400).json({ statusCode: 400, success: false, message: otpResult.message });
    }

    return res.status(200).json({ statusCode: 200, success: true, message: "OTP sent successfully" });

  } catch (err) {
    console.error("🔥 [User-Service] sendOtpController Error:", err.message);
    return res.status(500).json({ statusCode: 500, success: false, message: "Internal Server Error" });
  }
}


function generateAccessToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role || "USER",
      service: "USER_SERVICE"
    },
    process.env.ACCESS_TOKEN_SECRET,
    { expiresIn: "30d" }
  );
}
export async function loginUserController(req, res, next) {
  try {
    const { email, password, remember_for_30_days } = req.body;

    if (!email || !password) {
      throw new ApiError(400, "Email and password are required");
    }

    const result = await loginUser({ email, password, remember_for_30_days });

    if (result.accountSuspended) {
      return res.status(403).json({ success: false, message: "Your account has been suspended" });
    }

    if (result.requireEmailVerification) {
      return res.status(403).json({ success: false, message: "Please verify your email before login" });
    }

    const { user, accessToken, refreshToken } = result;

    if (!user) throw new ApiError(404, "User not found");
    if (!user.role) throw new ApiError(400, "User has no role assigned. Contact admin.");

    await logAudit({
      userId: user.id,
      userName: user.fullName,
      userType: user.role,
      activity: "User logged in with password",
    });

    return res.json({
      success: true,
      message: "Login successful",
      data: { user, accessToken, refreshToken },
    });

  } catch (err) {
    next(err);
  }
}










/*
export async function loginUserController(req, res, next) {
  try {
    const { email, password, otp, remember_for_30_days } = req.body;

    if (!email) {
      throw new ApiError(400, "Email is required");
    }

    let result;

    if (password) {
      result = await loginUser({ email, password, remember_for_30_days });
    } else if (otp) {
      const otpVerified = await verifyEmailOTP(email, otp);
      if (!otpVerified) {
        throw new ApiError(400, "Invalid or expired OTP");
      }
      result = await loginUser({ email, loginWithOtp: true, remember_for_30_days });
    } else {
      throw new ApiError(400, "Either password or OTP is required for login");
    }

    if (result.accountSuspended) {
      return res.status(403).json({
        statusCode: 403,
        success: false,
        message: "Your account has been suspended",
        data: {},
      });
    }

    if (result.requireEmailVerification) {
      return res.status(403).json({
        statusCode: 403,
        success: false,
        message: "Please verify your email before login",
        data: {},
      });
    }

    const { user, accessToken, refreshToken } = result;

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    if (!user.role) {
      throw new ApiError(400, "User has no role assigned. Contact admin.");
    }

    // ✅ Use the helper instead of AuditLog.create directly
    await logAudit({
      userId: user.id,
      userName: user.fullName,
      userType: user.role,
      activity: "User logged in"
    });

    // Respond with tokens and user info
    return res.json({
      success: true,
      message: "Login successful",
      data: { user, accessToken, refreshToken },
    });

  } catch (error) {
    next(error);
  }
}*/




export async function sendLoginEmailOtpController(req, res) {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: "Email is required" });
    }

    // ✅ Check if the email exists for login
    const existingUser = await User.findOne({ where: { email } });
    if (!existingUser) {
      return res.status(404).json({ success: false, message: "Email not registered" });
    }

    // Send OTP for login
    await sendEmailOTP(email, "login"); // 'login' type so you can differentiate from registration OTP

    return res.status(200).json({ success: true, message: "OTP sent to email successfully" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

//for login with OTP 

export async function loginWithOtpController(req, res, next) {
  try {
    const { email, otp, remember_for_30_days } = req.body;

    if (!email || !otp) {
      throw new ApiError(400, "Email and OTP are required");
    }

    const otpVerified = await verifyEmailOTP(email, "login", otp);
    if (!otpVerified) {
      throw new ApiError(400, "Invalid or expired OTP");
    }

    const result = await loginUser({ email, loginWithOtp: true, remember_for_30_days });

    if (result.accountSuspended) {
      return res.status(403).json({ success: false, message: "Your account has been suspended" });
    }

    if (result.requireEmailVerification) {
      return res.status(403).json({ success: false, message: "Please REGISTER your email before login" });
    }

    const { user, accessToken, refreshToken } = result;

    if (!user) throw new ApiError(404, "User not found");
    if (!user.role) throw new ApiError(400, "User has no role assigned. Contact admin.");

    await logAudit({
      userId: user.id,
      userName: user.fullName,
      userType: user.role,
      activity: "User logged in with OTP",
    });

    return res.json({
      success: true,
      message: "Login successful",
      data: { user, accessToken, refreshToken },
    });

  } catch (err) {
    next(err);
  }
}




export async function refreshTokenController(req, res, next) {
  try {
    const incoming = req.cookies.refreshToken || req.body.refreshToken;
    if (!incoming) throw new ApiError(401, "No refresh token");
    const { accessToken, refreshToken } = await refreshAccessToken(incoming);
    res
      .cookie("accessToken", accessToken, { httpOnly: true, secure: true })
      .cookie("refreshToken", refreshToken, { httpOnly: true, secure: true })
      .json(new ApiResponse(200, { accessToken, refreshToken }, "Token refreshed"));
  } catch (err) {
    next(err);
  }
}
/*
export async function logoutUserController(req, res, next) {
  try {
    await logoutUser(req.userId);
        const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      path: '/',
    };

    res
      .clearCookie("accessToken", cookieOptions)
      .clearCookie("refreshToken", cookieOptions)
      .json(new ApiResponse(200, null, "Logged out"));
  } catch (err) {
    next(err);
  }
}*/

export async function logoutUserController(req, res, next) {
  try {
    // 🔴 Extract token from Authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res
        .status(400)
        .json(new ApiResponse(400, null, "No access token provided"));
    }

    const accessToken = authHeader.split(" ")[1];

    await logoutUser(req.userId, accessToken);

    await logAudit({
      userId: req.userId,
      userName: req.user?.fullName || "Unknown User",
      userType: req.user?.role || "Unknown Role",
      activity: "User logged out",
    });



    return res
      .status(200)
      .json(new ApiResponse(200, null, "Logged out successfully"));
  } catch (err) {
    next(err);
  }
}

// user.controller.js
export async function checkEmailController(req, res, next) {
  try {
    const { email } = req.body;
    if (!email) throw new ApiError(400, "Email is required");

    const user = await User.findOne({ where: { email } });
    if (!user) throw new ApiError(404, "User not found");

    return res.status(200).json(new ApiResponse(200, { exists: true }, "User exists"));
  } catch (err) {
    next(err);
  }
}

//PASSWORD CONTROLLERS---------------------------------------------------------------------------


export async function sendForgotPasswordOtpController(req, res) {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json(new ApiResponse(400, {}, "Email is required"));
    }

    // Check if user exists in DB
    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(404).json(new ApiResponse(404, {}, "Email is not registered"));
    }

    // Send OTP specifically for forgot password
    await sendEmailOTP(email, "forgotPassword");

    return res.status(200).json(new ApiResponse(200, {}, "OTP sent for password reset"));
  } catch (err) {
    return res.status(500).json(new ApiResponse(500, {}, err.message || "Internal Server Error"));
  }
}



export async function verifyForgotPasswordOtpController(req, res) {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json(new ApiResponse(400, {}, "Email and OTP are required"));
    }

    // Verify OTP specifically for forgot password // hello guys
    const isValid = await verifyEmailOTP(email, "forgotPassword", otp);

    if (!isValid) {
      return res.status(400).json(new ApiResponse(400, {}, "Invalid or expired OTP"));
    }

    return res.status(200).json(new ApiResponse(200, {}, "OTP verified. You may now reset your password."));
  } catch (err) {
    return res.status(500).json(new ApiResponse(500, {}, err.message || "Internal Server Error"));
  }
}
//reset password controller
export async function resetPasswordController(req, res, next) {
  try {
    const { email, newPassword } = req.body;

    if (!email || !newPassword) {
      return res.status(400).json(
        new ApiResponse(
          200,
          {
            statusCode: 400,
            data: {},
            message: "Email  and new password,  are required",
            success: false,
          },
          "Reset password failed"
        )
      );
    }


    // ✅ Check if OTP for forgot_password purpose is verified
    const verified = await isEmailVerified(email, "forgotPassword");
    if (!verified) {
      return res.status(400).json(
        new ApiResponse(
          200,
          {
            statusCode: 400,
            data: {},
            message: "Email not verified for password reset. Please verify OTP first.",
            success: false,
          },
          "Reset password failed"
        )
      );
    }

    // ✅ Update the user's password
    await updateNewPassword(email, newPassword);

    // ✅ (Optional) Clear the email_verified key for forgot_password
    const redis = await getRedisClient();
    await redis.del(`email_verified:forgotPassword:${email}`);


    await logAudit({
      userId: null, // You can fetch userId if needed (see below)
      userName: email,
      userType: "User",
      activity: "User reset his password ",
    });


    return res.status(200).json(
      new ApiResponse(
        200,
        {
          statusCode: 200,
          data: {},
          message: "Password reset successfully",
          success: true,
        },
        "Reset password success"
      )
    );
  } catch (err) {
    return res.status(500).json(
      new ApiResponse(
        200,
        {
          statusCode: 500,
          data: {},
          message: err.message || "Internal Server Error",
          success: false,
        },
        "Reset password failed"
      )
    );
  }
}

//----------------UPDATE USER PROFILE----------------------------

export async function getUserByIdController(req, res, next) {
  try {
    const userId = req.userId;   // take ID from token

    const user = await User.findOne({
      where: { id: userId },
      attributes: ["id", "fullName", "email", "phoneNumber"]
    });

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found", data: {} });
    }


    await logAudit({
      userId: req.userId,
      userName: req.user?.fullName,
      userType: req.user?.role,
      activity: `Fetched user profile for userId ${req.params.userId}`,
      beforeChanges: null,
      afterChanges: null
    });
    return res.status(200).json({ success: true, user });
  } catch (error) {
    next(error);
  }
}


//----------------------------------------------------------------------------------------

//SENDING EMAIL OTP FOR UPDATING THE EMAIL 

export async function updateSendEmailController(req, res, next) {
  try {
    const { email, fullName } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: "Email is required" });
    }


    // Check if email already exists in subscribers table
    const already = await User.findOne({ where: { email } });
    if (already) {
      return res.status(409).json({
        success: false,
        message: "This email is already registered"
      });
    }



    // Send OTP using the 'verifyEmail' template
    await sendEmailOTP(email, "updateEmail", fullName);

    return res.status(200).json({
      success: true,
      message: "OTP sent to email for verification",
    });
  } catch (err) {
    next(err);
  }
}

//verify EMail OTP controller
export async function updateVerifyEmailController(req, res, next) {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ success: false, message: "Email and OTP are required" });
    }

    const isValid = await verifyEmailOTP(email, "updateEmail", otp);

    if (!isValid) {
      return res.status(400).json({ success: false, message: "Invalid or expired OTP" });
    }

    return res.status(200).json({
      success: true,
      message: "Email verified successfully",
    });
  } catch (err) {
    next(err);
  }
}

//PHONE OTP CONTROLLER 
export async function updatePhonesendOtpController(req, res, next) {
  try {
    const { phoneNumber } = req.body;
    if (!phoneNumber) {
      return res.status(400).json({ success: false, message: "Phone number is required" });
    }

     const existingUser = await User.findOne({ where: { phoneNumber } });
    if (existingUser) {
      return res.status(400).json({ statusCode: 400, success: false, message: "Phone number already registered" });
    }

    await sendOTP(phoneNumber); // sendOTP from your service
    return res.status(200).json({ success: true, message: "OTP sent to phone" });
  } catch (err) {
    next(err);
  }
}

// Verify OTP for phone
export async function updatePhoneverifyOtpController(req, res, next) {
  try {
    const { phoneNumber, otp } = req.body;
    if (!phoneNumber || !otp) {
      return res.status(400).json({ success: false, message: "Phone number and OTP are required" });
    }

    const isValid = await verifyOTP(phoneNumber, otp);
    if (!isValid) {
      return res.status(400).json({ success: false, message: "Invalid or expired OTP" });
    }

    return res.status(200).json({ success: true, message: "Phone verified successfully" });
  } catch (err) {
    next(err);
  }
}

export async function updateUserController(req, res, next) {
  try {
    const userId = req.userId;
    const { fullName, email, phoneNumber } = req.body;

    if (!email || !phoneNumber) {
      return res.status(400).json({
        success: false,
        message: "Email and phone number are required",
        data: {},
      });
    }

    // ✅ Find current user first
    const user = await User.findOne({ where: { id: userId } });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
        data: {},
      });
    }

    const emailChanged = user.email !== email;
    const phoneChanged = user.phoneNumber !== phoneNumber;

    // ✅ If user changed email or phone, they must be verified
    if (emailChanged || phoneChanged) {
      if (emailChanged) {
        const emailVerified = await isEmailVerified(email, "updateEmail");
        if (!emailVerified) {
          return res.status(400).json({
            success: false,
            message: "Email is not verified. Please verify your new email first.",
            data: {},
          });
        }

        const emailExists = await User.findOne({
          where: { email, id: { [Op.ne]: userId } },
        });
        if (emailExists) {
          return res.status(400).json({
            success: false,
            message: "This email is already registered with another account.",
            data: {},
          });
        }
      }

      if (phoneChanged) {
        const phoneVerified = await isPhoneVerified(phoneNumber);
        if (!phoneVerified) {
          return res.status(400).json({
            success: false,
            message: "Phone number is not verified. Please verify your new phone first.",
            data: {},
          });
        }

        const phoneExists = await User.findOne({
          where: { phoneNumber, id: { [Op.ne]: userId } },
        });
        if (phoneExists) {
          return res.status(400).json({
            success: false,
            message: "This phone number is already registered with another account.",
            data: {},
          });
        }
      }
    }

    // ✅ Update user info (name/email/phone)
    await user.update({ fullName, email, phoneNumber });

    await logAudit({
      userId: user.id,
      userName: user.fullName,
      userType: user.role || "User",
      activity: "User updated profile information",
    });

    return res.status(200).json({
      success: true,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phoneNumber: user.phoneNumber,
      },
      message: "User info updated successfully",
    });
  } catch (error) {
    next(error);
  }
}





/*
export async function updateUserController(req, res, next) {
  try {
    const userId = req.userId; // ✅ take ID from token
    const { fullName, email, phoneNumber } = req.body;


    const user = await User.findOne({ where: { id: userId } });
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found", data: {} });
    }

    // Save state before update
    const beforeChanges = user.get({ plain: true });


    // Update user
    await user.update(req.body);

    // Save state after update
    const afterChanges = user.get({ plain: true });

    // Log audit
    await logAudit({
      userId: req.userId,
      userName: req.user?.fullName,
      userType: req.user?.role,
      activity: `Updated profile of userId ${userId}`,
      beforeChanges,
      afterChanges
    });

   
    return res.status(200).json({
      success: true,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phoneNumber: user.phoneNumber,
      },
      message: "User info updated successfully",

    });
  } catch (error) {
    next(error);
  }
}

*/

//--------------------------------------------------//

export async function getProfileDetailsController(req, res, next) {
  try {
    // const userId = req.userId;
    const { userId } = req.params;
    if (!userId) {
      throw new ApiError(400, 'Authentication failed!')
    }
    const userDetails = await fetchUserDetails(userId);
    return res.status(200).json(new ApiResponse(200, userDetails, 'Profile details fetched successfully!'))
  } catch (error) {
    next(error);
  }
}

export async function editProfileContoller(req, res, next) {
  try {
    const { fullName, gender, dateOfBirth, address, nationality, emirate, country, phoneNumber } = req.body;
    const userId = req.userId;
    const updatedUserDetails = await updateProfileDetails({ fullName, userId, gender, dateOfBirth, address, nationality, emirate, country, phoneNumber });
    return res.status(200).json(new ApiResponse(200, updatedUserDetails, 'Profile details updated successfully!'));
  } catch (error) {
    next(error);
  }
}

export async function changePasswordController(req, res, next) {
  try {
    const { currentPassword, newPassword, confirmNewPassword } = req.body;
    const userId = req.userId;
    if (!currentPassword || !newPassword || !confirmNewPassword) {
      throw new ApiError(400, 'All fields are mandatory!');
    }
    const validCurrentPassword = await checkCurrentPasswordValidity(userId, currentPassword);
    if (!validCurrentPassword) {
      throw new ApiError(401, 'Incorrect current password');
    }
    if (newPassword !== confirmNewPassword) {
      throw new ApiError(401, 'Password and confirm password do not match');
    }
    await updateUserPassword(newPassword, userId);

    const user = await User.findByPk(userId);

    //  Log audit after successful password change
    await logAudit({
      userId: user?.id || userId,
      userName: user?.fullName || "Unknown User",
      userType: user?.role || "User",
      activity: "User changed password successfully",
    });
    return res.status(200).json(new ApiResponse(200, {}, 'Password updated successfully!'))

  } catch (error) {
    //console.log('Error changing password', error);
    next(error);
  }
}

export async function addUserInterestResponses(req, res, next) {
  try {
    const userId = req.userId; // Extract from JWT middleware
    const responses = req.body;
    if (!Array.isArray(responses) || responses.length === 0) {
      throw new ApiError(400, "Invalid or empty response array.");
    }

    await saveUserInterestResponse(userId, responses);
    return res.status(200).json(new ApiResponse(200, {}, 'Responses recorded successfully!'));


  } catch (error) {
    //console.error("Error saving user interest responses:", error);
    next(error)
  }
}

export async function getProfilePicUrl(req, res, next) {
  try {
    const userId = req.userId;
    if (!userId) {
      throw new ApiError(400, "Authentication failed");
    }


    const profilePicUrl = await generatePresignedUrl(userId);
    return res.status(200).json(new ApiResponse(200, { profilePicUrl }, "Profile picture URL fetched successfully"));
  } catch (error) {
    next(error);
  }
}

export async function uploadProfilePic(req, res, next) {
  try {
    const userId = req.userId;
    if (!userId) {
      throw new ApiError(400, "Authentication failed");
    }

    const { s3Key } = req.body;
    if (!s3Key) throw new ApiError(400, "s3Key is required");

    if (!(await ensureObjectExists(s3Key))) {
      throw new ApiError(400, "File not found in S3; upload first");
    }

    const url = await setProfileImage(userId, s3Key);
    return res.json(new ApiResponse(200, { url }, "Profile image set"));

  } catch (error) {
    next(error);
  }
}


export async function deleteAccountController(req, res, next) {
  try {
    const { email } = req.body;
    if (!email) {
      throw new ApiError(400, 'Email is required');
    }
    await deleteUser(email);
    return res.status(200).json(new ApiResponse(200, {}, "User Deleted Successfully"));
  } catch (error) {
    next(error);
  }
}



export async function socialLogin(req, res, next) {
  try {
    const { email, provider, fullName, referralCode } = req.body;
    if (!email || !provider || !fullName) {
      throw new ApiError(400, 'All Field are required!');
    }
    const { user, accessToken, refreshToken } = await registerUserSocialLogin(email, provider, fullName, referralCode);

    return res
      .cookie("accessToken", accessToken, { httpOnly: true, secure: true })
      .cookie("refreshToken", refreshToken, { httpOnly: true, secure: true })
      .json(new ApiResponse(200, { user, accessToken, refreshToken }, "Login successfull!"));
  } catch (error) {
    //console.log(`Error logging user`, error);
    next(error);
  }
}

export async function verifyEmail(req, res, next) {
  const { email, otp } = req.body;
  if (!email || !otp) {
    throw new ApiError(400, "All fields are required");
  }
  try {
    const result = await verifyEmailWithOtp(email, otp);
    if (result.accountSuspended) {
      return res
        .status(403)
        .json({ statusCode: 403, success: false, message: "Your account has been suspended", data: {} });
    }
    const { user, accessToken, refreshToken } = result;
    return res
      .cookie("accessToken", accessToken, { httpOnly: true, secure: true })
      .cookie("refreshToken", refreshToken, { httpOnly: true, secure: true })
      .json(new ApiResponse(200, { user, accessToken, refreshToken }, "Login successful!"));
  } catch (error) {
    //console.log(`Error verifying email`, error);
    next(error);
  }
}

export async function resendEmailVerification(req, res, next) {
  const { email } = req.body;

  if (!email) {
    throw new ApiError(400, "Email is required");
  }
  try {
    const user = await fetchUserDetailsWithEmail(email);
    if (!user) {
      throw new ApiError(401, 'Email Exists');
    }

    // Optional: check if user already verified
    if (user.statusFlag[0] === '1') {
      return res.status(200).json(
        new ApiResponse(200, {}, "Email already verified")
      );
    }
    let fullName = user.fullName;
    await sendEmailVerificationMail(email, fullName);
    return res.status(200).json(new ApiResponse(200, {}, `Otp sent successfully on ${email}`));

  } catch (error) {
    // console.log(`Error sending verification email`, email);
    next(error);
  }
}


export async function assignRoleController(req, res, next) {
  try {
    const { userId, roleName } = req.body;

    if (!userId || !roleName) {
      throw new ApiError(400, "userId and roleName are required");
    }

    // Find role by roleName
    const role = await Role.findOne({ where: { name: roleName.toUpperCase() } });
    if (!role) {
      throw new ApiError(400, "Role not found");
    }

    // Check if user already has a role assigned
    const existingUserRole = await UserRole.findOne({ where: { userId } });

    if (existingUserRole) {
      // Update roleId if user already has a role
      existingUserRole.roleId = role.id;
      await existingUserRole.save();
    } else {
      // Assign new role
      await UserRole.create({ userId, roleId: role.id });
    }

    return res.status(200).json(new ApiResponse(200, null, `Role '${roleName}' assigned to user '${userId}' successfully`));
  } catch (error) {
    next(error);
  }
}





export const exportUsersToCsvController = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;

    // Fetch all users (you can increase limit for exporting everything)
    const result = await getAllUsersService(startDate, endDate, 10000, 1);
    const users = result.users || [];

    if (!users.length) {
      return res.status(404).json({
        success: false,
        message: "No users found to export",
      });
    }

    // Prepare CSV header
    const headers = [
      "User ID",
      "Full Name",
      "Email",
      "Phone Number",
      "Booking Count",
      "Date Registered",
      "Last Activity",
    ];

    // Convert users to CSV rows
    const csvRows = users.map((u) => [
      u.id,
      `"${u.fullName}"`,
      `"${u.email}"`,
      `"${u.phoneNumber}"`,
      u.bookingCount,
      `"${new Date(u.dateRegistered).toLocaleString()}"`,
      `"${u.lastActivity || "N/A"}"`,
    ]);

    // Join rows and header
    const csvData = [headers.join(","), ...csvRows.map((r) => r.join(","))].join("\n");

    // Log audit
    await logAudit({
      userId: req.userId,
      userName: req.user?.fullName,
      userType: req.user?.role,
      activity: "Exported users CSV file",
      beforeChanges: null,
      afterChanges: null,
    });

    // Set headers to force download
    res.setHeader("Content-Disposition", "attachment; filename=users_list.csv");
    res.setHeader("Content-Type", "text/csv");

    return res.status(200).send(csvData);
  } catch (error) {
    console.error("🔥 CSV Export Error:", error);
    return next(new ApiError(500, "Failed to export users CSV", error.message));
  }
};






// export const getAllAgentsAdmin = async (req, res, next) => {
//   try {

//     const status = req.query.status || req.params.status;

//     // Fetch Users
//     const users = await User.findAll({
//       where: { role: "Agent" },
//       attributes: ["id", "fullName", "email", "phoneNumber", "createdAt"]
//     });

//     // Fetch Agents from Agent Service
//     const { data: agentResp } = await axios.get( `${process.env.AGENT_SERVICE_URL}/api/agent/auth/all`,
//         {
//     headers: {
//       Authorization: req.headers.authorization // 🔥 forward token from frontend
//     },
//   }
//     );

//     let agents = agentResp.data;

//     if (status) {
//       agents = agents.filter(agent => agent.verification_status === status);
//     }


//     // 3. Merge user + agent + booking summary
//     const results = await Promise.all(
//       users.map(async (user) => {
//         const agent = agents.find(a => a.userId === user.id);
//         if (!agent) return null;

//         const { data: bookingResp } = await axios.get(
//             `${process.env.BOOKING_SERVICE_URL}/api/bookings/summary/${agent.id}`

//    );


//         const merged = {
//           agentId: agent.id,
//           fullName: user.fullName,
//           email: user.email,
//           phoneNumber: user.phoneNumber,
//           agentType: agent.agentType,
//           approvedDate: agent.createdAt,
//           totalBookings: bookingResp.data.totalBookings,
//           totalCommission: bookingResp.data.totalCommission,
//         };

//         // ✅ Save/update into AdminAgent table
//         await AdminAgent.upsert(merged);

//         return merged;
//       })
//     );


//     return res.json({
//       statusCode: 200,
//       data: {
//         statusCode: 200,
//         data: results.filter(r => r !== null),
//         message: "Fetched all agent info for admin",
//         success: true
//       },
//       message: "Fetched all agent info for admin",
//       success: true
//     });

//   } catch (error) {
//     return res.json({
//       statusCode: 200,
//       data: {
//         statusCode: 500,
//         data: {},
//         message: error.message || "Failed to fetch agents",
//         success: false
//       },
//       message: error.message || "Failed to fetch agents",
//       success: false
//     });
//   }
// };


export const getAllAgentsAdmin = async (req, res, next) => {
  try {
    const status = req.query.status;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    // 1️⃣ Fetch all users with role Agent from User DB
    const users = await User.findAll({
      where: { role: "Agent" },
      attributes: ["id", "fullName", "email", "phoneNumber", "createdAt"]
    });

    // 2️⃣ Fetch all agents from Agent Service (no pagination)
    const { data: agentResp } = await axios.get(
      `${process.env.AGENT_SERVICE_URL}/api/agent/auth/all`,
      {
        headers: { Authorization: req.headers.authorization }
      }
    );

    let agents = agentResp.data || []; // fallback if undefined

    // 3️⃣ Apply status filter if provided
    if (status) {
      agents = agents.filter(agent => agent.verification_status === status);
    }

    // 4️⃣ Apply pagination in User Service
    const total = agents.length;
    const totalPages = Math.ceil(total / limit);
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedAgents = agents.slice(startIndex, endIndex);

    // 5️⃣ Merge user + agent + booking summary
    const results = await Promise.all(
      paginatedAgents.map(async (agent) => {
        const user = users.find(u => u.id === agent.userId);
        if (!user) return null;

        const { data: bookingResp } = await axios.get(
          `${process.env.BOOKING_SERVICE_URL}/api/bookings/summary/${agent.userId}`
        );

        const merged = {
          agentId: agent.userId,
          agentIdd: agent.id,
          fullName: user.fullName,
          email: user.email,
          phoneNumber: user.phoneNumber,
          agentType: agent.agentType,
          agtId: agent.agtid,
          approvedDate: agent.createdAt,
          totalBookings: bookingResp.data.totalBookings,
          totalCommission: bookingResp.data.totalCommission,
          verificationStatus: agent.verification_status
        };

        await AdminAgent.upsert(merged); // optional
        return merged;
      })
    );

    // 6️⃣ Return response with pagination info
    return res.json({
      statusCode: 200,
      data: {
        data: results.filter(r => r !== null),
        pagination: {
          total,
          page,
          limit,
          totalPages
        },
        message: "Fetched all agent info for admin",
        success: true
      },
      message: "Fetched all agent info for admin",
      success: true
    });

  } catch (error) {
    console.error("❌ Error fetching agents:", error.message || error);
    return res.json({
      statusCode: 200,
      data: {
        statusCode: 500,
        data: {},
        message: error.message || "Failed to fetch agents",
        success: false
      },
      message: error.message || "Failed to fetch agents",
      success: false
    });
  }
};





export const getAgentProfileForAdmin = async (req, res) => {
  try {
    const { agentUserId } = req.params; // Admin provides Agent's userId

    if (!agentUserId) {
      return res.status(400).json({
        statusCode: 200,
        data: {
          statusCode: 400,
          data: {},
          message: "agentUserId is required",
          success: false
        },
        message: "Get agent profile for admin",
        success: false
      });
    }

    // Correct Agent Service URL (with query param)
    const agentServiceUrl = `${process.env.AGENT_SERVICE_URL}/api/agent/profile?userId=${agentUserId}`;

    // Forward admin's JWT for validation
    const response = await axios.get(agentServiceUrl, {
      headers: {
        Authorization: req.headers.authorization
      }
    });
    // console.log("response:",response);
    return res.status(200).json({
      statusCode: 200,
      data: response.data.data,
      message: "Agent profile fetched successfully (via User Service)",
      success: true
    });

  } catch (error) {
    console.error("Error fetching agent profile:", error.response?.status, error.response?.data || error.message);

    return res.status(500).json({
      statusCode: 200,
      data: {
        statusCode: 500,
        data: {},
        message: "Failed to fetch agent profile",
        success: false
      },
      message: "Get agent profile for admin",
      success: false
    });
  }
};
//>>>>>>> changing verification_status



export const putagentstatus = async (req, res) => {
  try {
    const { userId } = req.params; // from URL
    const { verification_status } = req.body; // from body

    if (!userId || !verification_status) {
      return res.status(400).json({
        success: false,
        message: "agentId and verification_status are required",
        data: null,
      });
    }

    // Normalize status
    const normalizedStatus =
      verification_status.trim().charAt(0).toUpperCase() +
      verification_status.trim().slice(1).toLowerCase();

    if (!["Approved", "Rejected", "Pending"].includes(normalizedStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid verification_status value. Allowed: Approved, Rejected, Pending",
        data: null,
      });
    }

    // Call Agent Service
    const agentServiceUrl = `${process.env.AGENT_SERVICE_URL}/api/agent/profile/${userId}/verification-status`; // existing PUT route

    const response = await axios.patch(
      agentServiceUrl,
      { verification_status: normalizedStatus },
      {
        headers: { Authorization: req.headers.authorization },
      }
    );

    return res.status(200).json({
      success: true,
      message: `Agent verification_status updated to ${normalizedStatus}`,
      data: response.data.data,
    });

  } catch (error) {
    console.error("Error updating agent verification_status:", error.response?.data || error.message);

    return res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data?.message || "Failed to update agent verification_status",
      data: null,
    });
  }
};

export async function verifyOtpController(req, res) {
  try {
    const { phoneNumber, otp } = req.body;

    if (!phoneNumber || !otp) {
      return res.status(400).json(
        new ApiResponse(400, {}, "Phone number and OTP are required")
      );
    }

    // Verify OTP using Redis
    const isVerified = await verifyOTP(phoneNumber, otp);

    if (!isVerified) {
      return res.status(400).json(
        new ApiResponse(400, {}, "Invalid or expired OTP")
      );
    }

    return res.status(200).json(
      new ApiResponse(200, {}, "OTP verified successfully")
    );
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ✅ Controller: Send OTP to email
export async function sendEmailOtpController(req, res) {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: "Email is required" });
    }

    // ✅ 2. Email format validation
    if (!emailValidator.validate(email)) {
      return res.status(400).json({
        success: false,
        message: "Email is not valid. Please provide a valid email address.",
      });
    }

    // ✅ Check if email is already registered
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ success: false, message: "Email already registered" });
    }

    await sendEmailOTP(email, "verifyEmail");
    return res.status(200).json({ success: true, message: "OTP sent to email" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}


// export async function sendEmailOtpController(req, res) {
//   try {
//     const { email } = req.body;
//     console.log("📥 [User-Service] /send-email-otp called with email:", email);

//     if (!email) {
//       console.log("❌ [User-Service] Missing email");
//       return res.status(400).json({ success: false, message: "Email is required" });
//     }

//     const existingUser = await User.findOne({ where: { email } });
//     console.log("👤 [User-Service] Existing user found:", !!existingUser);

//     if (existingUser) {
//       console.log("⚠️ [User-Service] Email already registered:", email);
//       return res.status(400).json({ success: false, message: "Email already registered" });
//     }

//     console.log("📨 [User-Service] Calling sendEmailOTP service...");
//     await sendEmailOTP(email, "verifyEmail");
//     console.log("✅ [User-Service] sendEmailOTP completed successfully");

//     return res.status(200).json({ success: true, message: "OTP sent to email" });
//   } catch (err) {
//     console.error("🔥 [User-Service] sendEmailOtpController Error:", err.message);
//     console.error("🧱 Full Error Stack:", err.stack);
//     return res.status(500).json({ success: false, message: err.message });
//   }
// }

// export async function sendEmailOtpController(req, res) {
//   try {
//     const { email } = req.body;
//     if (!email) {
//       return res.status(400).json({ success: false, message: "Email is required" });
//     }

//     const existingUser = await User.findOne({ where: { email } });
//     if (existingUser) {
//       return res.status(400).json({ success: false, message: "Email already registered" });
//     }

//     // Attempt to send OTP
//     const otpResult = await sendEmailOTP(email, "verifyEmail");

//     if (!otpResult.success) {
//       return res.status(400).json({ success: false, message: otpResult.message });
//     }

//     return res.status(200).json({ success: true, message: "OTP sent to email", otp: otpResult.otp });

//   } catch (err) {
//     console.error("🔥 [User-Service] sendEmailOtpController Error:", err);
//     return res.status(500).json({ success: false, message: "Internal Server Error" });
//   }
// }





// ✅ Controller: Verify OTP
export async function verifyEmailOtpController(req, res) {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ success: false, message: "Email and OTP are required" });
    }

    const isValid = await verifyEmailOTP(email, "verifyEmail", otp);

    if (isValid) {
      return res.status(200).json({ success: true, message: "Email verified successfully" });
    } else {
      return res.status(400).json({ success: false, message: "Invalid or expired OTP" });
    }
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}



// ✅ Controller: Check if phone is verified
export const checkPhoneVerified = async (req, res) => {
  try {
    let { phoneNumber } = req.params;

    // Normalize phone number
    phoneNumber = phoneNumber.replace(/\D/g, '');
    if (phoneNumber.length === 12 && phoneNumber.startsWith('91')) {
      phoneNumber = phoneNumber.slice(2);
    }

    const verified = await isPhoneVerified(phoneNumber);
    return res.json({ success: verified });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ✅ Controller: Check if email is verified
export const checkEmailVerified = async (req, res) => {
  try {
    const { email } = req.params;
    const type = "verifyEmail"; // define the type here
    const verified = await isEmailVerified(email, type);
    return res.json({ success: verified });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const updatePincodeServiceabilityController = async (req, res) => {
  try {
    const { userId, status } = req.body;

    if (!userId || status === undefined) {
      return res.status(400).json({
        success: false,
        message: "userId and status are required",
      });
    }

    const result = await updatePincodeServiceabilityByUserId(userId, status);

    res.status(200).json({
      success: true,
      message: "Pincode serviceability updated successfully",
      data: result,
    });
  } catch (error) {
    console.error("Error updating pincode serviceability:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


export const deleteUserController = async (req, res, next) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return next(new ApiError(400, "User ID is required"));
    }

    const user = await User.findByPk(userId);
    if (!user) {
      return next(new ApiError(404, "User not found"));
    }

    await user.destroy();

    return res.status(200).json(
      new ApiResponse(
        200,
        { userId },
        "User deleted successfully",
        true
      )
    );
  } catch (error) {
    console.error("❌ Delete User Error:", error);
    next(new ApiError(500, "Failed to delete user"));
  }
};