import { getBookingDocumentsService,approveDocumentService,rejectDocumentService,getAllBookings,getspecificBooking,markBookingDelivered,createNewUserInterestQuestion, fetchUserQuestion, updateQuestionStatus,getUserStatsService,getAllUsersService, getUserByIdService,suspendUserService, fetchUsers,getUserDashboardCountsService,getAllRatingsService,updateRatingStatusService } from "../services/admin.service.js";
// import { getUserDetailsFromDB } from "../services/booking.service.js";
import { ApiError } from "../utils/apierror.js";
import { ApiResponse } from "../utils/apiresponse.js";
// const { User } = await import('../db/index.js');
import { User } from "../db/index.js";
//import axios from "axios";
import { Parser } from "json2csv";


import { logAudit } from "../utils/auditlogger.js"; // make sure this is at the top

export const getBookingDocumentsController = async (req, res, next) => {
  try {
    console.log("Controller reached");
    console.log("Authorization header in controller:", req.headers['authorization']);
    console.log("User ID from middleware:", req.userId);

    const { bookingId } = req.params;
    const token = req.headers['authorization']; // forward token
    const docs = await getBookingDocumentsService(bookingId, token);
    return res.json(new ApiResponse(200, docs, "Booking documents fetched"));
  } catch (error) {
    next(error);
  }
};

// Approve Document
export const approveDocumentController = async (req, res, next) => {
  try {
    const { docId } = req.params;
    const token = req.headers['authorization'];
    const result = await approveDocumentService(docId, token);

       // 🟢 Step 2: Log audit (only after success)
    try {
      const user = req.user || {}; // Middleware should populate this

      await logAudit({
        userId: user.id || req.userId || null,
        userName: user.fullName || "Unknown User",
        userType: user.role || "User",
        activity: `Approved document with ID: ${docId}`,
      });
    } catch (auditError) {
      console.error("⚠️ Audit log failed:", auditError.message);
      // Don’t throw — we don’t want audit failure to break the main request
    }
    return res.json(new ApiResponse(200, result, "Document approved successfully"));
  } catch (error) {
    next(error);
  }
};

// Reject Document
export const rejectDocumentController = async (req, res, next) => {
  try {
    const { docId } = req.params;
    const { reason } = req.body;
    if (!reason) throw new ApiError(400, "Reason is required for rejection");

    const token = req.headers['authorization'];
    const result = await rejectDocumentService(docId, reason, token);
    return res.json(new ApiResponse(200, result, "Document rejected successfully"));
  } catch (error) {
    next(error);
  }
};


// export const getBookingDocumentsController = async (req, res, next) => {
//   try {
//     console.log("Controller reached"); // ✅ confirms controller is hit
//     console.log("Authorization header in controller:", req.headers['authorization']); // usually undefined because middleware may strip it
//     console.log("User from middleware:", req.user); 
//     const { bookingId } = req.params;
//     const docs = await getBookingDocumentsService(bookingId);
//     return res.json(new ApiResponse(200, docs, "Booking documents fetched"));
//   } catch (error) {
//     next(error);
//   }
// };

// // Admin: Approve a document
// export const approveDocumentController = async (req, res, next) => {
//   try {
//     const { docId } = req.params;
//     const result = await approveDocumentService(docId);
//     return res.json(new ApiResponse(200, result, "Document approved successfully"));
//   } catch (error) {
//     next(error);
//   }
// };

// // Admin: Reject a document
// export const rejectDocumentController = async (req, res, next) => {
//   try {
//     const { docId } = req.params;
//     const { reason } = req.body;
//     if (!reason) throw new ApiError(400, "Reason is required for rejection");

//     const result = await rejectDocumentService(docId, reason);
//     return res.json(new ApiResponse(200, result, "Document rejected successfully"));
//   } catch (error) {
//     next(error);
//   }
// };


export const getAllBookingsController = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json(
        new ApiResponse(
          401,
          { statusCode: 401, data: {}, message: "Unauthorized: Missing token", success: false },
          "Fetch bookings failed"
        )
      );
    }

    // Optional query parameters: startDate, endDate, status, serviceType, product, page, limit
    const queryParams = { ...req.query };

    // Call booking service
    const bookingsResponse = await getAllBookings(token, queryParams);

    // Normalize response data
    const bookingsData = bookingsResponse?.data?.data || bookingsResponse?.data || bookingsResponse;

    return res.status(200).json(
      new ApiResponse(
        200,
        {
          statusCode: 200,
          data: bookingsData,
          message: "All bookings fetched successfully",
          success: true
        },
        "Bookings via User Service (Admin)"
      )
    );
  } catch (error) {
    console.error("Error in getAllBookingsController:", error);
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

//Agent Booking controller


export const getUserAllBookings = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
      return res.status(401).json({
        statusCode: 401,
        success: false,
        message: "Unauthorized: Missing token",
        data: {},
      });
    }

    const queryParams = {
      bookingType: "user", // tell booking-service to fetch user bookings
      page: req.query.page || 1,
      limit: req.query.limit || 10,
      status: req.query.status,
      serviceType: req.query.serviceType,
      startDate: req.query.startDate,
      endDate: req.query.endDate,
      search: req.query.search,
    };

    const result = await getAllBookings(token, queryParams);

    return res.status(200).json({
      statusCode: 200,
      success: true,
      message: "User bookings fetched successfully",
      data: result.data,
    });
  } catch (err) {
    console.error("🔥 getUserAllBookings Error:", err.message);
    return res.status(500).json({
      statusCode: 500,
      success: false,
      message: "Failed to fetch user bookings",
      data: null,
    });
  }
};

//EXPORT CSV CONTROLLER AGENT BOOKINGS 
export const exportAgentBookingsToCsvController = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) throw new Error("Missing token");

    // Step 1: Fetch agent bookings using your existing service
    const response = await getAllBookings(token, { bookingType: "agent" });
    const bookings = response.bookings || [];

    // Step 2: Fetch agent details for each booking
 const csvData = await Promise.all(
  bookings.map(async (booking) => {
    let agentName = "N/A";
    let agentEmail = "N/A";
    let agentPhone = "N/A";

    if (booking.agentId) {
      try {
        const agentData = await getUserByIdService(booking.agentId);
        const details = agentData?.personalDetails;
        agentName = details?.fullName || "N/A";
        agentEmail = details?.email || "N/A";
        agentPhone = details?.phoneNumber || "N/A";
      } catch (err) {
        // Silently handle missing agent
        console.warn(`Agent not found for ID ${booking.agentId}: ${err.message}`);
        agentName = "N/A";
        agentEmail = "N/A";
        agentPhone = "N/A";
      }
    }

       return {
      BookingID: booking.bookingRef,
      AgentName: agentName,
      AgentEmail: agentEmail,
      AgentPhone: agentPhone,
      Product: booking.product || "N/A",
      Amount: booking.amountInINR || "N/A",
      ForexAmount: booking.forexAmount || "N/A",
      Rate: booking.rate || "N/A",
      Status: booking.status || "N/A",
      Date: booking.createdAt ? new Date(booking.createdAt).toLocaleString() : "N/A",
    };
  })
);

    // Step 3: Generate CSV
    const fields = Object.keys(csvData[0] || {});
    const json2csvParser = new Parser({ fields });
    const csv = json2csvParser.parse(csvData);

    // Step 4: Send CSV
    res.header("Content-Type", "text/csv");
    res.attachment("agent_bookings_export.csv");
    return res.send(csv);

  } catch (err) {
    console.error("Export Agent Bookings CSV Error:", err);
    next(err);
  }
};

/**
 * Controller: Fetch all bookings for a specific AGENT
 */
export const getAgentAllBookings = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
      return res.status(401).json({
        statusCode: 401,
        success: false,
        message: "Unauthorized: Missing token",
        data: {},
      });
    }

    const queryParams = {
      bookingType: "agent", // tell booking-service to fetch agent bookings
      page: req.query.page || 1,
      limit: req.query.limit || 10,
      status: req.query.status,
      serviceType: req.query.serviceType,
      startDate: req.query.startDate,
      endDate: req.query.endDate,
      search: req.query.search,
    };

    const result = await getAllBookings(token, queryParams);

    return res.status(200).json({
      statusCode: 200,
      success: true,
      message: "Agent bookings fetched successfully",
      data: result.data,
    });
  } catch (err) {
    console.error("🔥 getAgentAllBookings Error:", err.message);
    return res.status(500).json({
      statusCode: 500,
      success: false,
      message: "Failed to fetch agent bookings",
      data: null,
    });
  }
};


export const getSpecificBookingController = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    const { bookingId } = req.params;

    if (!token) {
      return res.status(401).json(
        new ApiResponse(
          401,
          { statusCode: 401, data: {}, message: "Unauthorized: Missing token", success: false },
          "Fetch specific booking failed"
        )
      );
    }

    if (!bookingId) {
      return res.status(400).json(
        new ApiResponse(
          400,
          { statusCode: 400, data: {}, message: "Booking ID is required", success: false },
          "Fetch specific booking failed"
        )
      );
    }

    // Call the service function
    const bookingResponse = await getspecificBooking(bookingId, token);

    // Normalize response data
    const bookingData = bookingResponse?.data?.data || bookingResponse?.data || bookingResponse;

    return res.status(200).json(
      new ApiResponse(
        200,
        {
          statusCode: 200,
          data: bookingData,
          message: "Booking details fetched successfully",
          success: true
        },
        "Specific Booking via User Service (Admin)"
      )
    );
  } catch (error) {
    console.error("Error in getSpecificBookingController:", error);
    return res.status(500).json(
      new ApiResponse(
        500,
        {
          statusCode: error.statusCode || 500,
          data: {},
          message: error.message || "Internal Server Error",
          success: false
        },
        "Fetch specific booking failed"
      )
    );
  }
};

export async function addUserInterestQuestionController(req,res,next){
    try {
        const { key, prompt, type, options, sortOrder } = req.body;

        if (!key || !prompt || !type) {
          return res.status(400).json({ error: "Required fields missing" });
        }
        const userquestions = await createNewUserInterestQuestion({key,prompt,type,options,sortOrder});
        return res.status(201).json(new ApiResponse(201, userquestions, "Added new questions."));
        
    } catch (error) {
        console.error("Create error:", error);
        next(error);
    }
}

export async function fetchAllActiveQuestionsController(req,res, next){
    try {
        const questions = await fetchUserQuestion();
        return res.status(201).json(new ApiResponse(200, questions, "All user questionnaier fetch successfully."));

    } catch (error) {
        next(error);
    }
}

export async function changeQuestionStatusContoller(req,res,next){
    try {
        const { id } = req.params;
        await updateQuestionStatus(id);
        return res.status(201).json(new ApiResponse(200, {}, "Question status updated."));
    } catch (error) {
        next(error);
    }
}

export const getUserStats = async (req, res, next) => {
    try {
      const { startDate, endDate } = req.query;
      const stats = await getUserStatsService(startDate, endDate);
      const response = new ApiResponse(200, stats, "Filtered user stats fetched");
      return res.status(200).json(response);
    } catch (error) {
      console.error("🔥 Service Error:", error);
      return next(new ApiError(500, "Failed to fetch user stats", error));
    }
  };
  
  export const getUserById = async (req, res, next) => {
    
    try {
      const { id } = req.params;
      const user = await getUserByIdService(id);

      await logAudit({
  userId: req.userId,
  userName: req.user?.fullName,
  userType: req.user?.role,
  activity: `Fetched user profile for userId `,
  beforeChanges: null,
  afterChanges: null
});

  
      return res.status(200).json(new ApiResponse(
        200,
        user,
        "User fetched successfully",
        true
      ));
    } catch (error) {
      console.error("🔥 Controller Error:", error);
      next(new ApiError(
        error.statusCode || 500,
        "Failed to fetch user by ID",
        error?.message || error
      ));
    }
  };




  export const getAllUsers = async (req, res, next) => {
    try {
      const { startDate, endDate, limit = 10, page = 1 } = req.query;
  
      const result = await getAllUsersService(startDate, endDate, limit, page);

  await logAudit({
  userId: req.userId,
  userName: req.user?.fullName,
  userType: req.user?.role,
  activity: `Fetched all users (page: ${page}, limit: ${limit})`,
  beforeChanges: null,
  afterChanges: null
});

  
      return res.status(200).json(new ApiResponse(
        200,
        result,
        "Users fetched successfully",
        true
      ));
    } catch (error) {
      console.error("🔥 Controller Error:", error);
      return next(new ApiError(
        500,
        "Failed to fetch users",
        error?.message || error
      ));
    }
  };

  export const suspendUser = async (req, res, next) => {
    try {
      const { userId } = req.params;
      const { suspend } = req.query; // suspend=true / suspend=false
  
      const result = await suspendUserService(userId, suspend === "true");
  
      const userStatus = result.statusFlag ? "Suspended" : "Active";
  
      return res.status(200).json({
        success: true,
        statusCode: 200,
        message: result.message,
        data: {
          userId: result.userId,
          status: userStatus,
        },
      });
    } catch (error) {
      console.error("🔥 Suspend User Error:", error);
      return next(
        new ApiError(500, "Failed to suspend user", error?.message || error)
      );
    }
  };

export async function fetchUsersInBatches(req, res, next){
  const { userIds } = req.body;
  if (!Array.isArray(userIds) || userIds.length === 0) {
      throw new ApiError(400,  `UserIds must be a non-empty array`);   
  }
  const users = await fetchUsers(userIds);
  return res.status(200).json(new ApiResponse(200, users , `User's fetched successfully`));

}



export const getUserDashboardCountsController = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const data = await getUserDashboardCountsService(startDate, endDate);
    const response = new ApiResponse(200, data, "User dashboard counts fetched successfully");
    return res.status(response.statusCode).json(response);
  } catch (error) {
    console.error("🔥 Error in getUserDashboardCountsController:", error);
    return next(new ApiError(500, "Failed to fetch user dashboard counts", error?.message || error));
  }
};



export const getUsersDetails = async(req, res, next) => {
  try{
    let user_ids = req.body.user_ids || req.query.user_ids;
    if (typeof user_ids === 'string') {
      user_ids = user_ids.split(',').map(id => id.trim());
    }
    if (!Array.isArray(user_ids) || user_ids.length === 0) {
      return res.status(400).json({ success: false, message: 'user_ids must be a non-empty array' });
    }
    // Use User model directly
    const users = await User.findAll({
      where: { id: user_ids },
      attributes: ['id', 'fullName', 'email', 'phoneNumber', 'profileImage']
    });
    return res.status(200).json({ success: true, data: users.map(u => u.toJSON()) });
  }catch(error){
    next(error);
  }
}



export const getAllRatings = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const result = await getAllRatingsService(Number(page), Number(limit));

    return res
      .status(200)
      .json(new ApiResponse(200, result, "Ratings fetched successfully"));
  } catch (error) {
    next(new ApiError(500, "Failed to fetch ratings", error));
  }
};


export const updateRatingStatus = async (req, res, next) => {
  try {
    const { ratingId } = req.params;
    const { status } = req.body;

    if (!["approved", "rejected", "deleted"].includes(status)) {
      throw new ApiError(400, "Invalid status value");
    }

    const updated = await updateRatingStatusService(ratingId, status);

    if (!updated) {
      throw new ApiError(404, "Rating not found or status update failed");
    }

    return res
      .status(200)
      .json(new ApiResponse(200, updated, "Rating status updated successfully"));
  } catch (err) {
    next(err);
  }
};
//FOR MARKDELIVERED THE BOKKING 
export const markDeliveredController = async (req, res, next) => {
  try {
    const { bookingId } = req.params;
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        statusCode: 401,
        success: false,
        message: "Unauthorized: Missing token",
        data: null,
      });
    }

    const result = await markBookingDelivered(bookingId, token);

    return res.status(200).json({
      statusCode: 200,
      success: true,
      message: "Booking delivered status updated successfully",
      data: result,
    });
  } catch (err) {
  console.error("Mark Delivered Error:", err.response?.data || err.message);

  const status = err.response?.status || err.statusCode || 400; // Default to 400 for validation errors

  return res.status(status).json({
    statusCode: status,
    success: false,
    message: err.response?.data?.message || err.message || "Failed to update delivered status",
    data: null,
  });
  }
};





// src/controllers/admin.controller.js
export const getAuditLogs = (async (req, res) => {
  const logs = await db.AuditLog.findAll({
    order: [["createdAt", "DESC"]],
    limit: req.query.limit || 20,
    offset: req.query.offset || 0,
  });

  return res.json(new ApiResponse(200, logs, "Audit logs fetched"));
});
//creating the verificarion status so user can approve or reject the agent request 
  export const putagentstatus = async (req, res) => {
  try {
    const { agentId } = req.params; // Admin provides the agent ID
    const { verification_status } = req.body; // Pass status in body

    if (!agentId || !verification_status) {
      return res.status(400).json({
        statusCode: 400,
        data: {},
        message: "agentId and verification_status are required",
        success: false
      });
    }

    // Normalize status
    const normalizedStatus =
      verification_status.trim().charAt(0).toUpperCase() + verification_status.trim().slice(1).toLowerCase();

    if (!["Approved", "Rejected", "Pending"].includes(normalizedStatus)) {
      return res.status(400).json({
        statusCode: 400,
        data: {},
        message: "Invalid verification_status value. Allowed: Approved, Rejected, Pending",
        success: false
      });
    }

    // Call Agent Service API
    const agentServiceUrl = `${process.env.AGENT_SERVICE_URL}/api`; // existing PUT route

    const response = await axios.put(
      agentServiceUrl,
      {
        agentId,
        verification_status: normalizedStatus
      },
      {
        headers: {
          Authorization: req.headers.authorization, // forward admin token
        },
      }
    );

    return res.status(200).json({
      statusCode: 200,
      data: response.data.data,
      message: `Agent verification_status updated to ${normalizedStatus}`,
      success: true
    });

  } catch (error) {
    console.error("Error updating agent verification_status:", error.response?.status, error.response?.data || error.message);

    return res.status(error.response?.status || 500).json({
      statusCode: 500,
      data: {},
      message: error.response?.data?.message || "Failed to update agent verification_status",
      success: false
    });
  }
};