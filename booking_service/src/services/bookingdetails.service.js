
import { Booking, Doc, Payment } from "../db/models.js";
import axios from "axios";
import { ApiError } from "../utils/apierror.js";
import BookingService from "./booking.service.js";
import { getSignedDownloadUrl } from "./s3service.js";

const userServiceUrl = process.env.USER_SERVICE_URL;
const agentServiceUrl = process.env.AGENT_SERVICE_URL;

async function fetchUserProfile(token) {
  try {
    const { data } = await axios.get(`${userServiceUrl}/v1/auth/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return data?.user || null;
  } catch (err) {
    console.warn("⚠️ Failed to fetch user profile:", err.message);
    return null;
  }
}

async function fetchAgentProfile(token) {
  try {
    const { data } = await axios.get(`${agentServiceUrl}/api/agent/profile`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return data?.data || null;
  } catch (err) {
    console.warn("⚠️ Failed to fetch agent profile:", err.message);
    return null;
  }
}

async function fetchAgentRates(token) {
  try {
    const { data } = await axios.get(`${agentServiceUrl}/api/agent/rates/internal`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const rates = data?.data?.rates || [];
    const map = {};
    rates.forEach((r) => {
      map[`${r.fromCurrency}-${r.toCurrency}`] = r;
    });
    return map;
  } catch (err) {
    console.warn("⚠️ Failed to fetch agent rates:", err.message);
    return {};
  }
}

class BookingDetailsService {
 async getBookingDetails(bookingRef, reqUser = {}) {
  try {
    const { token } = reqUser || {};

    if (!bookingRef) throw new ApiError(400, "Booking reference is required");

    // ✅ Allow internal calls without token (for Payment Service)
    const internalCall = !token;
    if (!internalCall && !token)
      throw new ApiError(401, "Authorization token missing");

    // 1️⃣ Fetch booking
    const booking = await Booking.findOne({
      where: { bookingRef },
      include: [
        { model: Doc, as: "documents" },
        { model: Payment, as: "payment" },
      ],
    });

    if (!booking) throw new ApiError(404, "Booking not found");

    // 2️⃣ Authorization (skip for internal call)
    if (!internalCall) {
      if (reqUser.sub !== booking.userId && reqUser.sub !== booking.agentId) {
        throw new ApiError(403, "Forbidden: You cannot access this booking");
      }
    }

    // 3️⃣ Fetch agent rates to compute commission (skip API if internal call)
    let rateMap = {};
    if (!internalCall) {
      rateMap = await fetchAgentRates(token);
    }
    const key = `${booking.currencyFrom}-${booking.currencyTo}`;
    const rate = rateMap[key] || {};
    let agentMargin = 0;
    if (booking.orderType === "BUY") {
      agentMargin = parseFloat(rate?.agentMarginBuy);
    } else if (booking.orderType === "SELL") {
      agentMargin = parseFloat(rate?.agentMarginSell);
    }

    if (isNaN(agentMargin)) agentMargin = 0;

      const forexAmount = parseFloat(booking.forexAmount || 0);
      const agentEarning = forexAmount
        ? (forexAmount * agentMargin)
        : "0.00";

    // 4️⃣ Fetch user or agent info
    let name = "N/A",
      email = "N/A",
      mobile = "N/A",
      address = "N/A";

    if (!internalCall) {
      const userProfile = await fetchUserProfile(token);
      const agentProfile = await fetchAgentProfile(token);

      if (userProfile) {
        name = userProfile.fullName || "N/A";
        email = userProfile.email || "N/A";
        mobile = userProfile.phoneNumber || "N/A";

        const addr = userProfile.deliveryAddress;
        if (addr?.streetAddress && addr?.city) {
          address = `${addr.streetAddress}, ${addr.city}, ${addr.state}`;
        }
      } else if (agentProfile) {
        name = agentProfile.name || "N/A";
        email = agentProfile.email || "N/A";
        mobile = agentProfile.phoneNumber || "N/A";
        address = agentProfile.officeAddress || "N/A";
      }
    }

    const personalInfo = { name, email, mobile, address };

    // 5️⃣ Prepare document info
    const docs = booking.documents || [];
    const documents = await Promise.all(
      docs.map(async (doc) => {
        const info = {
          name: doc.documentType,
          status: doc.status,
          downloadUrl: await getSignedDownloadUrl(doc.filePath),
          uploadedAt: new Date(doc.createdAt).toLocaleString("en-US", {
            month: "short",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          }),
        };
        if (doc.status?.toUpperCase() === "REJECTED" && doc.reason) {
          info.reason = doc.reason;
        }
        return info;
      })
    );

    // 6️⃣ Payment summary
    const payment = booking.payment;
    const forexValue = parseFloat(booking.forexAmount) || 0;
    const rateValue = parseFloat(booking.rate) || 1;
    const amountInINR =
      parseFloat(booking.amountInINR) || forexValue * rateValue;
    const gst = parseFloat(booking.gst) || 0;
    const tcs = parseFloat(booking.tcs) || 0;
    const serviceCharges = parseFloat(booking.serviceCharge) || 0;
    const deliveryCharges = parseFloat(booking.deliveryCharge) || 0;
    const grandTotal =
      amountInINR + gst + tcs + serviceCharges + deliveryCharges;

    const paymentsSummary = {
       //forexValue: Number(amountInINR.toFixed(2)),
       forexValue: amountInINR.toFixed(2),
      gst: `₹${gst.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
      tcs: `₹${tcs.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
      serviceCharges: `₹${serviceCharges.toLocaleString(undefined, {
        minimumFractionDigits: 2,
      })}`,
      deliveryCharges: `₹${deliveryCharges.toLocaleString(undefined, {
        minimumFractionDigits: 2,
      })}`,
      grandTotal: `₹${grandTotal.toLocaleString(undefined, {
        minimumFractionDigits: 2,
      })}`,
      paymentStatus: payment?.paymentStatus || "Unpaid",
    };

    // 7️⃣ Booking info
    const bookingInfo = {
      bookingRef: booking.bookingRef,
      bookingDate: new Date(booking.createdAt).toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      }),
      currency: booking.currencyFrom,
      currencyTo:booking.currencyTo,
      forexQuantity: booking.forexAmount,
      rate: booking.rate,
      bookingType: booking.orderType,
      product: booking.product || "N/A",
      status: booking.status,
      totalINRAmount: `₹${amountInINR.toLocaleString(undefined, {
        minimumFractionDigits: 2,
      })}`,
      transactionId: payment?.transactionId || "N/A",
        // 🔥 ADD THESE (MISSING)
  customerName: booking.customerName,
  customerEmail: booking.customerEmail,
  customerPhoneNumber: booking.customerPhoneNumber,
  deliverySaleDetails: booking.deliverySaleDetails,
    };

    // 8️⃣ Final response
    const response = {
      personalInfo,
      bookingInfo,
      travelDetails: {
        purposeOfTravel: booking.purposeOfTravel,
        travelDate: booking.travelDate,
        deliveryMode: booking.deliveryMode,
        deliveryAddress: booking.deliveryAddress,
        deliveryPincode: booking.deliveryPincode,
      },
      travellerDetails: {
        travellerName: booking.travellerName || "N/A",
        passportNumber: booking.passportNumber || "N/A",
        travellingCountry: booking.travellingCountry || "N/A",
        remitterName: booking.remitterName || "N/A",
        remitterPAN: booking.remitterPAN || "N/A",
        relationship: booking.relationship || "N/A",
        declarations: booking.declarations || "N/A",
      },
      documents,
      payments: paymentsSummary,
      ...(booking.agentId
        ? {
            agentInfo: {
              agentId: booking.agentId || "N/A",
              commissionEarned: parseFloat(agentEarning),
            },
          }
        : {}),
    };

    return response;
  } catch (err) {
    console.error("❌ Error in BookingDetailsService:", err.message);
    throw new ApiError(500, "Failed to fetch booking details");
  }
}

}

export default new BookingDetailsService();


// async function fetchUser(token) {
//   if (!token) return null;

//   try {
//     const response = await axios.get(`${userServiceUrl}/v1/auth/users/me`, {
//       headers: { Authorization: `Bearer ${token}` },
//     });
//     return response.data.user || null;
//   } catch (err) {
//     console.error("Error fetching user:", err.response?.data || err.message);
//     return null;
//   }
// }

// // 🔹 Fetch user by ID (for admin fetching agent info)
// async function fetchUserById(userId, token) {
//   if (!userId || !token) return null;
//   try {
//     const response = await axios.get(`${userServiceUrl}/v1/auth/users/${userId}`, {
//       headers: { Authorization: `Bearer ${token}` },
//     });
//     return response.data.user || null;
//   } catch (err) {
//     console.error("Error fetching user by ID:", err.response?.data || err.message);
//     return null;
//   }
// }


// // ✅ Fetch agent rates once
// async function fetchAgentRates(token) {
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

// class BookingDetailsService {
//   async getBookingDetails(bookingRef, reqUser) {
//     // const booking = await Booking.findByPk(bookingId, {
//     //   include: [
//     //     // { model: Traveller, as: "traveller" },
//     //     { model: Doc, as: "documents" },
//     //     { model: Payment, as: "payment" },
//     //   ],
//     // });
//     const booking = await Booking.findOne({
//       where: { bookingRef },
//       include: [
//         { model: Doc, as: "documents" },
//         { model: Payment, as: "payment" },
//       ],
//     });

//     if (!booking) throw new ApiError(404, "Booking not found");

//     // Authorization: admin OR owner OR agent
//     if (
//       reqUser.role?.toUpperCase() !== "ADMIN" &&
//       reqUser.sub !== booking.userId &&
//       reqUser.sub !== booking.agentId
//     ) {
//       throw new ApiError(403, "Forbidden: You cannot access this booking");
//     }

//     // ✅ Fetch agent rates and compute agent earning dynamically
//     const rateMap = await fetchAgentRates(reqUser.token);
//     const rateKey = `${booking.currencyFrom}-${booking.currencyTo}`;
//     const rate = rateMap[rateKey] || {};
//     const agentRate =
//       booking.orderType === "BUY"
//         ? Number(rate.agentBuyRate)
//         : Number(rate.agentSellRate) || 0;

//     const amount = parseFloat(booking.payment?.amount || 0);
//     const agentEarning = amount ? ((amount * agentRate) / 100).toFixed(2) : "0.00";

//     // Get live rate if possible
//     let liveRate = booking.rate;
//     try {
//       if (booking.currencyFrom && booking.currencyTo) {
//         liveRate = await BookingService.getRate(
//           booking.currencyFrom,
//           booking.currencyTo,
//           booking.orderType
//         );
//       }
//     } catch (err) {
//       console.error(`Failed to fetch Forex rate for booking ${booking.bookingRef}:`, err.message);
//       liveRate = booking.rate;
//     }

//     const responseData = {
//       bookingInfo: {
//         bookingRef: booking.bookingRef,
//         bookingDate: booking.createdAt,
//         serviceType: booking.serviceType,
//         currency: booking.currencyTo,
//         forexQuantity: booking.forexAmount,
//         bookingType: booking.orderType,
//         rate: liveRate,
//         product: booking.product,
//         totalINRAmount: booking.amountInINR,
//         status: booking.status,
//       },
//       travelDetails: {
//         dateOfTravel: booking.travelDate,
//         purposeOfTravel: booking.purposeOfTravel,
//         deliveryMode: booking.deliveryMode,
//         deliveryAddress: booking.deliveryAddress,
//         deliveryPincode: booking.deliveryPincode,
//         destination: booking.destination,
//       },
//       traveller:  {
//             travellerName: booking.travellerName,
//             travellingCountry: booking.travellingCountry,
//             passportNumber: booking.passportNumber,
//             remitterName: booking.remitterName,
//             remitterPAN: booking.remitterPAN,
//             relationship: booking.relationship,
//             declarations: booking.declarations,
//           },
        
//       documents: (booking.documents || []).map((d) => ({
//         documentType: d.documentType,
//         fileUrl: d.filePath,
//       })),
//       payment: booking.payment
//         ? {
//             forexValue: booking.payment.amount,
//             gst: booking.payment.gst,
//             tcs: booking.payment.tcs,
//             serviceCharges: booking.payment.serviceCharge,
//             deliveryCharges: booking.payment.deliveryCharge,
//             grandTotal: booking.payment.grandTotal,
//             paymentStatus: booking.payment.paymentStatus,
//           }
//         : null,
//     };

//     // // Fetch user info (personal or agent info) from User Service using token
//     // const user = await fetchUser(reqUser.token);

//     // if (user) {
//     //   if (booking.agentId === user.id) {
//     //     // Agent info if the requester is the agent
//     //     responseData.agentInfo = {
//     //       agentId: user.id,
//     //       agentName: user.fullName,
//     //       email: user.email,
//     //       phoneNumber: user.phoneNumber,
//     //       commissionEarned: parseFloat(agentEarning),
//     //     };
//     //   }
//     // } else {
//     //   // fallback agent info from booking DB
//     //   if (booking.agentId) {
//     //     responseData.agentInfo = {
//     //       agentId: booking.agentId,
//     //       agentName: booking.agentName || null,
//     //       commissionEarned: parseFloat(agentEarning),
//     //     };
//     //   }
//     // }

//     // 🔹 Fetch agent info (Admin fetches by ID, agent fetches own)
//     let agentUser = null;
//     if (reqUser.role?.toUpperCase() === "ADMIN" && booking.agentId) {
//       agentUser = await fetchUserById(booking.agentId, reqUser.token);
//     } else {
//       agentUser = await fetchUser(reqUser.token);
//     }

//     if (agentUser) {
//       responseData.agentInfo = {
//         agentId: agentUser.id,
//         agentName: agentUser.fullName,
//         email: agentUser.email,
//         phoneNumber: agentUser.phoneNumber,
//         commissionEarned: parseFloat(agentEarning),
//       };
//     } else {
//       responseData.agentInfo = {
//         agentId: booking.agentId,
//         agentName: booking.agentName || null,
//         commissionEarned: parseFloat(agentEarning),
//       };
//     }

//     return responseData;
//   }
// }

// export default new BookingDetailsService();


export async function getBookingDetailsServices(bookingRef, context = {}) {
  const { token } = context;

  try {
    // 1️⃣ Fetch booking
    const booking = await Booking.findOne({ where: { bookingRef }, raw: true });
    if (!booking) return { success: false, message: "Booking not found" };

    const entityId = booking.agentId || booking.userId;
    let userProfile = {
      name: "N/A",
      email: "N/A",
      mobile: "N/A",
      address: "N/A",
    };

    // 2️⃣ Fetch common profile details (for both user and agent)
    try {
      const { data: userResponse } = await axios.get(
        `${userServiceUrl}/api/v1/admin/users/${entityId}`,
        { headers: { Authorization: token } }
      );

      const userData = userResponse?.data || {};
      userProfile.name = userData?.personalDetails?.fullName || "N/A";
      userProfile.email = userData?.personalDetails?.email || "N/A";
      userProfile.mobile = userData?.personalDetails?.phoneNumber || "N/A";
    } catch (err) {
      console.warn("⚠️ Failed to fetch common user info:", err.response?.data || err.message);
    }

    // 3️⃣ Fetch address separately
    try {
      if (booking.userId) {
        // User booking → fetch from User Service
        const { data: userData } = await axios.get(
          `${userServiceUrl}/api/v1/admin/users/${entityId}`,
          { headers: { Authorization: token } }
        );
        const addr = userData?.data?.deliveryAddress;
        if (addr?.streetAddress && addr?.city) {
          userProfile.address = `${addr.streetAddress}, ${addr.city}, ${addr.state || ""}`.trim();
        }
      } else if (booking.agentId) {
        // Agent booking → fetch from Agent Service
        const { data: agentData } = await axios.get(`${agentServiceUrl}/api/agent/profile/booking/${entityId}`, {
          headers: { Authorization: token },
          params: { userId: booking.agentId },
        });
        const agent = agentData?.data;
        if (agent?.officeAddress) userProfile.address = agent.officeAddress;
      }
    } catch (err) {
      console.warn("⚠️ Failed to fetch address info:", err.response?.data || err.message);
    }

    // 4️⃣ Fetch documents
    const rawDocuments = await Doc.findAll({
      where: { bookingRef: booking.bookingRef },
      attributes: ["id", "documentType", "status", "reason", "filePath", "createdAt"],
      raw: true,
    });

    const documents = await Promise.all(
      rawDocuments.map(async (doc) => {
        const documentInfo = {
          id: doc.id,
          name: doc.documentType || "N/A",
          status: doc.status || "N/A",
          downloadUrl: await getSignedDownloadUrl(doc.filePath),
          uploadedAt: new Date(doc.createdAt).toLocaleString("en-US", {
            month: "short",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          }),
        };
        if (doc.status?.toUpperCase() === "REJECTED" && doc.reason) {
          documentInfo.reason = doc.reason;
        }
        return documentInfo;
      })
    );

    // 5️⃣ Fetch payment
    const payment = await Payment.findOne({
      where: { bookingRef },
      attributes: ["transactionId", "paymentStatus"],
      raw: true,
      order: [["createdAt", "DESC"]],
    });

    // 6️⃣ Calculate amounts
    const forexValue = parseFloat(booking.forexAmount) || 0;
    const rate = parseFloat(booking.rate) || 1;
    const amountInINR = parseFloat(booking.amountInINR) || forexValue * rate;
    const gstValue = parseFloat(booking.gst) ||0;
    const tcsValue = parseFloat(booking.tcs) || 0;
    const serviceCharges = parseFloat(booking.serviceCharge);
    const deliveryCharges = parseFloat(booking.deliveryCharge);
    const grandTotalValue = parseFloat(booking.grandTotal);
    const grandTotalRounded = Number(grandTotalValue.toFixed(2));

    const paymentsSummary = {
      //forexValue: `₹${amountInINR.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
     // forexValue: Number(amountInINR.toFixed(2)),
     forexValue: amountInINR.toFixed(2),
      gst: `₹${gstValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
      tcs: `₹${tcsValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
      serviceCharges: `₹${serviceCharges.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
      deliveryCharges: `₹${deliveryCharges.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
      grandTotal: `₹${grandTotalRounded.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
      paymentStatus: payment?.paymentStatus || "UNPAID",
    };

    // 7️⃣ Booking Info
    const bookingInfo = {
      bookingId: booking.bookingRef,
      bookingDate: new Date(booking.createdAt).toLocaleString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      }),
      userId:booking.userId || null ,
      customerName:booking.customerName || null,
      customerEmail:booking.customerEmail || null,
      customerPhoneNumber:booking.customerPhoneNumber || null,
      deliverySaleDetails:booking.deliverySaleDetails || null,
      receivingMethod:booking.receivingMethod || null,
      agentId:booking.agentId || null ,
      currency: booking.currencyFrom || "N/A",
      currencyTo:booking.currencyTo || "N/A",
      agentRate:booking.agentRate || "N/A",
     // forexQuantity: `$${forexValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
    // forexQuantity: Number(forexValue.toFixed(2)),
    forexQuantity: forexValue ? forexValue.toFixed(2) : "0.00",
      rate: `₹${rate.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
      bookingType: booking.orderType || "N/A",
      product: booking.product ? booking.product.replace("_", " ") : "N/A",
      transactionId: payment?.transactionId || "N/A",
      status: booking.status || "N/A",
      adminRemark: booking.adminRemark || "N/A",
      totalINRAmount: `₹${amountInINR.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
      Mycommission:booking.agentCommission ? `₹${parseFloat(booking.agentCommission).toLocaleString(undefined, { minimumFractionDigits: 2 })}` : "₹0.00",
    };

    // 8️⃣ Final Response
    const response = {
      personalInfo: userProfile,
      bookingInfo,
      travelDetails: {
        purposeOfTravel: booking.purposeOfTravel || "N/A",
        travelDate: booking.travelDate
          ? new Date(booking.travelDate).toLocaleString("en-US", {
              month: "short",
              day: "2-digit",
              year: "numeric",
            })
          : "N/A",
        deliveryMode: booking.deliveryMode || "N/A",
        deliveryAddress: booking.deliveryAddress || "N/A",
        deliveryPincode: booking.deliveryPincode || "N/A",
      },
      travellerDetails: {
        travellerName: booking.travellerName || "N/A",
        passportNumber: booking.passportNumber || "N/A",
        travellingCountry: booking.travellingCountry || "N/A",
        remitterName: booking.remitterName || "N/A",
        remitterPAN: booking.remitterPAN || "N/A",
        relationship: booking.relationship || "N/A",
        declarations: booking.declarations || "N/A",
      },
      documents,
      payments: paymentsSummary,
    };

    return { success: true, data: response };
  } catch (error) {
    console.error("❌ Error in getBookingDetailsServices:", error.message);
    return { success: false, message: "Internal server error", error: error.message };
  }
}


       
// //   }
// // }
// async function fetchUser(userId) {
//   if (!userId) return {};
//   try {
//    // console.log("Fetching user:", userId);
//     // console.log(`Fetching ${type}:`, userId);
//     const response = await axios.get(`${userServiceUrl}/users/${userId}`);
//     // Access the 'user' field, not 'data'
//     return response.data.user || {};
//   } catch (err) {
//     console.error("Error fetching user:", err.message);
//     return {}; // return empty object if user not found
//   }
// }

// class BookingDetailsService {
//   async getBookingDetails(bookingId) {
//     // Fetch booking with related models
//     const booking = await Booking.findByPk(bookingId, {
//       include: [
//         { model: Traveller, as: "travellers" },
//         { model: Document, as: "documents" },
//         { model: Payment, as: "payment" }
//       ]
//     });

//     if (!booking) throw new ApiError(404, "Booking not found");

//     // Fetch user info
//     const user = await fetchUser(booking.userId);
//     // Fetch agent info
//     //const agent = await fetchUser(booking.agentId);
//     let agentInfo = null;
//     if (booking.agentId) {
//       const agent = await fetchUser(booking.agentId);
//       agentInfo = {
//         agentId: user.agentId,
//         agentName: user.fullName || user.agentName,
//         email: user.email || null,
//         phoneNumber: user.phoneNumber || null,
//         commissionEarned: booking.commissionEarned || null,
//       };
//     }

//     // Build booking details blocks
//     return {
//       personalInfo: {
//         fullName: user.fullName,
//         email: user.email,
//         phoneNumber: user.phoneNumber,
//         kycStatus: user.kycStatus,
//         address: user.address,
//       },
//       bookingInfo: {
//         bookingRef: booking.bookingRef,
//         bookingDate: booking.createdAt,
//         serviceType: booking.serviceType,
//         currency: booking.currencyTo,
//         forexQuantity: booking.forexAmount,
//         bookingType: booking.orderType,
//         rate: booking.rate,
//         product: booking.product,
//         totalINRAmount: booking.amountInINR,
//         status: booking.status,
//       },
//       agentInfo,
//       // agentInfo: {
//       //   agentId: user.agentId,
//       //   agentName: user.fullName || user.agentName,
//       //   email: user.email,
//       //   phoneNumber: user.phoneNumber,
//       //   commissionEarned: booking.commissionEarned,
//       // },
//        travelDetails: {
//         dateOfTravel: booking.travelDate,
//         purposeOfTravel: booking.purposeOfTravel,
//         deliveryMode: booking.deliveryMode,
//         deliveryAddress: booking.deliveryAddress,
//         deliveryPincode: booking.deliveryPincode,
//         destination: booking.destination,
//       },
//       travellers: booking.travellers.map(t => ({
//         travellerName: t.travellerName,
//         travellingCountry: t.travellingCountry,
//         passportNumber: t.passportNumber,
//         remitterName: t.remitterName,
//         remitterPAN: t.remitterPAN,
//         relationship: t.relationship,
//         declarations: t.declarations,
//       })),
//       documents: booking.documents.map(d => ({
//         documentType: d.documentType,
//         fileUrl: d.file,
//       })),
//       payment: booking.payment ? {
//         forexValue: booking.payment.amount,
//         gst: booking.payment.gst,
//         tcs: booking.payment.tcs,
//         serviceCharges: booking.payment.serviceCharge,
//         deliveryCharges: booking.payment.deliveryCharge,
//         grandTotal: booking.payment.grandTotal,
//         paymentStatus: booking.payment.paymentStatus,
//       } : null,
//     };
//   }
// }

// export default new BookingDetailsService();





// import { Booking, Traveller, Document, Payment } from "../db/models.js";
// import axios from "axios";
// import {ApiError} from "../utils/apiError.js";
// import dotenv from "dotenv";
// import BookingService from "./booking.service.js";

// const userServiceUrl = process.env.USER_SERVICE_URL;

// async function fetchUser(userId, token) {
//   if (!userId) return null;
//   if (!token) {
//     console.error("No token provided to fetchUser");
//     return null;
//   }

//   try {
//     const response = await axios.get(`${userServiceUrl}/users/${userId}`, {
//       headers: {
//         Authorization: `Bearer ${token}` // use the token passed as argument
//       }
//     });
//     console.log("fetchUser response:", response.data);
//     return response.data.user || null;
//   } catch (err) {
//     console.error("Error fetching user:", err.message);
//     return null;
//   }
// }


// // async function fetchUser(userId) {
// //   if (!userId) return null;
// //   try {
// //     //const response = await axios.get(`${userServiceUrl}/users/${userId}`);
// //     const response = await axios.get(`${userServiceUrl}/users/${userId}`, {
// //       headers: {
// //         Authorization: `Bearer ${token}`
// //       }
// //     });
// //     console.log("fetchUser response:", response.data);
// //     return response.data.user || null;
// //   } catch (err) {
// //     console.error("Error fetching user:", err.message);
// //     return null;
// //   }
// // }

// class BookingDetailsService {
//   async getBookingDetails(bookingId, reqUser) {
//     const booking = await Booking.findByPk(bookingId, {
//       include: [
//         { model: Traveller, as: "traveller"},
//         { model: Document, as: "documents"},
//         { model: Payment, as: "payment"  }
//       ]
//     });

//     if (!booking) {
//       throw new ApiError(404, "Booking not found");
//     }

//     // 🔒 Authorization
//     if (
//       reqUser.role?.toUpperCase() !== "ADMIN" &&
//       reqUser.sub !== booking.userId &&
//       reqUser.sub !== booking.agentId
//     ) {
//       throw new ApiError(403, "Forbidden: You cannot access this booking");
//     }
//     let liveRate = booking.rate;
//     try {
//       if (booking.currencyFrom && booking.currencyTo) {
//         liveRate = await BookingService.getRate(
//           booking.currencyFrom,
//           booking.currencyTo,
//           booking.orderType
//         );
//       }
//     } catch (err) {
//       console.error(`Failed to fetch Forex rate for booking ${booking.bookingRef}:`, err.message);
//       liveRate = booking.rate; // fallback to stored rate
//     }

//     const responseData = {
//       bookingInfo: {
//         bookingRef: booking.bookingRef,
//         bookingDate: booking.createdAt,
//         serviceType: booking.serviceType,
//         currency: booking.currencyTo,
//         forexQuantity: booking.forexAmount,
//         bookingType: booking.orderType,
//         rate: booking.rate,
//         rate:liveRate,
//         product: booking.product,
//         totalINRAmount: booking.amountInINR,
//         status: booking.status,
//       },
//       travelDetails: {
//         dateOfTravel: booking.travelDate,
//         purposeOfTravel: booking.purposeOfTravel,
//         deliveryMode: booking.deliveryMode,
//         deliveryAddress: booking.deliveryAddress,
//         deliveryPincode: booking.deliveryPincode,
//         destination: booking.destination,
//       },
    
//      traveller: booking.traveller ? {
//     travellerName: booking.traveller.travellerName,
//     travellingCountry: booking.traveller.travellingCountry,
//     passportNumber: booking.traveller.passportNumber,
//     remitterName: booking.traveller.remitterName,
//     remitterPAN: booking.traveller.remitterPAN,
//     relationship: booking.traveller.relationship,
//     declarations: booking.traveller.declarations
//   } : null,
//       documents: (booking.documents||[]).map(d => ({
//         documentType: d.documentType,
//         fileUrl: d.file,
//       })),
//       payment: booking.payment
//         ? {
//             forexValue: booking.payment.amount,
//             gst: booking.payment.gst,
//             tcs: booking.payment.tcs,
//             serviceCharges: booking.payment.serviceCharge,
//             deliveryCharges: booking.payment.deliveryCharge,
//             grandTotal: booking.payment.grandTotal,
//             paymentStatus: booking.payment.paymentStatus,
//           }
//         : null,
//     };
    

//     // Case 1: User booking (only personalInfo)
//     if (booking.userId) {
//       const user = await fetchUser(booking.userId);
//       if (user) {
//         responseData.personalInfo = {
//           fullName: user.fullName,
//           email: user.email,
//           phoneNumber: user.phoneNumber,
//           kycStatus: user.kycStatus,
//           address: user.address,
//         };
//       }
//     }

//     // Case 2: Agent booking (only agentInfo)
//     else if (booking.agentId) {
//       console.log(booking.agentId)

//       const agent = await fetchUser(booking.agentId || reqUser.sub);
//       console.log(reqUser.sub)
//       if (agent) {
//         console.log(agent)
//         responseData.agentInfo = {
//           agentId: agent.id,
//           agentName: agent.fullName,
//           email: agent.email,
//           phoneNumber: agent.phoneNumber,
//           commissionEarned: booking.commissionEarned || null,
//         };
//       }
//     }
//     // console.log(booking.agentId)
//     // console.log(responseData.agentInfo)
//     // console.log(responseData)

//     return responseData;
//   }
// }

// export default new BookingDetailsService();




// const userServiceUrl = process.env.USER_SERVICE_URL;

// async function fetchUser(userId) {
//   if (!userId) return {};
//   try {
//     const response = await axios.get(`${userServiceUrl}/users/${userId}`);
//     return response.data.user || {};
//   } catch (err) {
//     console.error("Error fetching user:", err.message);
//     return {};
//   }
// }

// class BookingDetailsService {
//   async getBookingDetails(bookingId,reqUser) {
//     const booking = await Booking.findByPk(bookingId, {
//       include: [
//         { model: Traveller, as: "travellers" },
//         { model: Document, as: "documents" },
//         { model: Payment, as: "payment" }
//       ]
//     });
//     console.log("Decoded reqUser:", reqUser);
//     console.log("booking.userId:", booking.userId);
//     console.log("booking.agentId:", booking.agentId);


//      if (
//     reqUser.role?.toUpperCase() !== "ADMIN" && 
//     reqUser.sub !== booking.userId && 
//     reqUser.sub !== booking.agentId
//   ) {
//     throw new ApiError(403, "Forbidden: You cannot access this booking");
//   }

//     // Fetch user info
//     const user = await fetchUser(booking.userId);

//     const responseData = {
//       personalInfo: {
//         fullName: user.fullName,
//         email: user.email,
//         phoneNumber: user.phoneNumber,
//         kycStatus: user.kycStatus,
//         address: user.address,
//       },
//       bookingInfo: {
//         bookingRef: booking.bookingRef,
//         bookingDate: booking.createdAt,
//         serviceType: booking.serviceType,
//         currency: booking.currencyTo,
//         forexQuantity: booking.forexAmount,
//         bookingType: booking.orderType,
//         rate: booking.rate,
//         product: booking.product,
//         totalINRAmount: booking.amountInINR,
//         status: booking.status,
//       },
//       travelDetails: {
//         dateOfTravel: booking.travelDate,
//         purposeOfTravel: booking.purposeOfTravel,
//         deliveryMode: booking.deliveryMode,
//         deliveryAddress: booking.deliveryAddress,
//         deliveryPincode: booking.deliveryPincode,
//         destination: booking.destination,
//       },
//       travellers: booking.travellers.map(t => ({
//         travellerName: t.travellerName,
//         travellingCountry: t.travellingCountry,
//         passportNumber: t.passportNumber,
//         remitterName: t.remitterName,
//         remitterPAN: t.remitterPAN,
//         relationship: t.relationship,
//         declarations: t.declarations,
//       })),
//       documents: booking.documents.map(d => ({
//         documentType: d.documentType,
//         fileUrl: d.file,
//       })),
//       payment: booking.payment ? {
//         forexValue: booking.payment.amount,
//         gst: booking.payment.gst,
//         tcs: booking.payment.tcs,
//         serviceCharges: booking.payment.serviceCharge,
//         deliveryCharges: booking.payment.deliveryCharge,
//         grandTotal: booking.payment.grandTotal,
//         paymentStatus: booking.payment.paymentStatus,
//       } : null,
//     };

//     // Only include agentInfo if agentId exists
//     if (booking.agentId) {
//       const agent = await fetchUser(booking.agentId);
//       responseData.agentInfo = {
//         agentId: user.agentId,
//         agentName: user.fullName || booking.agentRef,
//         email: user.email || null,
//         phoneNumber: user.phoneNumber || null,
//         commissionEarned: booking.commissionEarned || null,
//       };
//     }

//     return responseData;
//   }
// }

// export default new BookingDetailsService();
