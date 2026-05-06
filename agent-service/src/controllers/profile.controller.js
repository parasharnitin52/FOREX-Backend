

import axios from "axios";
import { Agent } from "../config/db.js";
import { AgentDocument } from "../config/db.js";
import { AgentBankAccount } from "../config/db.js";
import { logAudit } from "../utils/logaudit.js";
import { getSignedDownloadUrl } from "../services/agents3service.js";



const userServiceUrl = process.env.USER_SERVICE_URL;

export const getProfile = async (req, res) => {
  try {
    // Always get userId from params or query
    const userId = req.params.userId || req.query.userId;

    // console.log("👉 Incoming request to getProfile:", {
    //   requestedBy: req.userId,
    //   userIdFromRequest: userId,
    //   role: req.role,
    // });

    if (!userId) {
      return res.status(400).json({
        statusCode: 400,
        success: false,
        message: "User ID is required in params or query",
        data: {},
      });
    }

    // Fetch agent profile from DB
    const agent = await Agent.findOne({ where: { userId }, raw: true });

    // Fetch user details from user service
    const userResponse = await axios.get(`${userServiceUrl}/api/v1/admin/users/${userId}`, {
      headers: { Authorization: req.headers.authorization },

    });
    //console.log("👉 User service response:", JSON.stringify(userResponse.data, null, 2));
    //const user = userResponse.data?.user || null;
    const userData = userResponse.data?.data || null;

    // Fetch agent documents
    // const rawDocs = agent
    //   ? await AgentDocument.findAll({ where: { agent_id: agent.id }, raw: true })
    //   : [];

    // const documents = rawDocs.map((doc) => ({
    //   document: doc.document_name || doc.document_type || "Unknown",
    //   status: doc.status || "Pending",
    // }));

    const rawDocs = agent
      ? await AgentDocument.findAll({ where: { agent_id: agent.id }, raw: true })
      : [];

    // Generate signed URLs for all docs
    const documents = await Promise.all(
      rawDocs.map(async (doc) => {
        let downloadUrl = null;
        try {
          if (doc.file_path) {
            downloadUrl = await getSignedDownloadUrl(doc.file_path);
          }
        } catch (err) {
          console.error(`⚠️ Failed to generate download URL for ${doc.file_path}:`, err.message);
        }

        return {
          id: doc.id,
          documentType: doc.documentType,
          name: doc.documentType.replace(/_/g, " ").toUpperCase(), // e.g., PAN_CERTIFICATE
          status: doc.verification_status || "PENDING",
          reason: doc.reason || null,
          downloadUrl,
          uploadedAt: doc.updatedAt,
        };
      })
    );

    // Fetch bank account
    const bankAccounts = agent
      ? await AgentBankAccount.findAll({ where: { agent_id: agent.id }, raw: true })
      : [];
    const bankAccount = bankAccounts[0] || null;

    if (!agent && !user) {
      return res.status(404).json({
        statusCode: 404,
        data: {},
        message: "Profile not found",
        success: false,
      });
    }

    // Mask account number
    const maskAccountNumber = (num) => (num ? String(num).replace(/\d(?=\d{4})/g, "*") : null);

    const profile = {
      // name: user?.fullName || null,
      // email: user?.email || null,
      // phoneNumber: user?.phoneNumber || null,
      name: userData?.personalDetails?.fullName || null,
      email: userData?.personalDetails?.email || null,
      phoneNumber: userData?.personalDetails?.phoneNumber || null,
      officeAddress: agent?.office_address || null,
      pan: agent?.pan || null,
      gstin: agent?.gstin || null,
      bankName: bankAccount?.bankName || null,
      accountNumber: maskAccountNumber(bankAccount?.accountNumber),
      ifsc: bankAccount?.ifscCode || null,
      payoutFrequency: agent?.payoutFrequency || null,
      branch: bankAccount?.branch || null,
      verificationStatus: agent?.verification_status || null,
      documents,
    };

    // await logAudit({
    //   userId: req.userId,
    //   userName: req.fullName,
    //   userType: req.role,
    //   activity: `Viewed profile of userId: ${userId}`,
    // });

    await logAudit({
      userId: req.userId || userId, // tracked as searcher or searched user
      userName: profile.name,
      userType: req.role || req.user?.role || "Agent",
      activity: "Agent viewed his/her profile"
    });

    return res.status(200).json({
      statusCode: 200,
      data: profile,
      message: "Agent profile fetched successfully",
      success: true,
    });

  } catch (error) {
    console.error("❌ Error in getProfile:", error.response?.data || error.message);
    return res.status(500).json({
      statusCode: 500,
      success: false,
      message: "Internal server error",
      data: {},
    });
  }
};

// export const getProfile = async (req, res) => {
//   try {
//     let userId = null;
//     const role = req.role?.toUpperCase();

//     if (role === "AGENT") {
//       userId = req.userId;
//     } else if (role === "ADMIN" && req.query.userId) {
//       userId = req.query.userId;
//     } else {
//       return res.status(403).json({
//         statusCode: 403,
//         success: false,
//         message: "Access denied",
//         data: {}
//       });
//     }
//     console.log("👉 userId in getProfile:", userId, "role:", role);

//     if (!userId) {
//       return res.status(400).json({
//         statusCode: 400,
//         success: false,
//         message: "User ID is required",
//         data: {}
//       });
//     }

//     // Fetch agent profile
//     const agent = await Agent.findOne({ where: { userId }, raw: true });
//     // console.log("👉 Fetching user from URL:", `${userServiceUrl}/v1/auth/users/me`);
//     // console.log("👉 Authorization header:", req.headers.authorization);

//     const userResponse = await axios.get(`${userServiceUrl}/v1/auth/users/me`, {
//       headers: { Authorization: req.headers.authorization },
//       //timeout: 5000,
//     });
//     const user = userResponse.data?.user || null;
//     //console.log("👉 User fetched:", user);
//     // Fetch agent documents
//     const rawDocs = agent
//       ? await AgentDocument.findAll({ where: { agent_id: agent.id }, raw: true })
//       : [];

//     const documents = rawDocs.map((doc) => ({
//       document: doc.document_name || doc.document_type || "Unknown",
//       status: doc.status || "Pending",
//     }));




//     const bankAccounts = agent
//       ? await AgentBankAccount.findAll({
//         where: { agent_id: agent.id },
//         raw: true,
//       })
//       : [];
//     const bankAccount = bankAccounts[0] || null;

//     //console.log("Fetched bankAccounts:", bankAccount);


//     if (!agent && !user) {
//       return res.status(404).json({
//         statusCode: 200,
//         data: {
//           statusCode: 404,
//           data: {},
//           message: "Profile not found",
//           success: false,
//         },
//         message: "Get agent profile",
//         success: false,
//       });
//     }

//     // Mask account number helper
//     const maskAccountNumber = (num) => {
//       if (!num) return null;
//       const str = String(num);
//       return str.replace(/\d(?=\d{4})/g, "*");
//     };

//     // Final merged profile
//     const profile = {
//       name: user?.fullName || null,
//       email: user?.email || null,
//       phoneNumber: user?.phoneNumber || null,
//       officeAddress: agent?.office_address || null,
//       pan: agent?.pan || null,
//       gstin: agent?.gstin || null,

//       // Moved from bank account table
//       bankName: bankAccount?.bankName || null,
//       accountNumber: maskAccountNumber(bankAccount?.accountNumber),
//       ifsc: bankAccount?.ifscCode || null,
//       payoutFrequency: agent?.payoutFrequency || null,
//       branch: bankAccount?.branch || null,
//       // address: bankAccount?.address || null,

//       // Still from agent
//       verificationStatus: agent?.verification_status || null,
//       documents,
//     };
//     await logAudit({
//       userId: req.userId,
//       userName: req.fullName,
//       userType: req.role,
//       activity: `Viewed profile of userId: ${userId}`,
//     });

//     return res.status(200).json({
//       statusCode: 200,
//       data: {
//         statusCode: 200,
//         data: profile,
//         message: "Agent profile fetched successfully",
//         success: true,
//       },
//       message: "Get agent profile",
//       success: true,
//     });
//   } catch (error) {
//     console.error(error.response?.data || error.message);
//     return res.status(500).json({
//       statusCode: 500,
//       success: false,
//       message: "Internal server error",
//       data: {}
//     });
//   }
// };


export const updateProfile = async (req, res) => {
  try {
    const {
      officeAddress,
      pan,
      gstin,
      payoutFrequency,
      agentId,
    } = req.body;

    const userIdFromToken = req.userId;

    if (!userIdFromToken) {
      return res.status(401).json({
        statusCode: 401,
        success: false,
        message: "Unauthorized: Missing user ID",
        data: {},
      });
    }

    // Determine search criteria
    const searchCriteria = agentId ? { id: agentId } : { userId: userIdFromToken };

    // ✅ Fetch or create Agent
    let agent = await Agent.findOne({ where: searchCriteria, raw: false });
    if (!agent) {
      if (!agentId) {
        agent = await Agent.create({
          userId: userIdFromToken,
          office_address: officeAddress,
          pan,
          gstin,
          payoutFrequency,
        });
      } else {
        return res.status(404).json({
          statusCode: 404,
          success: false,
          message: "Agent not found",
          data: {},
        });
      }
    } else {
      await agent.update({
        office_address: officeAddress,
        pan,
        gstin,
        payoutFrequency,
      });
      await agent.reload();
    }

    // ✅ Fetch agent documents
    const rawDocs = await AgentDocument.findAll({
      where: { agent_id: agent.id },
      raw: true,
    });

    const documents = rawDocs.map((doc) => ({
      document: doc.document_name || doc.document_type || "Unknown",
      status: doc.status || "Pending",
    }));

    // ✅ Fetch agent bank account (default / first)
    const bankAccounts = await AgentBankAccount.findAll({
      where: { agent_id: agent.id },
      raw: true,
    });
    const bankAccount = bankAccounts[0] || null;

    const maskAccountNumber = (num) =>
      num ? String(num).replace(/\d(?=\d{4})/g, "*") : null;

    // ✅ Build profile response
    const profile = {
      officeAddress: agent.office_address || null,
      pan: agent.pan || null,
      gstin: agent.gstin || null,
      payoutFrequency: agent.payoutFrequency || null,
      bankName: bankAccount?.bankName || null,
      accountNumber: maskAccountNumber(bankAccount?.accountNumber),
      ifsc: bankAccount?.ifscCode || null,
      branch: bankAccount?.branch || null,
      documents,
    };

    await logAudit({
      userId: req.userId,                   // who updated
      userName: profile.officeAddress,      // or another representative agent info
      userType: req.role || req.user?.role || "Agent",
      activity: "Agent updated his Profile",
    });

    return res.status(200).json({
      statusCode: 200,
      data: {
        statusCode: 200,
        data: profile,
        message: "Agent profile updated successfully",
        success: true,
      },
      message: "Update agent profile",
      success: true,
    });
  } catch (error) {
    console.error("Error in updateProfile:", error);
    return res.status(500).json({
      statusCode: 500,
      success: false,
      message: "Internal server error",
      data: {},
    });
  }
};


// export const updateVerificationStatus = async (req, res) => {
//   try {
//     const { agentId } = req.params;
//     const { verification_status } = req.body;

//     // Validate inputs
//     if (!agentId || !verification_status) {
//       return res.status(400).json({
//         statusCode: 400,
//         success: false,
//         message: "agentId (in params) and verification_status (in body) are required",
//         data: {},
//       });
//     }

//     // Find agent
//     const agent = await Agent.findByPk(agentId);
//     if (!agent) {
//       return res.status(404).json({
//         statusCode: 404,
//         success: false,
//         message: "Agent not found",
//         data: {},
//       });
//     }

//     // Update only verification status
//     await agent.update({ verification_status });

//     return res.status(200).json({
//       statusCode: 200,
//       success: true,
//       message: "Agent verification status updated successfully",
//       data: {
//         id: agent.id,
//         verification_status: agent.verification_status,
//       },
//     });
//   } catch (error) {
//     console.error("Error in updateVerificationStatus:", error);
//     return res.status(500).json({
//       statusCode: 500,
//       success: false,
//       message: "Internal server error",
//       data: {},
//     });
//   }
// };



// export const updateVerificationStatus = async (req, res) => {
//   try {
//     const { userId } = req.params; // userId in URL
//     const { verification_status } = req.body;

//     // Validate inputs
//     if (!userId || !verification_status) {
//       return res.status(400).json({
//         statusCode: 400,
//         success: false,
//         message: "userId (in params) and verification_status (in body) are required",
//         data: {},
//       });
//     }

//     // Normalize status
//     const normalizedStatus =
//       verification_status.trim().charAt(0).toUpperCase() +
//       verification_status.trim().slice(1).toLowerCase();

//     if (!["Approved", "Rejected", "Pending"].includes(normalizedStatus)) {
//       return res.status(400).json({
//         statusCode: 400,
//         success: false,
//         message: "Invalid verification_status. Allowed: Approved, Rejected, Pending",
//         data: {},
//       });
//     }

//     // Find agent by userId
//     const agent = await Agent.findOne({ where: { userId } });
//     if (!agent) {
//       return res.status(404).json({
//         statusCode: 404,
//         success: false,
//         message: "Agent not found for this userId",
//         data: {},
//       });
//     }

//     // Update verification status
//     await agent.update({ verification_status });
//     await agent.reload();

//     return res.status(200).json({
//       statusCode: 200,
//       success: true,
//       message: "Agent verification status updated successfully",
//       data: {
//         userId: agent.userId,
//         agentId: agent.id,
//         verification_status: agent.verification_status,
//       },
//     });
//   } catch (error) {
//     console.error("Error in updateVerificationStatus:", error);
//     return res.status(500).json({
//       statusCode: 500,
//       success: false,
//       message: "Internal server error",
//       data: {},
//     });
//   }
// };



export const updateVerificationStatus = async (req, res) => {
  try {
    const { userId } = req.params; // userId in URL
    const { verification_status } = req.body;

    // Validate inputs
    if (!userId || !verification_status) {
      return res.status(400).json({
        statusCode: 400,
        success: false,
        message: "userId (in params) and verification_status (in body) are required",
        data: {},
      });
    }

    // Normalize status
    const normalizedStatus =
      verification_status.trim().charAt(0).toUpperCase() +
      verification_status.trim().slice(1).toLowerCase();

    if (!["Approved", "Rejected", "Pending"].includes(normalizedStatus)) {
      return res.status(400).json({
        statusCode: 400,
        success: false,
        message: "Invalid verification_status. Allowed: Approved, Rejected, Pending",
        data: {},
      });
    }

    // Find agent by userId
    const agent = await Agent.findOne({ where: { userId } });
    if (!agent) {
      return res.status(404).json({
        statusCode: 404,
        success: false,
        message: "Agent not found for this userId",
        data: {},
      });
    }

    // ✅ Update agent verification status
    await agent.update({ verification_status: normalizedStatus });
    await agent.reload();

    // ✅ If approved, mark all related documents as approved too
    if (normalizedStatus === "Approved") {
      await AgentDocument.update(
        { verification_status: "APPROVED", reason: null },
        { where: { agent_id: agent.id } }
      );
    }

    // ✅ If rejected, mark all related documents as rejected (optional)
    if (normalizedStatus === "Rejected") {
      await AgentDocument.update(
        { verification_status: "REJECTED", reason: "Agent rejected by admin" },
        { where: { agent_id: agent.id } }
      );
    }


    await logAudit({
      userId: req.userId || userId,         // who initiated the change
      userName: agent?.office_address || "Unknown",
      userType: req.role || req.user?.role || "Admin",
      activity: `Changed verification_status of Agent to ${normalizedStatus}`
    });

    return res.status(200).json({
      statusCode: 200,
      success: true,
      message: "Agent verification status updated successfully",
      data: {
        userId: agent.userId,
        agentId: agent.id,
        verification_status: agent.verification_status,
      },
    });
  } catch (error) {
    console.error("Error in updateVerificationStatus:", error);
    return res.status(500).json({
      statusCode: 500,
      success: false,
      message: "Internal server error",
      data: {},
    });
  }
};





