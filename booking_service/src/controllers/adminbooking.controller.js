
import { Booking ,Doc,Charges} from "../db/models.js";
import { Op } from "sequelize";
import axios from "axios";
import moment from "moment";
import { successResponse, errorResponse } from "../utils/apiresponse.js";

const userServiceUrl = process.env.USER_SERVICE_URL;


export async function getAllBookingsController(req, res, next) {
  try {
    const {
      startDate,
      endDate,
      status,
      serviceType,
      product,
      search,
      page = 1,
      limit = 5,
      sortBy = "createdAt",
      sortDir = "DESC",
      bookingType = "all",
    } = req.query;

    const where = {};

    // Date filter
    if (startDate && endDate) {
      where.createdAt = { [Op.between]: [new Date(startDate), new Date(endDate)] };
    }

    if (status) where.status = status;
    if (serviceType) where.serviceType = serviceType;
    if (product) where.product = product;

    if (search) {
      where[Op.or] = [
        { bookingRef: { [Op.iLike]: `%${search}%` } },
        { agentRef: { [Op.iLike]: `%${search}%` } },
      ];
    }

    // Booking type filter
    const type = bookingType.toLowerCase();
    if (type === "agent") {
      where.agentId = { [Op.ne]: null };
    } else if (type === "user") {
      where.userId = { [Op.ne]: null };
    }

    const offset = (page - 1) * limit;

    const { rows, count } = await Booking.findAndCountAll({
      where,
      order: [[sortBy, sortDir]],
      limit: Number(limit),
      offset: Number(offset),
    });

    const bookings = await Promise.all(
      rows.map(async (booking) => {
        let actorId;
        if (type === "agent") actorId = booking.agentId;
        else if (type === "user") actorId = booking.userId;
        else actorId = booking.userId || booking.agentId;

        let customerName = "N/A";
        let mobile = "N/A";
        let email = "N/A";

        if (actorId) {
          try {
            const response = await axios.get(
              `${userServiceUrl}/api/v1/admin/user/${actorId}`,
              { headers: { Authorization: req.headers.authorization } }
            );

            if (response.data?.success && response.data?.data) {
              const user = response.data.data.personalDetails;
              customerName = user.fullName || "N/A";
              mobile = user.phoneNumber || "N/A";
              email = user.email || "N/A";
            }
          } catch (err) {
            console.warn(`Error fetching user/agent ${actorId}:`, err.message);
          }
        }

        return {
          bookingId: booking.bookingRef,
          customerName,
          mobile,
          email,
          product: booking.product,
          currencyPair:
            booking.currencyFrom && booking.currencyTo
              ? `${booking.currencyFrom}/${booking.currencyTo}`
              : "N/A",
          forexAmount: booking.forexAmount,
          amountInINR: booking.amountInINR,
          rate: booking.rate,
          serviceType: booking.orderType,
          date: booking.createdAt,
          status: booking.status,
        };
      })
    );

    const totalPages = Math.ceil(count / limit);

    return successResponse(res, "All bookings fetched successfully", {
      bookings,
      pagination: { page: Number(page), limit: Number(limit), total: count, totalPages },
    });
  } catch (err) {
    next(err);
  }
}

// export async function getAllBookingsController(req, res, next) {
//   try {
//     //console.log("Decoded user:", req.user);

//     // ✅ Only Admins can access
//     if (!req.user || req.user.role?.toUpperCase() !== "ADMIN") {
//       return res.status(403).json({
//         success: false,
//         message: "Access denied. Only admins can view all bookings.",
//       });
//     }

//     const {
//       startDate,
//       endDate,
//       status,
//       serviceType,
//       product,
//       search,
//       page = 1,
//       limit = 5,
//       sortBy = "createdAt",
//       sortDir = "ASC",
//     } = req.query;

//     const where = {};

//     if (startDate && endDate) {
//       where.createdAt = { [Op.between]: [new Date(startDate), new Date(endDate)] };
//     }

//     if (status) where.status = status;
//     if (serviceType) where.serviceType = serviceType;
//     if (product) where.product = product;

//     if (search) {
//       where[Op.or] = [
//         { bookingRef: { [Op.iLike]: `%${search}%` } },
//         { agentRef: { [Op.iLike]: `%${search}%` } },
//       ];
//     }

//     const offset = (page - 1) * limit;

//     const { rows, count } = await Booking.findAndCountAll({
//       where,
//       //include: [{ model: Traveller, as: "traveller" }],
//       order: [[sortBy, sortDir]],
//       limit: Number(limit),
//       offset: Number(offset),
//     });

//     const bookings = await Promise.all(
//       rows.map(async (booking) => {
//         let actorId = booking.userId || booking.agentId; // 👈 use ID saved in booking

//         let customerName = "N/A";
//         let mobile = "N/A";
//         let email = "N/A";

//         if (actorId) {
//       console.log("actorId:", actorId);
//       try {
//         const response = await axios.get(`${userServiceUrl}/api/v1/admin/users/${actorId}`, {
//           headers: { Authorization: req.headers.authorization },
//         });

//        // console.log("User service response:", JSON.stringify(response.data, null, 2));

//         if (response.data?.success && response.data?.data) {
//           const user = response.data.data.personalDetails;
//           customerName = user.fullName || "N/A";
//           mobile = user.phoneNumber || "N/A";
//           email = user.email || "N/A";
//         } else {
//           console.warn(`User not found for ID: ${actorId}`);
//         }
//       } catch (err) {
//         if (err.response?.status === 404) {
//           console.warn(`No user/agent found for booking actorId: ${actorId}`);
//         } else {
//           console.error(`Error fetching user/agent ${actorId}:`, err.message);
//         }
//       }
//     }

//         return {
//           bookingId: booking.bookingRef,
//           customerName,
//           mobile,
//           email,
//           product: booking.product,
//           currencyPair: booking.currencyFrom && booking.currencyTo
//             ? `${booking.currencyFrom}/${booking.currencyTo}`
//             : "N/A",
//           forexAmount: booking.forexAmount,
//           amount: booking.amountInINR,
//           rate: booking.rate,
//           serviceType: booking.orderType,
//           date: booking.createdAt,
//           status: booking.status,
//           // agentId: booking.agentId,
//           // agentRef: booking.agentRef,
//           // confirmedAt: booking.confirmedAt,
//           // deliveredAt: booking.deliveredAt,
//           // rejectedAt: booking.rejectedAt,
//         };
//       })
//     );


//     const totalPages = Math.ceil(count / limit);

//     return successResponse(res, "All bookings fetched successfully", {
//       bookings,
//       pagination: { page: Number(page), limit: Number(limit), total: count, totalPages },
//     });
//   } catch (err) {
//     next(err);
//   }
// }

/**
 * ✅ Confirm Booking
 */
// export const getTotalPaymentsCollected = async (req, res) => {
//   try {
//     const { startDate, endDate } = req.query;

//     // Default to current month if not provided
//     const start = startDate ? moment(startDate).startOf("day") : moment().startOf("month");
//     const end = endDate ? moment(endDate).endOf("day") : moment().endOf("month");

//     console.log(`📅 Calculating payments from ${start.toISOString()} to ${end.toISOString()}`);

//     // ✅ Use Sequelize aggregation for better performance
//     const result = await Booking.findOne({
//       attributes: [
//         [
//           Booking.sequelize.fn(
//             "COALESCE",
//             Booking.sequelize.fn("SUM", Booking.sequelize.col("grandTotal")),
//             0
//           ),
//           "paymentsCollected",
//         ],
//       ],
//       where: {
//         status: "PAYMENT_COMPLETED",
//         createdAt: {
//           [Op.between]: [start.toDate(), end.toDate()],
//         },
//       },
//       raw: true,
//     });

//     const paymentsCollected = Number(result?.paymentsCollected || 0);

//     return res.status(200).json({
//       success: true,
//       message: "Total payments collected fetched successfully",
//       data: {
//         paymentsCollected,
//         startDate: start.format("YYYY-MM-DD"),
//         endDate: end.format("YYYY-MM-DD"),
//       },
//     });
//   } catch (error) {
//     console.error("🔥 Error fetching total payments:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Failed to fetch total payments collected",
//       error: error.message,
//     });
//   }
// };


export const getTotalPaymentsCollected = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    // Default to current month if not provided
    const start = startDate ? moment(startDate).startOf("day") : moment().startOf("month");
    const end = endDate ? moment(endDate).endOf("day") : moment().endOf("month");

    //console.log(📅 Calculating payments from ${start.toISOString()} to ${end.toISOString()});

    // ✅ Allowed statuses for summing payments
    const validStatuses = [
      "APPROVED",
      "DOCUMENTS_UPLOADED",
      "CONFIRMED",
      "DELIVERED",
    ];

    // ✅ Use Sequelize aggregation
    const result = await Booking.findOne({
      attributes: [
        [
          Booking.sequelize.fn(
            "COALESCE",
            Booking.sequelize.fn("SUM", Booking.sequelize.col("grandTotal")),
            0
          ),
          "paymentsCollected",
        ],
      ],
      where: {
        status: {
          [Op.in]: validStatuses, // <-- ✅ multiple statuses allowed
        },
        createdAt: {
          [Op.between]: [start.toDate(), end.toDate()],
        },
      },
      raw: true,
    });

    const paymentsCollected = Number(result?.paymentsCollected || 0);

    return res.status(200).json({
      success: true,
      message: "Total payments collected fetched successfully",
      data: {
        paymentsCollected,
        startDate: start.format("YYYY-MM-DD"),
        endDate: end.format("YYYY-MM-DD"),
      },
    });
  } catch (error) {
    console.error("🔥 Error fetching total payments:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch total payments collected",
      error: error.message,
    });
  }
};


export async function confirmBookingController(req, res, next) {
  try {



    const { bookingId } = req.params;

    const booking = await Booking.findOne({ where: { bookingRef: bookingId } });
    if (!booking) return errorResponse(res, "Booking not found", 404);

    if (booking.status === "APPROVED")
      return errorResponse(res, "Booking already CONFIRMED", 400);

    booking.status = "APPROVED";
    booking.confirmedAt = new Date();
    await booking.save();

    return successResponse(res, "Booking confirmed successfully", {
      bookingId: booking.bookingRef,
      status: booking.status,
      confirmedAt: booking.confirmedAt,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * ✅ Mark Delivered
 */
export async function markDeliveredController(req, res, next) {
  try {
    const { bookingId } = req.params;

    const booking = await Booking.findOne({ where: { bookingRef: bookingId } });
    if (!booking) return errorResponse(res, "Booking not found", 404);

    if (booking.status !== "APPROVED") {
      return errorResponse(res, "Booking must be APPROVED before marking as DELIVERED", 400);
    }

    if (booking.deliveryStatus === "delivered") {
      return successResponse(res, "Booking already delivered", {
        bookingRef: booking.bookingRef,
        deliveryStatus: booking.deliveryStatus,
        deliveredAt: booking.deliveredAt,
      });
    }

    booking.deliveryStatus = "delivered";
    booking.status="DELIVERED";
    booking.deliveredAt = new Date();
    await booking.save();

    return successResponse(res, "Booking marked as delivered", {
      bookingRef: booking.bookingRef,
      deliveryStatus: booking.deliveryStatus,
      status:booking.status,
      deliveredAt: booking.deliveredAt,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * ✅ Reject Booking
 */
export async function rejectBookingController(req, res, next) {
  try {
    const { bookingId } = req.params;

    const booking = await Booking.findOne({ where: { bookingRef: bookingId } });
    if (!booking) return errorResponse(res, "Booking not found", 404);

    booking.status = "REJECTED";
    booking.rejectedAt = new Date();
    await booking.save();

    return successResponse(res, "Booking rejected successfully", {
      bookingId: booking.bookingRef,
      status: booking.status,
      rejectedAt: booking.rejectedAt,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * ✅ Mark Pending
 */
export async function pendingBookingController(req, res, next) {
  try {
    const { bookingId } = req.params;

    const booking = await Booking.findOne({ where: { bookingRef: bookingId } });
    if (!booking) return errorResponse(res, "Booking not found", 404);

    booking.status = "PENDING";
    await booking.save();

    return successResponse(res, "Booking marked as pending", {
      bookingId: booking.bookingRef,
      status: booking.status,
    });
  } catch (err) {
    next(err);
  }
}


//Getting User Bookings by ID

export async function getUserBookingss(req, res) {
  const { userId } = req.params;
  const { status, startDate, endDate, page = 1, limit = 10 } = req.query;

  if (!userId) {
    return res.status(400).json({ success: false, message: "userId is required" });
  }

  try {
    // Build where condition
    const whereCondition = { userId };
    if (status) whereCondition.status = status;
    if (startDate || endDate) {
      whereCondition.createdAt = {};
      if (startDate) whereCondition.createdAt[Op.gte] = new Date(startDate);
      if (endDate) whereCondition.createdAt[Op.lte] = new Date(endDate);
    }

    const offset = (parseInt(page) - 1) * parseInt(limit);

    // Fetch bookings with total count
    const { rows: bookings, count: totalBookings } = await Booking.findAndCountAll({
      where: whereCondition,
      order: [["createdAt", "DESC"]],
      offset,
      limit: parseInt(limit),
      attributes: [
        "bookingRef",
        "product",
        "currencyFrom",
        "currencyTo",
        "forexAmount",
        "amountInINR",
        "commissionEarned",
        "rate",
        "serviceType",
        "status",
        ["createdAt", "date"],
        "travellerName"
      ]
    });

    // Fetch user email & phone
    let userData = { email: "NA", phone: "NA" };
    try {
      const userResponse = await axios.get(
        `${userServiceUrl}/api/v1/admin/users/${userId}` || 
        `http://localhost:8080/api/v1/admin/users/${userId}`
      );
      const user = userResponse.data?.data;
      if (user && user.personalDetails) {
        userData = {
          fullName:user.personalDetails.fullName,
          email: user.personalDetails.email || "test@example.com",
          phone: user.personalDetails.phoneNumber || "9999999999",
        };
      }
    } catch (err) {
      console.warn("Failed to fetch user info:", err.message);
    }

    // Map bookings
    // const result = bookings.map(b => ({
    //   bookingRef: b.bookingRef,
    //   product: b.product,
    //   currencyPair: `${b.currencyFrom || "NA"}/${b.currencyTo || "NA"}`,
    //   forexAmount: b.forexAmount,
    //   amount: b.amountInINR,
    //   commission: b.commissionEarned,
    //   rate: b.rate,
    //   serviceType: b.serviceType,
    //   date: b.get("date") ? b.get("date").toISOString().slice(0, 10) : null,
    //   status: b.status,
    //   userName: userData.fullName || "NA",
    //   userEmail: userData.email,
    //   userPhone: userData.phone
    // }));
    const result = bookings.map(b => {
      const forexAmt = parseFloat(b.forexAmount) || 0;
      const margin = parseFloat(b.commissionEarned) || 0;
      const actualCommission = (forexAmt * margin).toFixed(2);

      return {
        bookingRef: b.bookingRef,
        product: b.product,
        currencyPair: `${b.currencyFrom || "NA"}/${b.currencyTo || "NA"}`,
        forexAmount: forexAmt,
        amount: b.amountInINR,
        commissionEarned: actualCommission, // ✅ actual commission value
        rate: b.rate,
        serviceType: b.serviceType,
        date: b.get("date") ? b.get("date").toISOString().slice(0, 10) : null,
        status: b.status,
        travellerName:b.travellerName,
        userName: b.userName || userData.fullName || "N/A",
        userEmail: userData.email,
        userPhone: userData.phone,
      };
    });

    const totalPages = Math.ceil(totalBookings / parseInt(limit));

    return res.status(200).json({
      success: true,
      message: "Bookings fetched successfully",
      data: result,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        totalBookings,
        totalPages,
      },
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: "Error fetching bookings" });
  }
}


 // optional, only if you store document statuses


 export async function getUserBookingsUser(req, res) {
  const { userId } = req.params;
  const { status, startDate, endDate, page = 1, limit = 10 } = req.query;

  if (!userId) {
    return res.status(400).json({
      success: false,
      message: "userId is required",
    });
  }

  try {
    // 🔹 Build filters
    const whereCondition = { userId };
    if (status) whereCondition.status = status;

    if (startDate || endDate) {
      whereCondition.createdAt = {};
      if (startDate) whereCondition.createdAt[Op.gte] = new Date(startDate);
      if (endDate) whereCondition.createdAt[Op.lte] = new Date(endDate);
    }

    const offset = (parseInt(page) - 1) * parseInt(limit);

    // Add any needed fields for calculations!
    const { rows: bookings, count: totalBookings } = await Booking.findAndCountAll({
      where: whereCondition,
      order: [["createdAt", "DESC"]],
      offset,
      limit: parseInt(limit),
      attributes: [
        "bookingRef",
        "orderType",
        "product",
        "forexAmount",
        "currencyTo",
        "rate",
        "serviceCharge",
        "grandTotal",
        "tcs",
        "gst",
        "deliveryCharge",
        "serviceCharge",
        "status",
        "createdAt",
        "amountInINR",
        "deliveryMode"
      ],
    });

    // 🔹 Map bookings
    const result = await Promise.all(
      bookings.map(async (b) => {
        // Review-like logic for charges and breakdown
        // const total = parseFloat(b.amountInINR) || 0;
        // const serviceCharge = b.serviceCharge !== undefined 
        //   ? parseFloat(b.serviceCharge) 
        //   : 500;
        // const deliveryCharge = b.deliveryMode === "DOOR_DELIVERY"
        //   ? 200
        //   : 0;
        // const gst = total > 0
        //   ? (total * 0.18).toFixed(2)
        //   : "0.00";
        // const grandTotal = (total + parseFloat(gst) + serviceCharge + deliveryCharge).toFixed(2);

        let documentStatus = "PENDING";
        try {
  const docs = await Doc.findAll({
    where: { bookingRef: b.bookingRef },
    attributes: ["status"],
    raw: true
  });

  if (docs.length === 0) {
    documentStatus = "PENDING";
  } else {
    const statuses = docs.map(d => d.status);

    if (statuses.includes("REJECTED")) {
      documentStatus = "REJECTED";
    } 
    else if (statuses.every(s => s === "APPROVED")) {
      documentStatus = "APPROVED";
    } 
    else {
      documentStatus = "PENDING";
    }
  }

} catch {
  documentStatus = "PENDING";
}

        return {
          bookingId: b.bookingRef || "NA",
          orderType: b.orderType || "N/A",
          product: b.product || "NA",
          forexQuantity: parseFloat(b.forexAmount) || 0,
          currency: b.currencyTo || "NA",
          exchangeRate: parseFloat(b.rate) || 0,
          gst: b.gst || 0,
          tcs: b.tcs || 0,
          serviceCharge: b.serviceCharge || 0,
          deliveryCharges: b.deliveryCharge|| 0,
          grandTotal: b.grandTotal,
          discount: parseFloat(b.discount) || 0,
          status: b.status || "NA",
          documentStatus,
          bookingDate: b.createdAt
            ? new Date(b.createdAt).toISOString().split("T")[0]
            : "NA"
        };
      })
    );

    const totalPages = Math.ceil(totalBookings / parseInt(limit));

    return res.status(200).json({
      success: true,
      message: "User bookings fetched successfully",
      data: result,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        totalBookings,
        totalPages,
      },
    });
  } catch (err) {
    console.error("❌ Error fetching user bookings:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}

// src/controllers/charges.controller.js


export const upsertCharges = async (req, res) => {
  try {
    const { serviceCharge, deliveryCharge } = req.body;

    // 1️⃣ Validation
    if (serviceCharge === undefined || deliveryCharge === undefined) {
      return res.status(400).json({
        statusCodes: 400,
        success: false,
        message: "serviceCharge and deliveryCharge are required",
      });
    }

    // 2️⃣ Find existing single row (id = 1)
    let charges = await Charges.findOne({ where: { id: 1 } });

    if (charges) {
      // 🔁 Update existing
      charges.serviceCharge = serviceCharge;
      charges.deliveryCharge = deliveryCharge;
      await charges.save();
    } else {
      // ➕ Create first time
      charges = await Charges.create({
        id: 1,
        serviceCharge,
        deliveryCharge,
      });
    }

    // 3️⃣ Response
    return res.status(200).json({
      statusCodes: 200,
      success: true,
      message: "Charges saved successfully",
      data: {
        id: charges.id,
        serviceCharge: charges.serviceCharge,
        deliveryCharge: charges.deliveryCharge,
        updatedAt: charges.updatedAt,
      },
    });
  } catch (error) {
    return res.status(500).json({
      statusCodes: 500,
      success: false,
      message: error.message || "Failed to save charges",
    });
  }
};

export const getCharges = async (req, res) => {
  try {
    // Fetch the single charges row (id = 1)
    const charges = await Charges.findOne({ where: { id: 1 } });

    if (!charges) {
      return res.status(404).json({
        statusCodes: 404,
        success: false,
        message: "Charges not found",
      });
    }

    return res.status(200).json({
      statusCodes: 200,
      success: true,
      message: "Charges fetched successfully",
      data: {
        id: charges.id,
        serviceCharge: charges.serviceCharge,
        deliveryCharge: charges.deliveryCharge,
        updatedAt: charges.updatedAt,
      },
    });
  } catch (error) {
    return res.status(500).json({
      statusCodes: 500,
      success: false,
      message: error.message || "Failed to fetch charges",
    });
  }
};
