import bookingService from "../services/booking.service.js";
import { successResponse, errorResponse } from "../utils/apiresponse.js";
import { Booking } from "../db/models.js";
import { getBookingDetailsServices } from "../services/bookingdetails.service.js";
import { createPaymentService } from "../services/booking.service.js";
import { Op } from "sequelize";
import { logAudit } from "../utils/logaudit.js";
import {addAdminRemarkService} from "../services/booking.service.js";
import axios from "axios";
import saleCurrencyService from "../services/salebooking.service.js";
import {saveBookingDeclarations,saveDeliveryDetails,saveReceivingMethod} from "../services/salebooking.service.js";
import { sendBookingEmailAgent , sendSellBookingEmail} from "../utils/email.helper.js";
import jwt from "jsonwebtoken";
// export async function processBookingStepController(req, res, next) {
//   try {
//     const data = req.body;
//     const reqUser = req.user; // from auth middleware
//     const result = await bookingService.processBookingStep(data, reqUser);
//     return successResponse(res,"Booking saved successfully",{});
//   } catch (err) {
//     next(err);
//   }
// }

export async function processBookingStepController(req, res, next) {
  try {
    const data = req.body;
    //const reqUser = req.user; // extracted from token by auth middleware

    const reqUser = {
      ...req.user, // All properties decoded from JWT by auth middleware
      token: req.headers.authorization && req.headers.authorization.startsWith("Bearer ")
        ? req.headers.authorization.split(" ")[1]
        : undefined
    };

    // ✅ Normalize role for consistent logic
    const role = reqUser.role ? reqUser.role.toUpperCase() : null;
    const isAgent = role === "AGENT";
    const isUser = role === "USER";

    // ✅ STEP 1: Check agent verification status before processing booking
    if (isAgent) {
      const response = await axios.get(
        `${process.env.AGENT_SERVICE_URL}/api/agent/rates/verification-status`,
        {
          headers: { Authorization: `Bearer ${reqUser.token}` },
        }
      );

      const { verification_status } = response.data?.data || {};

      if (!verification_status) {
        return res.status(404).json({
          success: false,
          message: "Unable to verify agent status. Please contact support.",
        });
      }

      // ❌ Block agent if not approved
      if (verification_status !== "Approved") {
        return res.status(403).json({
          success: false,
          message:
            "Your Account verification is still in progress. Please wait until your account is approved before creating bookings.",
        });
      }
    }



    // Pass data and user info to service
    const result = await bookingService.processBookingStep(data, reqUser);

    // Log audit just before responding
    await logAudit({
      userId: reqUser.id,
      userName: reqUser.name,
      userType: reqUser.role,
      activity: "Booking Created by " + (reqUser.role || "Unknown"),

    });

    // Return bookingId and bookingRef in response
    return successResponse(res, "Booking saved successfully", {
      bookingId: result.bookingId,
      bookingRef: result.bookingRef,
    });

  } catch (err) {
    next(err);
  }
}

export const calculateForexAmount = async (req, res, next) => {
  try {
    const { currencyFrom, currencyTo, orderType, amountInINR } = req.body;

    if (!currencyFrom || !currencyTo || !orderType || !amountInINR) {
      return errorResponse(res, "currencyFrom, currencyTo, orderType, and amountInINR are required", 400);
    }

    // Get rate and market rate
    const { rate, marketRate } = await bookingService.getRate(currencyFrom, currencyTo, orderType);

    let forexAmount;

    if (orderType === "BUY") {
      forexAmount = Number(amountInINR) * rate;
    } else if (orderType === "SELL") {
      forexAmount = Number(amountInINR) * rate;
    } else {
      return errorResponse(res, "Invalid orderType. Must be BUY or SELL", 400);
    }

    return successResponse(res, "Forex amount calculated successfully", {
      rate,
      marketRate,
      forexAmount: Number(forexAmount.toFixed(2))
    });
  } catch (error) {
    return errorResponse(res, error.message || "Failed to calculate forex amount", 500);
  }
};

export async function reviewBookingController(req, res, next) {
  try {
    const { bookingRef } = req.params;
    const reviewData = await bookingService.reviewBooking(bookingRef);
    return successResponse(res, "Booking review fetched successfully", reviewData);
  } catch (error) {
    next(error);
  }
}



export const confirmBooking = async (req, res) => {
  try {
    const booking = await bookingService.confirmBooking(req.params.bookingRef);
    return successResponse(res, "Booking confirmed", booking);
  } catch (err) {
    return errorResponse(res, err.message, 400);
  }
};

export const listBookings = async (req, res) => {
  try {
    const data = await bookingService.list(req.query);
    return successResponse(res, "Bookings fetched", data);
  } catch (err) {
    return errorResponse(res, err.message, 400);
  }
};

// export const listAgentBookings = async (req, res) => {
//   try {
//     const { sub } = req.user;
//     const data = await bookingService.listAgentBookings({ agentId: sub, ...req.query });
//     return successResponse(res, "Agent bookings fetched", data);
//   } catch (err) {
//     return errorResponse(res, err.message, 400);
//   }
// };

export const listAgentBookings = async (req, res) => {
  try {
    const { agentId, startDate, endDate, page = 1, limit = 100 } = req.query;

    if (!agentId) return res.status(400).json({ success: false, message: "agentId is required" });

    const data = await bookingService.listAgentBookings({ agentId, startDate, endDate, page, limit });

    return res.status(200).json({ success: true, data });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const getAgentBookingSummary = async (req, res, next) => {
  try {
    const { agentId } = req.params;
    const validStatuses = ["CONFIRMED", "DOCUMENTS_UPLOADED", "APPROVED", "DELIVERED"];

    const totalBookings = await Booking.count({
      where: {
        agentId,
        status: { [Op.in]: validStatuses }
      }
    });

    const totalCommission = await Booking.sum("agentCommission", {
      where: {
        agentId,
        status: { [Op.in]: validStatuses }
      }
    });

    res.json({
      statusCode: 200,
      data: { totalBookings, totalCommission },
      message: "Booking summary fetched",
      success: true
    });
  } catch (error) {
    next(error);
  }
};

export const getUserBookingSummary = async (req, res, next) => {
  try {
    const { userId } = req.params;

    // Count total bookings made by this user
    const totalBookings = await Booking.count({ where: { userId } });

    // Find the most recently updated booking for this user
    const latestBooking = await Booking.findOne({
      where: { userId },
      order: [["updatedAt", "DESC"]], // order by last update
      attributes: ["updatedAt"], // only fetch the timestamp
    });

    const lastUpdated = latestBooking ? latestBooking.updatedAt : null;

    res.json({
      statusCode: 200,
      data: {
        totalBookings,
        lastUpdated,
      },
      message: "User booking summary fetched successfully",
      success: true,
    });
  } catch (error) {
    next(error);
  }
};


export const getBookingDetailsControllerr = async (req, res) => {
  try {
    const { bookingRef } = req.params;
    const token = req.headers.authorization;

    const result = await getBookingDetailsServices(bookingRef, { token });

    if (!result.success) {
      return res.status(404).json(result);
    }

    return res.status(200).json(result);
  } catch (error) {
    console.error("Controller error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};


export async function createPaymentController(req, res, next) {
  try {
    const { bookingRef, transactionId, paymentDate, method } = req.body;
    // Check agent role from token
    const role = req.user && req.user.role
      ? req.user.role.toUpperCase()
      : "";

    if (role !== "AGENT") {
      return errorResponse(res, "Only agents can make payments", 403);
    }

    if (!bookingRef || !transactionId || !paymentDate || !method) {
      return errorResponse(res, "bookingRef, transactionId, paymentDate, and method are required", 400);
    }

    const payment = await createPaymentService({
      bookingRef,
      transactionId,
      paymentDate,
      method,
    });

    await logAudit({
      userId: req.user.id,
      userName: req.user.name,
      userType: role,
      activity: "Agent done payment"
      // entity/entityId omitted as requested
    });

    return successResponse(res, "Agent payment created successfully", payment);
  } catch (err) {
    next(err);
  }
}

export  const addAdminRemark = async (req, res) => {
  try {
    const { bookingRef } = req.params;
    const { adminRemark } = req.body;

    const updatedBooking = await addAdminRemarkService(
      bookingRef,
      adminRemark
    );

    return res.status(200).json({
      statusCodes: 200,
      success: true,
      message: "Admin remark added successfully",
      data: {
        //id: updatedBooking.bookingRef,
        bookingRef: updatedBooking.bookingRef,
        adminRemark: updatedBooking.adminRemark,
        updatedAt: updatedBooking.updatedAt,
      },
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      statusCodes: error.statusCode || 500,
      success: false,
      message: error.message || "Failed to add admin remark",
    });
  }
};

export const processSaleCurrency = async (req, res) => {
  try {
    const result = await saleCurrencyService.processSaleStep(
      req.body,
      req.user
    );

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (err) {
    return res.status(err.status || 500).json({
      success: false,
      message: err.message,
    });
  }
};

export const saveDeclarations = async (req, res) => {
  try {
    const result = await saveBookingDeclarations(req.body);

    return res.status(200).json({
      success: true,
      message: "Declarations saved successfully",
      data: result,
    });
  } catch (err) {
    return res.status(err.status || 500).json({
      success: false,
      message: err.message,
    });
  }
};


export const addDeliveryDetails = async (req, res) => {
  try {
    const result = await saveDeliveryDetails(req.body);

    return res.status(200).json({
      success: true,
      message: "Delivery details saved successfully",
      data: result,
    });
  } catch (err) {
    return res.status(err.status || 500).json({
      success: false,
      message: err.message,
    });
  }
};

export const addReceivingMethod = async (req, res) => {
  try {
    const result = await saveReceivingMethod(req.body);

    return res.status(200).json({
      success: true,
      message: "Receiving method saved and booking confirmed",
      data: result,
    });
  } catch (err) {
    return res.status(err.status || 500).json({
      success: false,
      message: err.message,
    });
  }
};



export const triggerBookingEmail = async (req, res) => {
  try {
    const { bookingRef } = req.body;

    if (!bookingRef) {
      return res.status(400).json({
        success: false,
        message: "bookingRef is required",
      });
    }

    // optional: pass token if needed for user service
    const context = {
      token: req.headers.authorization || "",
    };

    // 🔥 Call your already built helper
    const result = await sendBookingEmailAgent(
      bookingRef,
      null, // transactionId (optional)
      context
    );

    return res.status(200).json({
      success: true,
      message: "Email triggered successfully",
      data: result,
    });

  } catch (error) {
    console.error("❌ triggerBookingEmail error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const triggerSellBookingConfirmationEmail = async (req, res) => {
  const { bookingRef } = req.params;
  const { transactionId } = req.body || {};

  // 🔐 Extract token
  const authHeader = req.headers.authorization || "";
  const rawToken = authHeader.startsWith("Bearer ")
    ? authHeader.split(" ")[1]
    : authHeader;

  // 🔓 Decode token
  let decoded = {};
  try {
    decoded = jwt.decode(rawToken);
  } catch (err) {
    console.error("Token decode failed:", err.message);
  }

  // ✅ Context for service
  const context = {
    token: rawToken,
    sub: decoded?.sub,
    role: decoded?.role,
  };

  console.log("=".repeat(80));
  console.log("🎯 SELL EMAIL CONTROLLER");
  console.log("bookingRef:", bookingRef);
  console.log("transactionId:", transactionId);
  console.log("token present:", !!rawToken);
  console.log("decoded.sub:", decoded?.sub);
  console.log("=".repeat(80));

  // ❗ Validate
  if (!bookingRef) {
    return res.status(400).json({
      success: false,
      message: "bookingRef param is required",
    });
  }

  try {
    // 🔍 Fetch booking
    const booking = await Booking.findOne({ where: { bookingRef } });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: `Booking not found: ${bookingRef}`,
      });
    }

    // 🚫 Only SELL allowed
    if ((booking.orderType || "").toUpperCase() !== "SELL") {
      return res.status(400).json({
        success: false,
        message: "This endpoint only supports SELL bookings",
      });
    }

    console.log("booking.userId:", booking.userId);
    console.log("token.sub:", decoded?.sub);

    // 🚀 CALL HELPER (USER FLOW ONLY)
    const result = await sendSellBookingEmail(
      bookingRef,
      transactionId,
      context
    );

    if (!result) {
      return res.status(422).json({
        success: false,
        message:
          "Email could not be sent — missing data or validation failed",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Booking confirmation email sent successfully",
      data: {
        bookingRef,
        transactionId: transactionId || null,
        userEmailSent: result.userEmailSent,
        adminEmailSent: result.adminEmailSent,
        userMessageId: result.userMessageId || null,
        adminMessageId: result.adminMessageId || null,
      },
    });
  } catch (err) {
    console.error("❌ SELL EMAIL CONTROLLER ERROR:", err.message);
    console.error(err.stack);

    return res.status(500).json({
      success: false,
      message: "Internal server error while sending booking confirmation email",
      ...(process.env.NODE_ENV === "development" && {
        error: err.message,
      }),
    });
  }
};

// import bookingService from "../services/booking.service.js";
// import { successResponse, errorResponse } from "../utils/apiResponse.js";
// import { Booking,Payment } from "../db/models.js";  // adjust the path


// export const listBookings = async (req, res, next) => {
//   try {
//     const data = await bookingService.list(req.query);
//     return successResponse(res, "Bookings fetched", data);
//   } catch (e) {
//     return errorResponse(res, e.message || "Failed to fetch bookings");
//   }
// };






// export const initiateBooking = async (req, res, next) => {
//   try {
//     const { serviceType } = req.body;

//     if (!serviceType) {
//       return errorResponse(res, "serviceType is required", 400);
//     }

//     const { role, sub } = req.user; // full JWT payload
//     let agent = null;
//     let userId = null;

//     if (role === "AGENT") {
//       agent = { id: sub };
//     } else if (role === "USER") {
//       userId = sub;
//     } else {
//       return errorResponse(res, "Invalid role for booking", 400);
//     }

//     const booking = await bookingService.initiate({
//       serviceType,
//       agent,
//       userId,
//     });

//     //--added--
//     // Fetch associated payment for this booking
//     const payment = await Payment.findOne({ where: { bookingId: booking.id } });

//     const filteredBooking = {
//       id: booking.id,
//       serviceType: booking.serviceType,
//       status: booking.status,
//       // payment: payment ? {
//       //   id: payment.id,
//       //   status: payment.paymentStatus,
//       //   amount: payment.amount,
//       //   product: payment.product
//       // } : null
//     };
//     //--added--


//     // ✅ Only pick required fields
//     // const filteredBooking = {
//     //   id: booking.id,
//     //   serviceType: booking.serviceType,
//     //   status: booking.status,
//     // };

//     return successResponse(res, "Booking initiated", filteredBooking, 201);
//   } catch (e) {
//     return errorResponse(res, e.message || "Failed to initiate booking", 500);
//   }
// };



// // ===== Exchange Currency (BUY) =====
// export const fillExchangeCurrencyBuy = async (req, res, next) => {
//   try {
//     const booking = await bookingService.fillExchangeCurrency(req.params.id, {
//       ...req.body,
//       orderType: "BUY"
//     },
//       req.user
//     );
//     return successResponse(res, "Buy Exchange Currency details saved", booking);
//   } catch (e) {
//     return errorResponse(res, e.message || "Failed to save buy exchange currency");
//   }
// };

// // ===== Exchange Currency (SELL) =====
// export const fillExchangeCurrencySell = async (req, res, next) => {
//   try {
//     const booking = await bookingService.fillExchangeCurrency(req.params.id, {
//       ...req.body,
//       orderType: "SELL"
//     },
//       req.user
//     );
//     return successResponse(res, "Sell Exchange Currency details saved", booking);
//   } catch (e) {
//     return errorResponse(res, e.message || "Failed to save sell exchange currency");
//   }
// };
// export const fillTransferMoneyAbroad = async (req, res, next) => {
//   try {
//     const booking = await bookingService.fillTransferMoneyAbroad(req.params.id, {
//       ...req.body,
//     });

//     return successResponse(
//       res,
//       "Transfer Money Abroad details saved successfully",
//       booking
//     );
//   } catch (e) {
//     return errorResponse(
//       res,
//       e.message || "Failed to save transfer money abroad"
//     );
//   }
// };


// export const addOrderDetails = async (req, res, next) => {
//   try {
//     const booking = await bookingService.addOrderDetails(req.params.id, req.body);
//     return successResponse(res, "Order details saved", booking);
//   } catch (e) {
//     return errorResponse(res, e.message || "Failed to save order details");
//   }
// };

// export const addTravelDetails = async (req, res, next) => {
//   try {
//     const booking = await bookingService.addTravelDetails(req.params.id, req.body);
//     return successResponse(res, "Travel details saved", booking);
//   } catch (e) {
//     return errorResponse(res, e.message || "Failed to save travel details");
//   }
// };

// export const markTravellerStage = async (req, res, next) => {
//   try {
//     const booking = await bookingService.markTravellerStage(req.params.id);
//     return successResponse(res, "Traveller stage marked", booking);
//   } catch (e) {
//     return errorResponse(res, e.message || "Failed to mark traveller stage");
//   }
// };

// export const getReview = async (req, res, next) => {
//   try {
//     const booking = await bookingService.getReview(req.params.id);
//     return successResponse(res, "Review data", booking);
//   } catch (e) {
//     return errorResponse(res, e.message || "Failed to fetch review");
//   }
// };

// export const markReviewed = async (req, res, next) => {
//   try {
//     const booking = await bookingService.markReviewed(req.params.id);
//     return successResponse(res, "Marked as REVIEWED", booking);
//   } catch (e) {
//     return errorResponse(res, e.message || "Failed to mark as reviewed");
//   }
// };

// export const confirmBooking = async (req, res, next) => {
//   try {
//     const booking = await bookingService.confirm(req.params.id);
//     return successResponse(res, "Booking confirmed", booking);
//   } catch (e) {
//     return errorResponse(res, e.message || "Failed to confirm booking");
//   }
// };



