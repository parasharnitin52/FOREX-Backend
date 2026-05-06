import axios from "axios";
import { ApiError } from "../utils/apierror.js";
import { ApiResponse } from "../utils/apiresponse.js";
import { Agent ,sequelize } from "../config/db.js";
import jwt from "jsonwebtoken";
import { UniqueConstraintError } from "sequelize";
import BookingProxyService from "../services/bookingproxy.service.js";
// At the top of your controller file
import { logAudit } from "../utils/logaudit.js";
import { getAllAgents } from "../services/bookingapi.js";
import {generateRandomAgentId} from "../utils/agent.js";
import {  AgentDocument, AgentBankAccount, AgentRate } from "../config/db.js";
import { getDeepvueToken } from "../utils/deepvueauth.js"

// Base URL for UserService
const USER_SERVICE_BASE_URL = process.env.USER_SERVICE_URL || "http://localhost:8080";



export async function forwardRequest(method, url, data) {
  try {
    const response = await axios({ method, url: `${USER_SERVICE_BASE_URL}/v1/auth${url}`, data });
   // console.log(`🌐 [ForwardRequest] Success: ${method} ${url}`, response.data);
    return response;
  } catch (err) {
    if (err.response) {
      // Axios got a response (400, 404, 500)
      console.warn(`⚠️ [ForwardRequest] Axios error response for ${method} ${url}:`, err.response.data);
      return { status: err.response.status, data: err.response.data };
    } else {
      // Network or unknown error
      console.error(`🔥 [ForwardRequest] Network error for ${method} ${url}:`, err.message);
      throw err;
    }
  }
}
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRegex = /^\+\d{2}\d{10}$/;



export async function sendAgentOTPController(req, res) {
  try {
    const { phoneNumber } = req.body;
    if (!phoneNumber) {
      return res.status(400).json({
        statusCode: 400,
        success: false,
        message: "Phone number is required"
      });
    }

    if (!phoneRegex.test(phoneNumber)) {
      return res.status(400).json({ statusCode: 400, success: false, message: "Invalid phoneNumber format" });
    }


    // Forward request to User-Service
    const response = await forwardRequest("post", "/send-otp", { phoneNumber });

    // If User-Service returned error (400, 404, 500, etc.)
    if (response.status >= 400) {
      return res.status(response.status).json({
        statusCode: response.status,
        success: false,
        message: response.data?.message || "Failed to send OTP"
      });
    }

    // Success response
    return res.status(200).json({
      statusCode: 200,
      success: true,
      message: response.data?.message || "OTP sent successfully"
    });

  } catch (err) {
    // Check if Twilio specific error
    if (err.message?.includes("unverified")) {
      console.warn("⚠️ Twilio unverified number error:", err.message);
      return res.status(400).json({
        statusCode: 400,
        success: false,
        message: `Failed to send OTP: ${err.message}`
      });
    }

    // Generic internal server error
    console.error("🔥 [Agent-Service] Unexpected error in sendAgentOTPController:", err);
    return res.status(500).json({
      statusCode: 500,
      success: false,
      message: "Internal Server Error"
    });
  }
}



// ---------- Verify OTP for Phone ----------


export async function verifyAgentOTPController(req, res) {
  try {
    const { phoneNumber, otp } = req.body;
    if (!phoneNumber || !otp) {
      return res.status(400).json({ success: false, message: "Phone number and OTP are required" });
    }

    if (!phoneRegex.test(phoneNumber)) {
      return res.status(400).json({ statusCode: 400, success: false, message: "Invalid phoneNumber format" });
    }

    const response = await forwardRequest("post", "/verify-otp", { phoneNumber, otp });

    if (response.status >= 400) {
      return res.status(response.status).json({
        success: false,
        message: response.data?.message || "OTP verification failed"
      });
    }

    return res.status(200).json({ success: true, message: response.data?.message || "Phone number verified successfully" });

  } catch (err) {
    console.error("🔥 [Agent-Service] Unexpected error in verifyAgentOTPController:", err);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
}


// ---------- Send OTP for Email ----------

export async function sendAgentEmailOTPController(req, res) {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({
        statusCode: 400,
        success: false,
        message: "Email is required"
      });
    }
    if (!emailRegex.test(email)) {
      return res.status(400).json({ statusCode: 400, success: false, message: "Invalid email format" });
    }

    const response = await forwardRequest("post", "/send-email-otp", { email });

    // If User-Service returned error (400, 404, 500, etc.)
    if (response.status >= 400) {
      return res.status(response.status).json({
        statusCode: response.status,
        success: false,
        message: response.data?.message || "Failed to send OTP"
      });
    }

    // Success response
    return res.status(200).json({
      statusCode: 200,
      success: true,
      message: response.data?.message || "OTP sent to email successfully"
    });

  } catch (err) {
    console.error("🔥 [Agent-Service] Unexpected error:", err);
    return res.status(500).json({
      statusCode: 500,
      success: false,
      message: "Internal Server Error"
    });
  }
}




export async function verifyAgentEmailOTPController(req, res) {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ success: false, message: "Email and OTP are required" });
    }

    if (!emailRegex.test(email)) {
      return res.status(400).json({ statusCode: 400, success: false, message: "Invalid email format" });
    }

    const response = await forwardRequest("post", "/verify-email-otp", { email, otp });

    if (response.status >= 400) {
      return res.status(response.status).json({
        success: false,
        message: response.data?.message || "Email OTP verification failed"
      });
    }

    return res.status(200).json({ success: true, message: response.data?.message || "Email verified successfully" });

  } catch (err) {
    console.error("🔥 [Agent-Service] Unexpected error in verifyAgentEmailOTPController:", err);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
}







export async function registerController(req, res) {
  try {
    const { fullName, email, phoneNumber, password, agentType } = req.body;

    if (![fullName, email, phoneNumber, password, agentType].every(Boolean)) {
      return res.status(400).json({ message: "All fields are required" });
    }
    if (!/^[A-Za-z\s]{2,50}$/.test(fullName)) {
      return res.status(400).json({ success: false, message: "Invalid full name" });
    }
    if (!emailRegex.test(email)) {
      return res.status(400).json({ statusCode: 400, success: false, message: "Invalid email format" });
    }
    if (!phoneRegex.test(phoneNumber)) {
      return res.status(400).json({ statusCode: 400, success: false, message: "Invalid phoneNumber format" });
    }


    // ✅ Step 1: Check both verifications
    const [phoneCheck, emailCheck] = await Promise.all([
      forwardRequest("get", `/is-phone-verified/${phoneNumber}`),
      forwardRequest("get", `/is-email-verified/${email}`)
    ]);

    if (!phoneCheck?.data?.success && !emailCheck?.data?.success) {
      return res.status(400).json({ message: "Please verify both phone number and email" });
    }
    if (!phoneCheck?.data?.success) {
      return res.status(400).json({ message: "Phone number not verified" });
    }
    if (!emailCheck?.data?.success) {
      return res.status(400).json({ message: "Email not verified" });
    }


    // ✅ Step 3: Register user in User Service
    const userResponse = await forwardRequest("post", "/register", {
      fullName,
      email,
      phoneNumber,
      password,
      isAgent: true,
    });

    // console.log("⬅️ Raw UserService Response:", userResponse?.data);

    if (!userResponse?.data) {
      return res.status(400).json({
        message: userResponse?.data?.message || "User registration failed in UserService",
      });
    }

    const userData = userResponse?.data?.data?.user;
    if (!userData) {
      return res
        .status(500)
        .json({ message: "User Service did  not return valid user data" });
    }
      

    const newAgentId = await generateRandomAgentId();
    // ✅ Step 4: Create Agent profile
    let agent = await Agent.findOne({ where: { userId: userData.id } });
    if (!agent) {
      agent = await Agent.create({
        userId: userData.id,
        agentType,
        agtid: newAgentId,
        office_address: null,
        pan: null,
        gstin: null,
        bank_name: null,
        account_no: null,
        ifsc: null,
        upi: null,
      });
    }

    await logAudit({
      userId: userData.id,
      userName: userData.fullName,
      userType: userData.role,
      activity: "Agent registered",
    });



    return res.status(201).json({
      statusCode: 201,
      message: "Agent registered successfully.Add further details.",
      data: {
        fullName: userData.fullName,
        email: userData.email,
        phoneNumber: userData.phoneNumber,
        agentType: agent.agentType,
        userId: userData.id,
        agentId: agent.id,
        createdAt: agent.createdAt,
        updatedAt: agent.updatedAt
      }
    });
  } catch (err) {
    console.error("❌ Error in Agent registration:", err);
    return res
      .status(err.statusCode || 500)
      .json({ message: err.message || "Internal Server Error" });
  }
}




export async function loginController(req, res, next) {
  try {
    const { email, password } = req.body;

    // 1️⃣ Basic validation
    if (!email || !password) {
      return res.status(400).json({
        statusCode: 400,
        data: { statusCode: 400, data: {}, message: "Email and password are required", success: false },
        message: "User login via UserService",
        success: false,
      });
    }

    if (!emailRegex.test(email)) {
      return res.status(400).json({
        statusCode: 400,
        data: { statusCode: 400, data: {}, message: "Invalid email format", success: false },
        message: "User login via UserService",
        success: false,
      });
    }

    let responseData;
    try {
      const response = await forwardRequest("post", "/login", req.body);
      responseData = response.data;
    } catch (err) {
      // Axios error
      if (err.response) {
        return res.status(200).json({
          statusCode: err.response.status,
          data: {
            statusCode: err.response.status,
            data: {},
            message: err.response.data?.message || "Invalid credentials",
            success: false
          },
          message: "User login via UserService",
          success: false
        });
      }

      // Other errors
      return res.status(200).json({
        statusCode: 500,
        data: {
          statusCode: 500,
          data: {},
          message: err.message || "Invalid response from UserService",
          success: false
        },
        message: "User login via UserService",
        success: false
      });
    }


    const accessToken = responseData?.data?.accessToken;
    const userData = responseData?.data?.user;

    if (!accessToken || !userData) {
      return res.status(200).json({
        statusCode: 401,
        data: { statusCode: 401, data: {}, message: "Invalid credentials", success: false },
        message: "User login via UserService",
        success: false,
      });
    }
    let agent = null;
    // 3️⃣ Handle Agent profile creation if role is Agent
    if (userData?.role?.toUpperCase() === "AGENT") {
      const userId = userData.id;
      agent = await Agent.findOne({ where: { userId } });
      if (!agent) {
        agent = await Agent.create({
          userId,
          office_address: null,
          pan: null,
          gstin: null,
          bank_name: null,
          account_no: null,
          ifsc: null,
          upi: null,
        });
      }
    }
    await logAudit({
      userId: userData.id,
      userName: userData.fullName,
      userType: userData.role,
      activity: "Agent login successful",
    });


    // 4️⃣ Return response with only accessToken and user info
    return res.status(200).json({
      statusCode: 200,
      data: {
        statusCode: 200,
        data: {
          id: userData.id,
          name: userData.fullName || userData.name,
          email: userData.email,
          phoneNumber: userData.phoneNumber,
          role: userData.role,
          createdAt: userData.createdAt,
          updatedAt: userData.updatedAt,
          accessToken,
        },
        message: "Login successful",
        success: true,
      },
      message: "User login via UserService",
      success: true,
    });

  } catch (err) {
    // Catch unexpected server errors
    const message = err.message || "Internal Server Error";
    return res.status(500).json({
      statusCode: 500,
      data: { statusCode: 500, data: {}, message, success: false },
      message: "User login via UserService",
      success: false,
    });
  }
}


export const getAllAgentsForAdminn = async (req, res, next) => {
  try {
    const agents = await getAllAgents();
    // Optional: Map/filter response to adjust visible fields here
    res.status(200).json({
      date: '2025-11-05', // Current date per your request
      data: agents,
      message: 'Fetched all agents',
      success: true
    });
  } catch (error) {
    next(error);
  }
};





// export async function loginController(req, res, next) {
//   try {
//     const { email, password } = req.body;
//     if (![email, password].every(Boolean)) {
//       return res.status(400).json({ message: "All fields are required" });
//     }

//     if (!emailRegex.test(email)) {
//       return res.status(400).json({ statusCode: 400, success: false, message: "Invalid email format" });
//     }
//     // Step 1: Forward login request to UserService
//     const response = await forwardRequest("post", "/login", req.body);
//     const responseData = response.data;
//     const accessToken = responseData?.data?.accessToken;

//     if (!accessToken) {
//       return res.status(500).json({
//         statusCode: 200,
//         data: {
//           statusCode: 500,
//           data: {},
//           message: "Invalid response from UserService",
//           success: false
//         },
//         message: "User login via UserService",
//         success: false
//       });
//     }

//     // Step 2: (Optional) Handle Agent profile creation
//     const userData = responseData?.data?.user;
//     if (userData?.role === "Agent") {
//       const userId = userData.id;
//       let agent = await Agent.findOne({ where: { userId } });
//       if (!agent) {
//         agent = await Agent.create({
//           userId,
//           office_address: null,
//           pan: null,
//           gst: null,
//           bank_name: null,
//           account_no: null,
//           ifsc: null,
//           upi: null,
//         });
//         //console.log(`✅ Agent profile created for userId: ${userId}`);
//       }
//     }

//     // await logAudit({
//     //   userId: req.user.id,
//     //   userName: req.user.fullName,
//     //   userType: req.user.role,
//     //   activity: 'Agent login ',
//     //   beforeChanges,
//     //   afterChanges,
//     // });


//     // Step 3: Return only message and access token
//     return res.status(200).json({
//       statusCode: 200,
//       data: {
//         statusCode: 200,
//         data: {
//           id: userData.id,
//           name: userData.fullName || userData.name, // adjust field name based on UserService
//           email: userData.email,
//           phoneNumber: userData.phoneNumber,
//           role: userData.role,
//           createdAt: userData.createdAt,
//           updatedAt: userData.updatedAt,
//           accessToken,
//         },
//         message: "Login successful",
//         success: true
//       },
//       message: "User login via UserService",
//       success: true
//     });

//   } catch (err) {
//     let message = err.message || "Internal Server Error";
//     return res.status(500).json({
//       statusCode: 200,
//       data: {
//         statusCode: 500,
//         data: {},
//         message,
//         success: false
//       },
//       message: "User login via UserService",
//       success: false
//     });
//   }
// }




// export async function sendForgotPasswordOtpController(req, res, next) {
//   try {
//     const { email } = req.body;

//     if (!email) return next(new ApiError(400, "Email is required"));
//     if (!emailRegex.test(email)) return res.status(400).json({ statusCode: 400, success: false, message: "Invalid email format" });

//     // Forward to User Service
//     const response = await forwardRequest(
//       "post",
//       "/forgot-password/send-otp", // This hits the User Service
//       { email, type: "forgotPassword" }
//     );

//     return res.status(200).json(
//       new ApiResponse(200, response.data, "Forgot password OTP sent")
//     );
//   } catch (err) {
//     return next(new ApiError(500, err.message || "Internal Server Error"));
//   }
// }

// export async function verifyForgotPasswordOtpController(req, res, next) {
//   try {
//     const { email, otp } = req.body;

//     if (!email || !otp) {
//       return next(new ApiError(400, "Email and OTP are required"));
//     }
//     if (!emailRegex.test(email)) return res.status(400).json({ statusCode: 400, success: false, message: "Invalid email format" });

//     // Forward to User Service
//     const response = await forwardRequest(
//       "post",
//       "/forgot-password/verify-otp", // This hits the User Service
//       { email, type: "forgotPassword",otp }
//     );

//     return res.status(200).json(
//       new ApiResponse(200, response.data, "OTP verified successfully")
//     );
//   } catch (err) {
//     return next(new ApiError(500, err.message || "Internal Server Error"));
//   }
// }

// // ---------- Reset Password ----------
// export async function resetPasswordController(req, res, next) {
//   try {
//     const { email, newPassword, confirmPassword } = req.body;
//     if (!email || !newPassword || !confirmPassword) return next(new ApiError(400, "Invalid credentials"));
//     if (newPassword !== confirmPassword) return res.status(400).json({ statusCode: 400, success: false, message: "New password and confirm password do not match" });
//     if (!emailRegex.test(email)) return res.status(400).json({ statusCode: 400, success: false, message: "Invalid email format" });

//     const response = await forwardRequest("put", "/reset-password", { email, newPassword, confirmPassword });

//     return res.status(200).json(
//       new ApiResponse(
//         200,
//         response.data,
//         "Reset password success"
//       )
//     );
//   } catch (err) {
//     return next(new ApiError(500, err.message || "Internal Server Error"));
//   }
// }


// agent.controller.js
// export const getAllAgentsForAdmin = async (req, res, next) => {
//    try {
//     const agents = await Agent.findAll({
//       order: [["createdAt"]]
//     });

    
//     // You can filter or map the results here
//     res.json({
//       statusCode: 200,
//       data: agents,
//       message: "Fetched all agents",
//       success: true
//     });
//   } catch (error) {
//     next(error);
//   }
// }
// export const getAllAgentsForAdmin = async (req, res, next) => {
//   try {
//     // Read page and limit from query params (default to page 1, limit 10)
//     const page = parseInt(req.query.page) || 1;
//     const limit = parseInt(req.query.limit) || 10;
//     const offset = (page - 1) * limit;

//     // Fetch agents with pagination
//     const { rows: agents, count: total } = await Agent.findAndCountAll({
//       attributes: ["id", "userId", "agentType", "verification_status", "createdAt"],
//       limit,
//       offset,
//       order: [["createdAt", "DESC"]],
//     });

//     await logAudit({
//       userId: req.userId,
//       userName: req.fullName,
//       userType: req.role,
//       activity: `Fetched agents (page: ${page}, limit: ${limit})`,
//     });

//     res.json({
//       statusCode: 200,
//       data: {
//         agents,
//         pagination: {
//           total,
//           page,
//           limit,
//           totalPages: Math.ceil(total / limit),
//         },
//       },
//       message: "Fetched all agents",
//       success: true,
//     });
//   } catch (error) {
//     next(error);
//   }
// };
const verifyPanWithDeepvue = async (panNumber, fullName) => {
  try {
    if (!panNumber || !fullName) {
      throw new ApiError(400, "PAN number and name are required");
    }

    const cleanPAN = panNumber.trim().toUpperCase();
    const cleanName = fullName.trim();

    const token = await getDeepvueToken();

    console.log("🧪 PAN request payload:", {
      pan_number: cleanPAN,
      name_on_pan: cleanName,
    });

    const response = await axios.get(
      `${process.env.DEEPVUE_BASE_URL}/v2/verification/pan-plus`,
      {
        params: {
          pan_number: cleanPAN,
          name_on_pan: cleanName,
        },
        headers: {
          Authorization: `Bearer ${token}`,
          "x-api-key": `${process.env.DEEPVUE_CLIENT_SECRET}`,
          "Content-Type": "application/json",
        },
        timeout: 10000,
      }
    );

    console.log("✅ PAN response:", JSON.stringify(response.data, null, 2));

    if (!response?.data) {
      throw new ApiError(400, "Invalid PAN verification response");
    }

    return response.data;
  } catch (error) {
    // 🔥 DETAILED ERROR LOGGING
    console.error("❌ PAN VERIFICATION ERROR:");
    console.error("Status:", error?.response?.status);
    console.error("Headers:", error?.response?.headers);
    console.error("Full Response Data:", JSON.stringify(error?.response?.data, null, 2));
    console.error("Error Message:", error.message);
    console.error("Request Config:", {
      url: error?.config?.url,
      params: error?.config?.params,
    });

    // Handle specific error cases
    if (error?.response?.status === 401) {
      throw new ApiError(401, "Deepvue authentication failed");
    }

    if (error?.response?.status === 422) {
      throw new ApiError(422, "Invalid PAN format or name mismatch");
    }

    const message =
      error?.response?.data?.message ||
      error?.response?.data?.detail ||
      error?.response?.data?.error ||
      error?.message ||
      "PAN verification failed";

    throw new ApiError(error?.response?.status || 400, message);
  }
};

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;



// export const updateBusinessProfileController = async (req, res, next) => {
//   try {
//     const userId = req.userId; // from JWT/auth middleware
//     const { office_address, pan, gstin, pincode, state } = req.body;

//     // At least one field must be provided
//     if (!office_address && !pan && !gstin && !pincode && !state) {
//       return res.status(400).json({
//         statusCode: 400,
//         success: false,
//         message: "At least one field must be provided to update",
//       });
//     }

//     // Find agent
//     const agent = await Agent.findOne({ where: { userId } });
//     if (!agent) {
//       return res.status(404).json({
//         statusCode: 404,
//         success: false,
//         message: "Agent not found",
//       });
//     }

//         // 🔐 PAN VERIFICATION (if PAN is being updated)
//     if (pan !== undefined && pan !== agent.pan) {
//       // Get the name from agent record for PAN verification
//       const nameForVerification = agent.fullName || agent.name || req.fullName;
      
//       if (!nameForVerification) {
//         return res.status(400).json({
//           statusCode: 400,
//           success: false,
//           message: "Agent name not found for PAN verification",
//         });
//       }

//       console.log("🔐 Verifying PAN:", { pan, name: nameForVerification });

//       // Call PAN verification service
//       const panResult = await verifyPanWithDeepvue(pan, nameForVerification);

//       // ✅ Check Deepvue's actual response structure
//       if (!panResult?.data || panResult.code !== 200 || panResult.sub_code !== "SUCCESS") {
//         return res.status(400).json({
//           statusCode: 400,
//           success: false,
//           message: panResult?.message || "PAN verification failed",
//         });
//       }

//       // ✅ Extract verified data
//       const verifiedData = panResult.data;
//       const returnedName = verifiedData.full_name;

//       // ✅ Verify name matching (case-insensitive, flexible matching)
//       const nameMatch = 
//         returnedName?.toLowerCase().includes(nameForVerification.toLowerCase()) ||
//         nameForVerification.toLowerCase().includes(returnedName?.toLowerCase());

//       if (!nameMatch) {
//         return res.status(400).json({
//           statusCode: 400,
//           success: false,
//           message: `Name mismatch: PAN shows "${returnedName}", but agent name is "${nameForVerification}"`,
//         });
//       }

//       console.log("✅ PAN verified successfully:", {
//         pan: verifiedData.pan_number,
//         name: returnedName,
//       });
//     }

//     // Update only provided fields
//     if (office_address !== undefined) agent.office_address = office_address;
//     if (pan !== undefined) agent.pan = pan;
//     if (gstin !== undefined) agent.gstin = gstin;
//     if (pincode !== undefined) agent.pincode = pincode;
//     if (state !== undefined) agent.state = state;

//     await agent.save();

//     await logAudit({
//       userId: agent.userId,
//       userName: req.fullName,
//       userType: req.role,
//       activity: "Updated business profile",
//       //beforeChanges,
//       //afterChanges: { office_address: agent.office_address, pan: agent.pan, gstin: agent.gstin, pincode: agent.pincode, state: agent.state },
//     });

//     // Response
//     const responseData = {
//       agentType: agent.agentType, // keep existing value
//       office_address: agent.office_address,
//       pan: agent.pan,
//       gstin: agent.gstin,
//       pincode: agent.pincode,
//       state: agent.state,
//     };

//     return res.status(200).json({
//       statusCode: 200,
//       data: responseData,
//       message: "Business profile updated successfully",
//       success: true,
//     });

//   } catch (error) {
//     console.error("Update Business Profile Error:", error);

//     // ✅ Check for custom ApiError or known error with statusCode
//     const status = error.statusCode || error.status || 500;

//     return res.status(status).json({
//       statusCode: status,
//       data: error.data || {},
//       message: error.message || "Internal Server Error",
//       success: false,
//     });
//   }

// };

export const updateBusinessProfileController = async (req, res, next) => {
  try {
    const userId = req.userId; // from JWT/auth middleware
    const { office_address, pan, gstin, pincode, state } = req.body;

    // At least one field must be provided
    if (
      office_address === undefined &&
      pan === undefined &&
      gstin === undefined &&
      pincode === undefined &&
      state === undefined
    ) {
      return res.status(400).json({
        statusCode: 400,
        success: false,
        message: "At least one field must be provided to update",
      });
    }

    // 🔍 Find agent
    const agent = await Agent.findOne({ where: { userId } });
    if (!agent) {
      return res.status(404).json({
        statusCode: 404,
        success: false,
        message: "Agent not found",
      });
    }

    // =============================================
    // ✅ PAN VALIDATION & VERIFICATION WITH NAME
    // =============================================
    const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
    
    if (pan !== undefined) {
      const normalizedPan = pan.toUpperCase().trim();
      
      // Step 1: Validate PAN format
      if (!PAN_REGEX.test(normalizedPan)) {
        return res.status(400).json({
          statusCode: 400,
          success: false,
          message: "Invalid PAN format",
        });
      }

      // Step 2: Verify PAN with Deepvue (only if PAN is changing)
      if (normalizedPan !== agent.pan) {
        // Get name from JWT token
        const nameForVerification = req.fullName;
        
        if (!nameForVerification) {
          return res.status(400).json({
            statusCode: 400,
            success: false,
            message: "User name not found for PAN verification",
          });
        }

        console.log("🔐 Verifying PAN with name:", { 
          pan: normalizedPan, 
          name: nameForVerification 
        });

        // Call PAN verification API
        const panResult = await verifyPanWithDeepvue(normalizedPan, nameForVerification);

        // Check response
        if (!panResult?.data || panResult.code !== 200 || panResult.sub_code !== "SUCCESS") {
          return res.status(400).json({
            statusCode: 400,
            success: false,
            message: panResult?.message || "PAN verification failed",
          });
        }

        // Extract verified data
        const verifiedData = panResult.data;
        const returnedName = verifiedData.full_name;

        // Verify name matching (case-insensitive, flexible matching)
        const nameMatch = 
          returnedName?.toLowerCase().includes(nameForVerification.toLowerCase()) ||
          nameForVerification.toLowerCase().includes(returnedName?.toLowerCase());

        if (!nameMatch) {
          return res.status(400).json({
            statusCode: 400,
            success: false,
            message: `PAN verification failed: Name on PAN is "${returnedName}", but your registered name is "${nameForVerification}". Please ensure the names match.`,
          });
        }

        console.log("✅ PAN verified successfully:", {
          pan: verifiedData.pan_number,
          name: returnedName,
        });
      }

      agent.pan = normalizedPan;
    }

    // =============================================
    // ✅ GSTIN VALIDATION (OPTIONAL)
    // =============================================
    const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
    
    if (gstin !== undefined) {
      const normalizedGstin = gstin?.toUpperCase().trim();
      
      if (normalizedGstin) {
        // Validate format
        if (!GSTIN_REGEX.test(normalizedGstin)) {
          return res.status(400).json({
            statusCode: 400,
            success: false,
            message: "Invalid GSTIN format",
          });
        }

        // 🔗 PAN inside GSTIN must match PAN
        const gstinPan = normalizedGstin.substring(2, 12);
        const effectivePan = pan ? pan.toUpperCase().trim() : agent.pan;
        
        if (effectivePan && gstinPan !== effectivePan) {
          return res.status(400).json({
            statusCode: 400,
            success: false,
            message: `GSTIN PAN (${gstinPan}) does not match provided PAN (${effectivePan})`,
          });
        }

        agent.gstin = normalizedGstin;
      } else {
        // Allow clearing GSTIN
        agent.gstin = null;
      }
    }

    // =============================================
    // ✅ OTHER FIELDS
    // =============================================
    if (office_address !== undefined) agent.office_address = office_address;
    if (pincode !== undefined) agent.pincode = pincode;
    if (state !== undefined) agent.state = state;

    await agent.save();

    await logAudit({
      userId: agent.userId,
      userName: req.fullName,
      userType: req.role,
      activity: "Updated business profile",
    });

    return res.status(200).json({
      statusCode: 200,
      data: {
        agentType: agent.agentType,
        office_address: agent.office_address,
        pan: agent.pan,
        gstin: agent.gstin,
        pincode: agent.pincode,
        state: agent.state,
      },
      message: pan !== undefined && pan !== agent.pan
        ? "Business profile updated and PAN verified successfully"
        : "Business profile updated successfully",
      success: true,
    });
    
  } catch (error) {
    console.error("Update Business Profile Error:", error);
    
    const status = error.statusCode || error.status || 500;
    
    return res.status(status).json({
      statusCode: status,
      data: {},
      message: error.message || "Internal Server Error",
      success: false,
    });
  }
};




// export const updateBusinessProfileController = async (req, res, next) => {
//   try {
//     const userId = req.userId; // from JWT/auth middleware
//     const { name, agentType, office_address, pan, gst, pincode, state } = req.body;
//     if (!agentType && !office_address && !pan && !gst && !pincode && !state)
//       return res.status(400).json({ statusCode: 400, success: false, message: "At least one field must be provided to update" });

//     // ✅ Fetch actual name from user-service
//     const userServiceUrl = `${process.env.USER_SERVICE_URL}/users/${userId}`;
//     const userResponse = await axios.get(userServiceUrl, {
//       headers: {
//         Authorization: req.headers.authorization, // forward auth token
//       },
//     });

//     const user = userResponse.data?.user || null;
//     if (!user) return res.status(404).json({ statusCode: 404, success: false, message: "User not found in User Service" });
//     const fullName = user?.fullName || null;

//     if (!fullName) {
//       return res.status(404).json(
//         new ApiResponse(
//           200,
//           { statusCode: 404, data: {}, message: "User not found in User Service", success: false },
//           "Update business profile failed"
//         )
//       );
//     }

//     // ✅ Validation: if body contains name, it must match user-service name
//     if (name && name.trim() !== fullName.trim()) {
//       return res.status(400).json(
//         new ApiResponse(
//           200,
//           {
//             statusCode: 400,
//             data: {},
//             message: "Provided name does not match the registered user name",
//             success: false,
//           },
//           "Update business profile failed"
//         )
//       );
//     }

//     // find agent
//     const agent = await Agent.findOne({ where: { userId } });
//     if (!agent) {
//       return res.status(404).json(
//         new ApiResponse(
//           200,
//           { statusCode: 404, data: {}, message: "Agent not found", success: false },
//           "Update business profile failed"
//         )
//       );
//     }

//     // update agent fields
//     agent.agentType = agentType;
//     agent.office_address = office_address;
//     agent.pan = pan;
//     agent.gst = gst;
//     agent.pincode = pincode;
//     agent.state = state;

//     await agent.save();

//     // ✅ Response always contains the correct user-service name
//     const responseData = {
//       name: fullName,
//       agentType,
//       office_address,
//       pan,
//       gst,
//       pincode,
//       state,
//     };

//     return res.status(200).json(
//       new ApiResponse(
//         200,
//         {
//           statusCode: 200,
//           data: responseData,
//           message: "Business profile updated successfully",
//           success: true,
//         },
//         "Business profile update via Agent Service"
//       )
//     );
//   } catch (error) {
//     console.error(error.response?.data || error.message);
//     return res.status(500).json(
//       new ApiResponse(
//         200,
//         { statusCode: 500, data: {}, message: error.message || "Internal Server Error", success: false },
//         "Update business profile failed"
//       )
//     );
//   }
// };

export const 
getAgentBookingDetailsController = async (req, res, next) => {
  try {
    const { bookingRef } = req.params; // booking ID
    //console.log("Incoming bookingRef from client:", bookingRef);
    //if (!id || isNaN(Number(id))) return res.status(400).json({ statusCode: 400, success: false, message: "Invalid booking ID" });
    const token = req.headers.authorization?.split(" ")[1];

    // Fetch booking from booking service
    const bookingResponse = await BookingProxyService.getBookingDetails(bookingRef, token);

    // Unwrap the inner data from booking service
    const bookingData = bookingResponse?.data?.data || bookingResponse?.data || bookingResponse;
    await logAudit({
      userId: req.userId,
      userName: req.fullName,
      userType: req.role,
      activity: `Viewed booking details for ID ${bookingRef}`,
    });

    return res.status(200).json(
      new ApiResponse(
        200,
        {
          statusCode: 200,
          data: bookingData, // only booking details
          message: "Booking details fetched successfully",
          success: true
        },
        "Booking details via Agent Service"
      )
    );
  } catch (error) {
    return res.status(500).json(
      new ApiResponse(
        200,
        {
          statusCode: error.statusCode || 500,
          data: {},
          message: error.message || "Internal Server Error",
          success: false
        },
        "Fetch booking details failed"
      )
    );
  }
};

export const getAgentBookingsController = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1]; // agent token
    if (!token) {
      return res.status(401).json(
        new ApiResponse(
          401,
          {
            statusCode: 401,
            data: {},
            message: "Unauthorized: Missing token",
            success: false
          },
          "Fetch bookings failed"
        )
      );
    }

    // Pass query params like startDate, endDate, status, etc.
    const queryParams = { ...req.query };

    // Fetch bookings from booking service
    const bookingsResponse = await BookingProxyService.getAgentBookings(null, token, queryParams);

    // Unwrap the inner data
    const bookingsData = bookingsResponse?.data?.data || bookingsResponse?.data || bookingsResponse;
    await logAudit({
      userId: req.userId,
      userName: req.fullName,
      userType: req.role,
      activity: "Viewed all bookings",
    });

    return res.status(200).json(
      new ApiResponse(
        200,
        {
          statusCode: 200,
          data: bookingsData,
          message: "Bookings fetched successfully",
          success: true
        },
        "Bookings via Agent Service"
      )
    );
  } catch (error) {
    return res.status(500).json(
      new ApiResponse(
        500,
        {
          statusCode: error.statusCode || 500,
          data: {},
          message: error.message || "Internal Server Error",
          success: false
        },
        "Fetch bookings failed"
      )
    );
  }
};


export const getPendingAgentsCount = async (req, res, next) => {
  try {
    const pendingCount = await Agent.count({
      where: { verification_status: "Pending" }
    });

    await logAudit({
      userId: req.userId,
      userName: req.fullName,
      userType: req.role,
      activity: "Fetched pending agents count",
    });

    return res.status(200).json({
      statusCode: 200,
      data: { pendingCount },
      message: "Fetched pending agents count successfully",
      success: true
    });
  } catch (error) {
    console.error("❌ Error fetching pending agents count:", error);
    return res.status(500).json({
      statusCode: 500,
      data: {},
      message: "Internal Server Error",
      success: false
    });
  }
};



export const fillAgentAgtidController = async (req, res) => {
  try {
    const { id } = req.params; // You’ll send this in the URL
    const { agtid } = req.body;     // Data you want to insert/update

    // ✅ Step 1: Validate
    if (!id) {
      return res.status(400).json({ success: false, message: "agentId is required" });
    }

    // ✅ Step 2: Find the agent
    const agent = await Agent.findByPk(id);
    if (!agent) {
      return res.status(404).json({ success: false, message: "Agent not found" });
    }

    // ✅ Step 3: If agtid not provided, generate new one
    let finalAgtid = agtid;
    if (!finalAgtid) {
      finalAgtid = await generateRandomAgentId();
    }

    // ✅ Step 4: Update agtid
    agent.agtid = finalAgtid;
    await agent.save();

    // ✅ Step 5: Return response
    return res.status(200).json({
      success: true,
      message: "agtid added/updated successfully",
      data: {
        id: agent.id,
        userId: agent.userId,
        agtid: agent.agtid,
        agentType: agent.agentType,
        updatedAt: agent.updatedAt,
      },
    });

  } catch (error) {
    console.error("❌ Error updating agtid:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};




export const deleteAgentController = async (req, res, next) => {
  const { agentId } = req.params;
  const authHeader = req.headers.authorization;

  if (!agentId) {
    return next(new ApiError(400, "Agent ID is required"));
  }

  const transaction = await sequelize.transaction();

  try {
    // 1️⃣ Find agent
    const agent = await Agent.findByPk(agentId, { transaction });
    if (!agent) {
      await transaction.rollback();
      return next(new ApiError(404, "Agent not found"));
    }

    const userId = agent.userId;

    // 2️⃣ Delete USER via User Service
    if (userId) {
      await axios.delete(
        `${USER_SERVICE_BASE_URL}/v1/auth/admin/users/${userId}`,
        { headers: { Authorization: authHeader } }
      );
    }

    // 3️⃣ Delete Agent Rates (no FK cascade)
    await AgentRate.destroy({
      where: { agentId },
      transaction,
    });

    // 4️⃣ Delete Agent (Documents & Bank auto CASCADE)
    await Agent.destroy({
      where: { id: agentId },
      transaction,
    });

    await transaction.commit();

    return res.status(200).json(
      new ApiResponse(
        200,
        { agentId, userId },
        "Agent and linked user deleted successfully",
        true
      )
    );
  } catch (error) {
    await transaction.rollback();
    console.error("❌ Delete Agent Error:", error?.response?.data || error.message);

    return next(
      new ApiError(
        error.response?.status || 500,
        error.response?.data?.message || "Failed to delete agent"
      )
    );
  }
}
