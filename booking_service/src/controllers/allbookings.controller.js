// import { Booking } from "../db/models.js";
// import { Op } from "sequelize";
// import axios from "axios";
// import { successResponse, errorResponse } from "../utils/apiresponse.js";
// import BookingService from "../services/booking.service.js"; // wherever getRate is defined



// const userServiceUrl = process.env.USER_SERVICE_URL; // e.g., http://localhost:8080/v1/auth
// const agentServiceUrl = process.env.AGENT_SERVICE_URL;

// // Helper to fetch user info
// // async function fetchUser(userId) {
// //   if (!userId) return {};
// //   try {
// //     const response = await axios.get(`${userServiceUrl}/users/${userId}`);
// //     return response.data.user || {};
// //   } catch (err) {
// //    // console.error("Error fetching user:", err.message);
// //     return {};
// //   }
// // }

// async function fetchUser(token) {
//   if (!token) return null;
//   try {
//     const response = await axios.get(`${process.env.USER_SERVICE_URL}/v1/auth/users/me`, {
//       headers: { Authorization: `Bearer ${token}` },
//     });
//     return response.data.user || null;
//   } catch (err) {
//     console.error("Error fetching user:", err.response?.data || err.message);
//     return null;
//   }
// }

// async function fetchAgentRates(token) {
//   if (!token) throw new Error("Agent token is required to fetch rates");
//   try {
//     const response = await axios.get(`${agentServiceUrl}/api/agent/rates`, {
//       headers: { Authorization: `Bearer ${token}` },
//     });
//     const rates = response.data?.data?.rates || [];
//     const rateMap = {};
//     rates.forEach((r) => {
//       const key = `${r.fromCurrency}-${r.toCurrency}`;
//       rateMap[key] = r;
//     });
//     return rateMap;
//   } catch (err) {
//     console.error("Error fetching agent rates:", err.message);
//     return {};
//   }
// }

// export async function getAgentBookingsController(req, res, next) {
//   try {
//     //const agentId = req.query.agentId; // get agentId from query or JWT
//     //const agentId = req.agentId || req.userId; // depending on how middleware sets it

//     const { role } = req.user;

//     //if (!agentId) return errorResponse(res, "Unauthorized: Agent ID missing in token", 401);

//     const token = req.headers.authorization?.split(" ")[1];
//     if (!token) return errorResponse(res, "Authorization token is required", 401);
//     //const tokenAgentId = req.userId;
//     const {
//       startDate,
//       endDate,
//       status,
//       serviceType,
//       product,
//       search,
//       page = 1,
//       limit = 10,
//       sortBy = "createdAt",
//       sortDir = "ASC",
//       agentId: queryAgentId
//     } = req.query;

//     let agentId;

//     if (role === "ADMIN") {
//       // Admin can fetch bookings for any agent
//       if (!queryAgentId) return errorResponse(res, "agentId is required for admin", 400);
//       agentId = queryAgentId;
//     } else {
//       // Agent can fetch only their own bookings
//       agentId = req.agentId;
//       if (queryAgentId && String(queryAgentId) !== String(agentId)) {
//         return errorResponse(res, "Unauthorized: Cannot access another agent's bookings", 403);
//       }
//     }

//     const where = { agentId };

//     if (startDate && endDate) {
//       where.createdAt = { [Op.between]: [new Date(startDate), new Date(endDate)] };
//     }

//     if (status) where.status = status;
//     if (serviceType) where.serviceType = serviceType;
//     if (product) where.product = product;

//     if (search) {
//       where[Op.or] = [
//         { bookingRef: { [Op.iLike]: `%${search}%` } },
//         { agentName: { [Op.iLike]: `%${search}%` } } // fallback search
//       ];
//     }

//     const offset = (page - 1) * limit;

//     const { rows, count } = await Booking.findAndCountAll({
//       where,
//       //include: [{ model: Traveller, as: "traveller" }],
//       order: [[sortBy, sortDir]],
//       limit: Number(limit),
//       offset: Number(offset)
//     });

//     const rateMap = await fetchAgentRates(token);

//     // Map rows to UI fields
//     const bookings = await Promise.all(rows.map(async (booking) => {
//       const user = await fetchUser(booking.userId); // fetch customer details
//       let liveRate = booking.rate;
//       try {
//         liveRate = await BookingService.getRate(booking.currencyFrom, booking.currencyTo, booking.orderType);
//         //console.log(`Forex rate fetched for ${booking.currencyFrom} → ${booking.currencyTo}:`, liveRate);
//       } catch (err) {
//         console.log(`Failed to fetch Forex rate:`, err.message);
//       }

//       let agentCommission = 0;
//       try {
//         if (booking.currencyFrom && booking.currencyTo) {
//           const rateKey = `${booking.currencyFrom}-${booking.currencyTo}`;
//           const rate = rateMap[rateKey] || {};
//           const agentRate = booking.orderType === "BUY"
//             ? Number(rate.agentBuyRate)
//             : Number(rate.agentSellRate) || 0;
//           agentCommission = booking.amountInINR ? ((booking.amountInINR * agentRate) / 100).toFixed(2) : "0.00";
//         }
//       } catch (err) {
//         console.error("Error computing agent commission:", err.message);
//       }

//       return {
//         bookingId: booking.bookingRef,
//         // customerName: user.fullName || "N/A",
//         // mobile: user.phoneNumber || "N/A",
//         travellerName: booking.travellers?.travellerName,
//         product: booking.product,
//         forexAmount: booking.forexAmount,
//         amount: booking.amountInINR,
//         //rate: booking.rate,
//         rate: liveRate,
//         serviceType: booking.orderType, // Buy/Sell
//         date: booking.createdAt,
//         status: booking.status,
//         agentCommission,
//         agentName: agentUser?.fullName || booking.agentName || null,
//         agentEmail: agentUser?.email || null,
//         agentMobile: agentUser?.phoneNumber || null,
//       };
//     }));

//     const totalPages = Math.ceil(count / limit);

//     return successResponse(res, "Bookings fetched successfully", {
//       bookings,
//       pagination: { page: Number(page), limit: Number(limit), total: count, totalPages }
//     });
//   } catch (err) {
//     next(err);
//   }
// }




import { Booking } from "../db/models.js";
import { Op } from "sequelize";
import axios from "axios";
import { successResponse, errorResponse } from "../utils/apiresponse.js";
import { exportToCSV } from "../utils/csvexporter.js";
import BookingService from "../services/booking.service.js";

const userServiceUrl = process.env.USER_SERVICE_URL;
const agentServiceUrl = process.env.AGENT_SERVICE_URL;

// Fetch agent info using token
async function fetchAgent(token) {
  if (!token) return null;
  try {
    const response = await axios.get(`${userServiceUrl}/v1/auth/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data.user || null;
  } catch (err) {
    console.error("Error fetching agent info:", err.response?.data || err.message);
    return null;
  }
}

// Fetch agent rates
async function fetchAgentRates(token) {
  if (!token) return {};
  try {
    const response = await axios.get(`${agentServiceUrl}/api/agent/rates/internal`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const rates = response.data?.data?.rates || [];
    const rateMap = {};
    rates.forEach((r) => {
      rateMap[`${r.fromCurrency}-${r.toCurrency}`] = r;
    });
    return rateMap;
  } catch (err) {
    console.error("Error fetching agent rates:", err.message);
    return {};
  }
}

// Controller: agent fetches own bookings
// export async function getAgentBookingsController(req, res, next) {
//   try {
//     const token = req.headers.authorization?.split(" ")[1];
//     if (!token) return errorResponse(res, "Authorization token is required", 401);

//     const agentId = req.agentId; // Agent ID from token
//     if (!agentId) return errorResponse(res, "Agent ID missing in token", 401);

//     const {
//       startDate,
//       endDate,
//       status,
//       serviceType,
//       product,
//       search,
//       page = 1,
//       limit = 10,
//       sortBy = "createdAt",
//       sortDir = "ASC",
//     } = req.query;

//     // Filters
//     const where = { agentId };
//     if (startDate && endDate) where.createdAt = { [Op.between]: [new Date(startDate), new Date(endDate)] };
//     if (status) where.status = status;
//     if (serviceType) where.serviceType = serviceType;
//     if (product) where.product = product;
//     if (search) {
//       where[Op.or] = [
//         { bookingRef: { [Op.iLike]: `%${search}%` } },
//         { agentName: { [Op.iLike]: `%${search}%` } },
//       ];
//     }

//     const offset = (page - 1) * limit;

//     const { rows, count } = await Booking.findAndCountAll({
//       where,
//       order: [[sortBy, sortDir]],
//       limit: Number(limit),
//       offset: Number(offset),
//     });

//     const rateMap = await fetchAgentRates(token);
//     const agentUser = await fetchAgent(token);

//     const bookings = await Promise.all(
//       rows.map(async (booking) => {
//         let liveRate = booking.rate;
//         try {
//           liveRate = await BookingService.getRate(
//             booking.currencyFrom,
//             booking.currencyTo,
//             booking.orderType
//           );
//         } catch (err) {
//           console.error(`Failed to fetch Forex rate:`, err.message);
//         }

//         let agentCommission = 0;
//         try {
//           const rateKey = `${booking.currencyFrom}-${booking.currencyTo}`;
//           const rate = rateMap[rateKey] || {};
//           // const agentRate = booking.orderType === "BUY" ? Number(rate.agentBuyRate) : Number(rate.agentSellRate) || 0;
//           let agentMargin = 0;
//           if (b.orderType === "BUY") {
//             agentMargin = parseFloat(rate?.agentMarginBuy);
//           } else if (b.orderType === "SELL") {
//             agentMargin = parseFloat(rate?.agentMarginSell);
//           }

//           if (isNaN(agentMargin)) agentMargin = 0;
//           agentCommission = booking.forexAmount ? ((booking.forexAmount * agentMargin) ) : "0.00";
//         } catch (err) {
//           console.error("Error computing agent commission:", err.message);
//         }

//         return {
//           bookingId: booking.bookingRef,
//           travellerName: booking.travellerName || null,
//           product: booking.product,
//           forexAmount: booking.forexAmount,
//           amount: booking.amountInINR,
//           grandtotal : booking.grandTotal || 0,
//           rate: booking.rate,
//           serviceType: booking.orderType,
//           date: booking.createdAt,
//           status: booking.status,
//           agentCommission :booking.agentCommission,
//           agentRate :booking.agentRate,
//           agentName: agentUser?.fullName || booking.agentName || null,
//           agentEmail: agentUser?.email || null,
//           agentMobile: agentUser?.phoneNumber || null,
//         };
//       })
//     );

//     const totalPages = Math.ceil(count / limit);

//     return successResponse(res, "Bookings fetched successfully", {
//       bookings,
//       pagination: { page: Number(page), limit: Number(limit), total: count, totalPages },
//     });
//   } catch (err) {
//     next(err);
//   }
// }

export async function getAgentBookingsController(req, res, next) {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return errorResponse(res, "Authorization token is required", 401);

    const agentId = req.agentId; // Agent ID from token
    if (!agentId) return errorResponse(res, "Agent ID missing in token", 401);

    const {
      startDate,
      endDate,
      status,
      serviceType,
      product,
      search,
      page = 1,
      limit = 10,
      sortBy = "createdAt",
      sortDir = "DESC",
    } = req.query;

    // Filters
    const where = { agentId };
    if (startDate && endDate) where.createdAt = { [Op.between]: [new Date(startDate), new Date(endDate)] };
    if (status) where.status = status;
    if (serviceType) where.serviceType = serviceType;
    if (product) where.product = product;
    if (search) {
      where[Op.or] = [
        { bookingRef: { [Op.iLike]: `%${search}%` } },
        { agentName: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const offset = (page - 1) * limit;

    const { rows, count } = await Booking.findAndCountAll({
      where,
      order: [[sortBy, sortDir]],
      limit: Number(limit),
      offset: Number(offset),
    });

    const agentUser = await fetchAgent(token);

    const bookings = rows.map((booking) => ({
      bookingId: booking.bookingRef,
      travellerName: booking.travellerName || null,
      product: booking.product,
      forexAmount: booking.forexAmount,
      amount: booking.amountInINR,
      grandtotal : booking.grandTotal || 0,
      rate: booking.rate,
      serviceType: booking.orderType,
      date: booking.createdAt,
      status: booking.status,
      agentCommission: booking.agentCommission, // FIELD FETCHED DIRECTLY FROM DB
      agentRate: booking.agentRate,
      currencyTo:booking.currencyTo,
      agentRate:booking.agentRate,
      agentName: agentUser?.fullName || booking.agentName || null,
      agentEmail: agentUser?.email || null,
      agentMobile: agentUser?.phoneNumber || null,
    }));

    const totalPages = Math.ceil(count / limit);

    return successResponse(res, "Bookings fetched successfully", {
      bookings,
      pagination: { page: Number(page), limit: Number(limit), total: count, totalPages },
    });
  } catch (err) {
    next(err);
  }
}


// Fetch agent info by ID using your user service API
// async function fetchAgentById(agentId) {
//   if (!agentId) return null;
//   try {
//     const response = await axios.get(`${userServiceUrl}/api/v1/admin/users/${agentId}`);
//     return response.data || null; // Your API returns structured user object
//   } catch (err) {
//     console.error("Error fetching agent info:", err.response?.data || err.message);
//     return null;
//   }
// }

async function fetchAgentById(agentId, token) {
  if (!agentId) return null;
  try {
    const response = await axios.get(`${userServiceUrl}/api/v1/admin/users/${agentId}`, {
      headers: { Authorization: `Bearer ${token}` } // required for admin endpoint
    });

    const userData = response.data?.data; // this is correct
    if (!userData) return null;

    return {
      fullName: userData.personalDetails?.fullName || null,
      email: userData.personalDetails?.email || null,
      phoneNumber: userData.personalDetails?.phoneNumber || null
    };
  } catch (err) {
    console.error("Error fetching agent info:", err.response?.data || err.message);
    return null;
  }
}




// Admin-only API to fetch bookings of a specific agent
// Admin-only API to fetch bookings of a specific agent
export async function getAdminAgentBookings(req, res, next) {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return errorResponse(res, "Authorization token is required", 401);

    const { role } = req.user;
    if (role?.toUpperCase() !== "ADMIN") {
      return errorResponse(res, "Forbidden: Admins only", 403);
    }

    const {
      agentId,
      startDate,
      endDate,
      status,
      serviceType,
      product,
      search,
      page = 1,
      limit = 10,
      sortBy = "createdAt",
      sortDir = "ASC"
    } = req.query;

    if (!agentId) return errorResponse(res, "agentId query param is required", 400);

    // Filters
    const where = { agentId };
    if (startDate && endDate) where.createdAt = { [Op.between]: [new Date(startDate), new Date(endDate)] };
    if (status) where.status = status;
    if (serviceType) where.serviceType = serviceType;
    if (product) where.product = product;
    if (search) {
      where[Op.or] = [
        { bookingRef: { [Op.iLike]: `%${search}%` } },
        { agentName: { [Op.iLike]: `%${search}%` } }
      ];
    }

    const offset = (page - 1) * limit;

    const { rows, count } = await Booking.findAndCountAll({
      where,
      order: [[sortBy, sortDir]],
      limit: Number(limit),
      offset: Number(offset)
    });

    // Fetch agent info from user service
    const agentUser = await fetchAgentById(agentId, token);

    // Map bookings
    const bookings = rows.map((booking) => ({
      bookingRef: booking.bookingRef,
      travellerName: booking.travellerName || null,
      product: booking.product,
      forexAmount: booking.forexAmount,
      amount: booking.amountInINR,
      rate: booking.rate, // keep as DB value
      serviceType: booking.orderType,
      currencyPair: `${booking.currencyFrom}-${booking.currencyTo}`,
      date: booking.createdAt,
      status: booking.status,
      agentCommission: booking.agentCommission, // <-- get from DB!
      agentName: agentUser?.fullName || booking.agentName || null,
      agentEmail: agentUser?.email || null,
      agentMobile: agentUser?.phoneNumber || null
    }));

    return successResponse(res, "Agent bookings fetched successfully", {
      bookings,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: count,
        totalPages: Math.ceil(count / limit)
      }
    });

  } catch (err) {
    next(err);
  }
}
export async function exportAdminAgentBookingsCSV(req, res, next) {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return errorResponse(res, "Authorization token is required", 401);

    const { role } = req.user;
    if (role?.toUpperCase() !== "ADMIN") {
      return errorResponse(res, "Forbidden: Admins only", 403);
    }

    const {
      agentId,
      startDate,
      endDate,
      status,
      serviceType,
      product,
      search,
      sortBy = "createdAt",
      sortDir = "ASC"
    } = req.query;

    if (!agentId) return errorResponse(res, "agentId query param is required", 400);

    // Filters
    const where = { agentId };
    if (startDate && endDate)
      where.createdAt = { [Op.between]: [new Date(startDate), new Date(endDate)] };
    if (status) where.status = status;
    if (serviceType) where.serviceType = serviceType;
    if (product) where.product = product;
    if (search) {
      where[Op.or] = [
        { bookingRef: { [Op.iLike]: `%${search}%` } },
        { agentName: { [Op.iLike]: `%${search}%` } }
      ];
    }

    // ✅ Fetch all bookings (no pagination for CSV export)
    const rows = await Booking.findAll({
      where,
      order: [[sortBy, sortDir]]
    });

    const rateMap = await fetchAgentRates(token);
    const agentUser = await fetchAgentById(agentId, token);

    // Map data for CSV
    const bookings = await Promise.all(rows.map(async (booking) => {
      let liveRate = booking.rate;
      try {
        liveRate = await BookingService.getRate(
          booking.currencyFrom,
          booking.currencyTo,
          booking.orderType
        );
      } catch (err) {
        console.error("Failed to fetch live rate:", err.message);
      }

      let agentCommission = 0;
      try {
        const rateKey = `${booking.currencyFrom}-${booking.currencyTo}`;
        const rate = rateMap[rateKey] || {};
        const agentMargin =
          booking.orderType === "BUY"
            ? Number(rate.agentMarginBuy)
            : Number(rate.agentMarginSell) || 0;
        agentCommission = booking.forexAmount
          ? ((booking.forexAmount * agentMargin) / 100).toFixed(2)
          : "0.00";
      } catch (err) {
        console.error("Error computing agent commission:", err.message);
      }

      return {
        bookingRef: booking.bookingRef,
        travellerName: booking.travellers?.travellerName || "",
        product: booking.product,
        forexAmount: booking.forexAmount,
        amount: booking.amountInINR,
        rate: liveRate,
        serviceType: booking.orderType,
        date: booking.createdAt,
        status: booking.status,
        agentCommission,
        agentName: agentUser?.fullName || booking.agentName || "",
        agentEmail: agentUser?.email || "",
        agentMobile: agentUser?.phoneNumber || ""
      };
    }));

    // ✅ Prepare CSV
    const fields = [
      "bookingRef",
      "travellerName",
      "product",
      "forexAmount",
      "amount",
      "rate",
      "serviceType",
      "date",
      "status",
      "agentCommission",
      "agentName",
      "agentEmail",
      "agentMobile"
    ];

    const csv = exportToCSV(bookings, fields);

    // ✅ Send file as downloadable CSV
    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="agent_bookings_${agentId}.csv"`
    );
    return res.send(csv);

  } catch (err) {
    next(err);
  }
}
