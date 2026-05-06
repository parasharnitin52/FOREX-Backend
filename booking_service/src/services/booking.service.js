

//==============BEFORE SERVICE=============

import { Op } from "sequelize";
import { Booking, Payment ,Charges} from "../db/models.js";
import { ApiError } from "../utils/apierror.js";
import axios from "axios";
import { getDeepvueToken } from "../utils/deepvueauth.js";
// adjust path if different


const STATUS_FLOW = [
  "INITIATED",
  "EXCHANGE_CURRENCY_FILLED",
  "TRANSFER_MONEY_ABROAD_FILLED",
  "ORDER_DETAILS_ADDED",
  "TRAVEL_DETAILS_ADDED",
  "TRAVELLER_DETAILS_ADDED",
  "DRAFTED",
  "REVIEWED",
  "PAYMENT_COMPLETED",
  "DOCUMENTS_UPLOADED",
  "CONFIRMED",
  "APPROVED",
  "PENDING",
  "REJECTED",
  "DELIVERED",
];


// const verifyPanWithDeepvue = async (panNumber, fullName) => {
//   try {
//     if (!panNumber || !fullName) {
//       throw new ApiError(400, "PAN number and name are required");
//     }

//     const cleanPAN = panNumber.trim().toUpperCase();
//     const cleanName = fullName.trim();

//     const token = await getDeepvueToken();

//     // 🔍 LOG REQUEST
//     console.log("🧪 PAN request payload:", {
//       pan_number: cleanPAN,
//       name_on_pan: cleanName,
//     });

//     const response = await axios.get(
//       `${process.env.DEEPVUE_BASE_URL}/v2/verification/pan-plus`,
//       {
//         params: {  // ✅ FIX: Move query params here
//           pan_number: cleanPAN,
//           name_on_pan: cleanName,
//         },
//         headers: {
//           Authorization: `Bearer ${token}`,
//           "x-api-key": `${process.env.DEEPVUE_CLIENT_SECRET}`,
//           "Content-Type": "application/json",
//         },
//         timeout: 10000,
//       }
//     );

//     // 🔍 LOG RESPONSE
//    // console.log("🧪 PAN response:", response.data);

//     if (!response?.data) {
//       throw new ApiError(400, "Invalid PAN verification response");
//     }

//     return response.data;
//   } catch (error) {
//     // 🔥 LOG REAL DEEPVUE ERROR
//     console.error("🧪 PAN error:", {
//       status: error?.response?.status,
//       data: error?.response?.data,
//       message: error.message,
//     });

//     const message =
//       error?.response?.data?.message ||
//       error?.response?.data?.detail ||  // ✅ Added 'detail' field
//       error?.response?.data?.error ||
//       "PAN verification failed";

//     throw new ApiError(error?.response?.status || 400, message);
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
// Ensure correct order of booking step transitions
const ensureNext = (current, next) => {
  const ci = STATUS_FLOW.indexOf(current);
  const ni = STATUS_FLOW.indexOf(next);
  if (ci === -1 || ni === -1)
    throw new ApiError(400, `Invalid transition: ${current} → ${next}`);
  if (!(ni === ci || ni === ci + 1 || ni < ci)) {
    throw new ApiError(400, `Invalid transition: ${current} → ${next}`);
  }
};

// Generate booking reference like BK000001
const genRef = (id) => `BK${String(id).padStart(6, "0")}`;

// Format booking for response
const formatBooking = (booking) => {
  const payments = Array.isArray(booking.payment)
    ? booking.payment
    : booking.payment
      ? [booking.payment]
      : [];
  const totalAmount = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);

  return {
    userId: booking.userId,
    bookingRef: booking.bookingRef,
    serviceType: booking.serviceType,
    orderType: booking.orderType,
    status: booking.status,
    amount: totalAmount,
    payments,
    commissionRate: Number(booking.commissionEarned || 0),
    agentRate: booking.agentRate,
    agentCommission: booking.agentCommission,
  };
};

class BookingService {
  constructor() {
    this.drafts = {};
  }

  // Fetch admin forex rate dynamically
  async getRate(currencyFrom, currencyTo, orderType) {
    const FOREX_BASE_URL =
      process.env.FOREX_SERVICE_URL ||
      "http://localhost:8083/admin/exchange-rates";

    const res = await axios.get(`${FOREX_BASE_URL}/list`, {
      params: { toCurrency: currencyFrom, fromCurrency: currencyTo },
    });

    if (!res.data.success || !res.data.data.length)
      throw new ApiError(404, `No rate found for ${currencyFrom} → ${currencyTo}`);

    const record = res.data.data[0];
    const buyRate = Number(record.buyRate);
    const sellRate = Number(record.sellRate);
    const marketRate = Number(record.marketRate);

  const agentBuyRate = Number(record.agentBuyRate);
  const agentSellRate = Number(record.agentSellRate);

    const rate = orderType === "BUY" ? buyRate : sellRate;

    return { rate, marketRate,agentBuyRate,agentSellRate };
  }

  // Fetch agent rate/margin dynamically (robust token extraction)
  async getAgentRate(currencyFrom, currencyTo, orderType, agentToken) {
    if (!agentToken || agentToken === "undefined") {
      throw new ApiError(401, "Agent token is missing in request - cannot fetch agent rates.");
    }

    // 🔁 Swap currencies before making the request
    const actualFrom = currencyTo; // e.g. INR → USD becomes USD
    const actualTo = currencyFrom; // and USD → INR becomes INR

    const AGENT_RATE_URL = process.env.AGENT_SERVICE_URL || "http://localhost:8081";
    const fullUrl = `${AGENT_RATE_URL}/api/agent/rates/${actualFrom}/${actualTo}`;

    const res = await axios.get(fullUrl, {
      headers: { Authorization: `Bearer ${agentToken}` },
    });

    if (!res.data.success || !res.data.data) {
      throw new ApiError(404, `No agent rate found for ${actualFrom} → ${actualTo}`);
    }

    const d = res.data.data;
    const agentRate = orderType === "BUY" ? d.agentBuyRate : d.agentSellRate;
    const agentMargin = orderType === "BUY" ? d.agentBuyMargin : d.agentSellMargin;

    return { agentRate, agentMargin };
  }


  // Main function that handles all booking steps
  async processBookingStep(data, reqUser, req = {}) {
    const key = reqUser.sub;
    const role = reqUser.role.toUpperCase();
    const isAgent = role === "AGENT";
    const isUser = role === "USER";

    // Load draft
    let draft = this.drafts[key];
    let existingBooking = await Booking.findOne({
      where: {
        ...(isAgent ? { agentId: key } : { userId: key }),
        status: {
          [Op.notIn]: [
            "CONFIRMED", "REJECTED", "DELIVERED", "PAYMENT_COMPLETED",
            "DOCUMENTS_UPLOADED", "APPROVED","REVIEWED"
          ]
        },
      },
      order: [["updatedAt", "DESC"]],
    });

    if (draft && draft.bookingId) {
      const bookingExists = await Booking.findByPk(draft.bookingId);
      if (!bookingExists) {
        delete this.drafts[key];
        draft = null;
      }
    }
    if (draft && draft.bookingId) {
      const currentBooking = await Booking.findByPk(draft.bookingId);
      if (
        currentBooking &&
        [
          "CONFIRMED", "PAYMENT_COMPLETED", "DELIVERED", "REJECTED", "DOCUMENTS_UPLOADED", "APPROVED","REVIEWED"
        ].includes(currentBooking.status)
      ) {
        delete this.drafts[key];
        draft = null;
      }
    }

    if (!draft) {
      if (existingBooking) {
        draft = { bookingId: existingBooking.id, ...existingBooking.dataValues };
        this.drafts[key] = draft;
      } else {
        draft = { createdBy: key, status: "INITIATED" };
        this.drafts[key] = draft;
      }
    }

    // --- EXCHANGE CURRENCY & TRANSFER MONEY ABROAD ---
    if (["EXCHANGE_CURRENCY", "TRANSFER_MONEY_ABROAD"].includes(data.serviceType)) {
      if (!data.currencyFrom || !data.currencyTo)
        throw new ApiError(400, "currencyFrom and currencyTo are required");

      draft.serviceType = data.serviceType;
      draft.orderType = data.orderType || null;
      draft.currencyFrom = data.currencyFrom;
      draft.currencyTo = data.currencyTo;
      // draft.amountInINR = data.amountInINR || data.sendingAmount;
      draft.forexAmount = data.forexAmount;
      draft.forexProduct = data.forexProduct;
      draft.cityYouHave = data.cityYouHave;
      draft.transferFromCountry = data.transferFromCountry;
      draft.transferToCountry = data.transferToCountry;
      draft.city = data.city;

      let agentRateData;
      if (isAgent) {
        // Robust token extraction
        let agentToken =
          reqUser.token ||
          reqUser.authToken ||
          reqUser.accessToken ||
          (req.headers && typeof req.headers.authorization === "string"
            && req.headers.authorization.startsWith("Bearer ")
            && req.headers.authorization.split(' ')[1]
          );
        if (!agentToken) {
          throw new ApiError(401, "Agent token not provided in request.");
        }
        agentRateData = await this.getAgentRate(
          draft.currencyFrom,
          draft.currencyTo,
          draft.orderType,
          agentToken
        );
        draft.agentRate = agentRateData.agentRate;
      }

      const { rate, marketRate ,agentBuyRate,agentSellRate } = await this.getRate(
        draft.currencyFrom,
        draft.currencyTo,
        draft.orderType
      );
      draft.rate = rate;

      if (draft.serviceType === "EXCHANGE_CURRENCY") {
        if (!["BUY", "SELL"].includes(draft.orderType))
          throw new ApiError(400, "orderType required for exchange currency (BUY or SELL)");
        if (!draft.forexAmount) throw new ApiError(400, "forexAmount is required");

        if (isAgent && agentRateData) {
          // Agent case → use agent-specific rates
          if (draft.orderType === "BUY") {
            draft.amountInINR = Number(draft.forexAmount) * Number(agentRateData.agentRate);
            draft.rateUsed = agentRateData.agentRate;

              // ✅ NEW: commissionEarned = AgentBuyRate (from getRate) - marketRate
  draft.commissionEarned = Number((agentBuyRate - marketRate).toFixed(4));
  
  // ✅ NEW: agentCommission = (AgentBuyRate - agentBuyRate) * forexAmount
  draft.agentCommission = Number(
    ((agentRateData.agentRate - agentBuyRate) * draft.forexAmount).toFixed(2)
  );

          } else if (draft.orderType === "SELL") {
            draft.forexAmount = Number(draft.forexAmount) * Number(agentRateData.agentRate);
            draft.rateUsed = agentRateData.agentRate;

              // ✅ NEW: commissionEarned = marketRate - AgentSellRate (from getRate)
  draft.commissionEarned = Number((marketRate - agentSellRate).toFixed(4));
  
  // ✅ NEW: agentCommission = (agentSellRate - AgentSellRate) * forexAmount
  draft.agentCommission = Number(
    (( agentSellRate - agentRateData.agentRate) * draft.forexAmount).toFixed(2)
  );

          } else {
            throw new ApiError(400, "Invalid orderType. Must be BUY or SELL");
          }
        } else {
          // User case → use admin rates
          if (draft.orderType === "BUY") {
            draft.amountInINR = Number(draft.forexAmount) * Number(rate);
            draft.rateUsed = rate;
          } else if (draft.orderType === "SELL") {
            draft.forexAmount = Number(draft.forexAmount) * Number(rate);
            draft.rateUsed = rate;
          } else {
            throw new ApiError(400, "Invalid orderType. Must be BUY or SELL");
          }
        }
        draft.commissionEarned = Number(
          (draft.orderType === "BUY" ? rate - marketRate : marketRate - rate).toFixed(4)
        );

        // // --- AGENT commission calc ---
        // if (isAgent && agentRateData) {
        //   if (draft.orderType === "BUY") {
        //     draft.agentCommission = Number(
        //       (draft.forexAmount * agentRateData.agentMargin).toFixed(2)
        //     );
        //   } else if (draft.orderType === "SELL") {
        //     draft.agentCommission = Number(
        //       (draft.amountInINR * agentRateData.agentMargin).toFixed(2)
        //     );
        //   }
        // }

        draft.status = "EXCHANGE_CURRENCY_FILLED";
      } else {
        // Transfer Money Abroad
        draft.receivingAmount = Number(draft.forexAmount) * draft.rate;
        draft.commissionEarned = Number((marketRate - rate).toFixed(4));
        draft.serviceCharge = 150.0;
        draft.grandTotal = Number(draft.amountInINR || 0) + draft.serviceCharge;
        draft.status = "TRANSFER_MONEY_ABROAD_FILLED";
      }

      if (draft.bookingId) {
        await Booking.update(draft, { where: { id: draft.bookingId } });
      }
      return { message: "Step saved successfully", status: draft.status };
    }

    // --- ORDER DETAILS step ---
    if (data.product) {
      if (!data.forexAmount || !draft.currencyTo)
        throw new ApiError(400, "Forex Amount and CurrencyTo are required for order details");

      let agentRateData;
      if (isAgent) {
        let agentToken =
          reqUser.token ||
          reqUser.authToken ||
          reqUser.accessToken ||
          (req.headers && typeof req.headers.authorization === "string"
            && req.headers.authorization.startsWith("Bearer ")
            && req.headers.authorization.split(' ')[1]
          );
        if (!agentToken) {
          throw new ApiError(401, "Agent token not provided in request.");
        }
        agentRateData = await this.getAgentRate(
          draft.currencyFrom,
          draft.currencyTo,
          draft.orderType,
          agentToken
        );
        draft.agentRate = agentRateData.agentRate;

      }

      const { rate, marketRate ,agentBuyRate ,agentSellRate } = await this.getRate(
        draft.currencyFrom,
        draft.currencyTo,
        draft.orderType
      );
      draft.product = data.product;
      draft.forexAmount = data.forexAmount;
      draft.rate = rate;
      // ✅ FIXED FOREX AMOUNT LOGIC


      if (isAgent && agentRateData) {
        // Agent case → use agent-specific rates
        if (draft.orderType === "BUY") {
          draft.amountInINR = Number(draft.forexAmount) * Number(agentRateData.agentRate);
          draft.rateUsed = agentRateData.agentRate;

                    // ✅ commissionEarned = AgentBuyRate (from getRate) - marketRate
          draft.commissionEarned = Number((agentBuyRate - marketRate).toFixed(4));
          
          // ✅ agentCommission = (agentBuyRate - AgentBuyRate) * forexAmount
          draft.agentCommission = Number(
            ((agentRateData.agentRate -agentBuyRate) * draft.forexAmount).toFixed(2)
          );

        } else if (draft.orderType === "SELL") {
          draft.amountInINR = Number(draft.forexAmount) * Number(agentRateData.agentRate);
          draft.rateUsed = agentRateData.agentRate;


                    // ✅ commissionEarned = marketRate - AgentSellRate (from getRate)
          draft.commissionEarned = Number(( agentSellRate - marketRate).toFixed(4));
          
          // ✅ agentCommission = (agentSellRate - AgentSellRate) * forexAmount
          draft.agentCommission = Number(
            ((agentRateData.agentRate - agentSellRate) * draft.forexAmount).toFixed(2)
          );

        } else {
          throw new ApiError(400, "Invalid orderType. Must be BUY or SELL");
        }
      } else {
        // User case → use admin rates
        if (draft.orderType === "BUY") {
          draft.amountInINR = Number(draft.forexAmount) * Number(rate);
          draft.rateUsed = rate;
        } else if (draft.orderType === "SELL") {
          draft.amountInINR = Number(draft.forexAmount) * Number(rate);
          draft.rateUsed = rate;
        } else {
          throw new ApiError(400, "Invalid orderType. Must be BUY or SELL");
        }
      }
      draft.commissionEarned = Number(
        (draft.orderType === "BUY" ? rate - marketRate : marketRate - rate).toFixed(4)
      );

      // // AGENT commission calc
      // if (isAgent && agentRateData) {
      //   draft.agentCommission = Number(
      //     (agentRateData.agentMargin * draft.forexAmount).toFixed(2)
      //   );
      // }

      draft.status = "ORDER_DETAILS_ADDED";

      if (draft.bookingId) {
        await Booking.update(draft, { where: { id: draft.bookingId } });
      }
      return { message: "Order details saved", status: draft.status };
    }

    // --- TRAVEL DETAILS step ---
    if (data.travelDate) {
      const {
        travelDate,
        purposeOfTravel,
        deliveryMode,
        deliveryAddress,
        deliveryPincode,
        destination,
      } = data;

      if (
        !travelDate ||
        !purposeOfTravel ||
        !deliveryMode ||
        !deliveryAddress ||
        !deliveryPincode
      ) {
        throw new ApiError(400, "All travel details fields are required");
      }

      draft.travelDate = travelDate;
      draft.purposeOfTravel = purposeOfTravel;
      draft.deliveryMode = deliveryMode;
      draft.deliveryAddress = deliveryAddress;
      draft.deliveryPincode = deliveryPincode;
      draft.destination = destination;
      draft.status = "TRAVEL_DETAILS_ADDED";

      if (draft.bookingId) {
        await Booking.update(draft, { where: { id: draft.bookingId } });
      }

      return { message: "Travel details saved", status: draft.status };
    }

    // --- TRAVELLER DETAILS (final save) ---
    if (data.travellerName) {
      const {
        travellerName,
        passportNumber,
        travellingCountry,
        remitterName,
        remitterPAN,
        relationship,
        declarations,
      } = data;

      if (
        !travellerName ||
        !passportNumber ||
        !travellingCountry ||
        !remitterName ||
        !remitterPAN ||
        !relationship
      ) {
        throw new ApiError(400, "All traveller fields are required");
      }

      const requiredDecls = ["isResident", "noPreviousForex", "nameMatch", "isPanBelongsToRemitter"];
      for (const d of requiredDecls) {
        if (!declarations || declarations[d] !== true) {
          throw new ApiError(400, `Declaration '${d}' is required and must be true`);
        }
      }

// ==============================
// 🔐 PAN VERIFICATION (STEP-4)
// ==============================
const panResult = await verifyPanWithDeepvue(
  remitterPAN,
  remitterName
);

// ✅ FIX: Check Deepvue's actual response structure
if (!panResult?.data || panResult.code !== 200 || panResult.sub_code !== "SUCCESS") {
  throw new ApiError(
    400,
    panResult?.message || "PAN verification failed"
  );
}

// ✅ Extract verified data
const verifiedData = panResult.data;
const maskedPAN = verifiedData.pan_number; // "HDWPP2054M"
const returnedName = verifiedData.full_name; // "NITIN PARASHAR"

// ✅ Verify name matching (case-insensitive)
const nameMatch = 
  returnedName?.toLowerCase().includes(remitterName.toLowerCase()) ||
  remitterName.toLowerCase().includes(returnedName?.toLowerCase());

if (!nameMatch) {
  throw new ApiError(400, `Name mismatch: PAN shows "${returnedName}", provided "${remitterName}"`);
}

// ✅ Store verification result
draft.panVerified = true;
draft.panVerificationResponse = panResult;

      draft.travellerName = travellerName;
      draft.passportNumber = passportNumber;
      draft.travellingCountry = travellingCountry;
      draft.remitterName = remitterName;
      draft.remitterPAN = remitterPAN;
      draft.relationship = relationship;
      draft.declarations = declarations;
      draft.status = "PENDING";

      let booking;
      if (!draft.bookingId) {
        // Create new booking if doesn't exist
        booking = await Booking.create({
          bookingRef: null,
          userId: isUser ? key : null,
          agentId: isAgent ? key : null,
          ...draft,
        });
        const bookingRef = genRef(booking.id);
        await booking.update({ bookingRef });
        draft.bookingId = booking.id;

        return { bookingId: booking.id, bookingRef };
      } else {
        // Update existing booking
        booking = await Booking.findByPk(draft.bookingId);
        if (!booking) throw new ApiError(404, "Booking not found");
        await booking.update(draft);
        return { bookingId: booking.id, bookingRef: booking.bookingRef };
      }
    }

    throw new ApiError(400, "Invalid booking step or missing data");
  }



// async reviewBooking(bookingRef) {
//   // 1️⃣ Fetch booking
//   const booking = await Booking.findOne({ where: { bookingRef } });
//   if (!booking) throw new ApiError(404, "Booking not found");

//   // 2️⃣ Ensure valid flow
//   ensureNext(booking.status, "REVIEWED");

//   // 3️⃣ Get the base amount from booking
//   const total = Number(booking.amountInINR || 0);

//   // 4️⃣ ALWAYS fetch current charges from Charges table
//   const chargesConfig = await Charges.findOne({ where: { id: 1 } });
//   if (!chargesConfig) {
//     throw new ApiError(500, "Charges configuration not found");
//   }

//   // 5️⃣ Calculate charges based on current configuration
//   const serviceCharge = Number(chargesConfig.serviceCharge);
//   const deliveryCharge =
//     booking.deliveryMode === "DOOR_DELIVERY"
//       ? Number(chargesConfig.deliveryCharge)
//       : 0;

//   // 6️⃣ Calculate GST (Tiered) - ALWAYS fresh calculation
//   let gst;
//   if (total <= 25000) {
//     // Up to ₹25,000 = ₹45 FLAT
//     gst = 45;
//   } else if (total <= 100000) {
//     // ₹25,001 to ₹1,00,000 = 0.18% of total
//     gst = Math.round(total * 0.0018);
//   } else {
//     // Above ₹1,00,000 = ₹180 + (remaining × 0.09%)
//     const upTo100k = 180;
//     const remaining = total - 100000;
//     const additionalGst = Math.round(remaining * 0.0009);
//     gst = upTo100k + additionalGst;
//   }

//   // 7️⃣ Calculate TCS - ALWAYS fresh calculation
//   let tcs;
//   if (total <= 1000000) {
//     // Up to ₹10 lakhs - NO TCS
//     tcs = 0;
//   } else {
//     // Above ₹10 lakhs - 20% of total amount
//     tcs = Math.round(total * 0.2);
//   }

//   // 8️⃣ Calculate Grand Total
//   const grandTotal = Number(
//     (total + gst + tcs + serviceCharge + deliveryCharge).toFixed(2)
//   );

//   // 9️⃣ Update booking status to REVIEWED (but DON'T freeze charges yet)
//   await booking.update({
//     status: "REVIEWED",
//     serviceCharge,
//     deliveryCharge,
//     gst,
//     tcs,
//     grandTotal,
//     // ℹ️ Note: We're NOT saving charges here - they'll be frozen when payment is confirmed
//   });

//   console.log("📊 Calculated charges for review:", {
//     total,
//     serviceCharge,
//     deliveryCharge,
//     gst,
//     tcs,
//     grandTotal,
//   });

//   // 🔟 Return calculated values (not frozen)
//   return {
//     orderDetails: {
//       currencyTo: booking.currencyTo,
//       product: booking.product,
//       forexAmount: booking.forexAmount,
//       rate: booking.rate,
//       amountInINR: booking.amountInINR,
//       agentRate: booking.agentRate,
//     },

//     paymentBreakdown: {
//       total,
//       gst,
//       tcs,
//       serviceCharge,
//       deliveryCharge,
//       grandTotal,
//     },

//     message: "Booking review fetched successfully",
//     success: true,
//   };
// }

async reviewBooking(bookingRef) {
  // 1️⃣ Fetch booking
  const booking = await Booking.findOne({ where: { bookingRef } });
  if (!booking) throw new ApiError(404, "Booking not found");

  // 2️⃣ Ensure valid flow
  ensureNext(booking.status, "REVIEWED");

  // 3️⃣ Get the base amount (this should NEVER change after booking creation)
  const total = Number(booking.amountInINR || 0);

  let serviceCharge, deliveryCharge, gst, tcs, grandTotal;

  // 🔒 CASE 1: Charges already frozen → just reuse them and update status
  if (
    booking.serviceCharge !== null &&
    booking.deliveryCharge !== null &&
    booking.gst !== null &&
    booking.tcs !== null &&
    booking.grandTotal !== null
  ) {
    console.log("✅ Using frozen charges from database");
    
    // Reuse frozen values
    serviceCharge = Number(booking.serviceCharge);
    deliveryCharge = Number(booking.deliveryCharge);
    gst = Number(booking.gst);
    tcs = Number(booking.tcs);
    grandTotal = Number(booking.grandTotal);

    // 🔧 CRITICAL FIX: Update status even when charges are frozen
    await booking.update({ status: "REVIEWED" });
  }
  // 🧮 CASE 2: First time review → calculate and freeze charges
  else {
    console.log("🆕 Calculating and freezing charges for first time");

    // --- Get Service & Delivery Charges ---
    const charges = await Charges.findOne({ where: { id: 1 } });
    if (!charges) {
      throw new ApiError(500, "Charges configuration not found");
    }

    serviceCharge = Number(charges.serviceCharge);
    deliveryCharge =
      booking.deliveryMode === "DOOR_DELIVERY"
        ? Number(charges.deliveryCharge)
        : 0;

    // --- Calculate GST (Tiered) ---
    if (total <= 25000) {
      // Up to ₹25,000 = ₹45 FLAT
      gst = 45;
    } else if (total <= 100000) {
      // ₹25,001 to ₹1,00,000 = 0.18% of total
      gst = Math.round(total * 0.0018);
    } else {
      // Above ₹1,00,000 = ₹180 + (remaining × 0.09%)
      const upTo100k = 180;
      const remaining = total - 100000;
      const additionalGst = Math.round(remaining * 0.0009);
      gst = upTo100k + additionalGst;
    }

    // --- Calculate TCS ---
    if (total <= 1000000) {
      // Up to ₹10 lakhs - NO TCS
      tcs = 0;
    } else {
      // Above ₹10 lakhs - 20% of total amount
      tcs = Math.round(total * 0.2);
    }

    // --- Calculate Grand Total ---
    grandTotal = Number(
      (total + gst + tcs + serviceCharge + deliveryCharge).toFixed(2)
    );

    // 🔐 FREEZE charges permanently in database
    await booking.update({
      status: "REVIEWED",
      serviceCharge,
      deliveryCharge,
      gst,
      tcs,
      grandTotal,
    });

    console.log("💾 Charges frozen to database:", {
      serviceCharge,
      deliveryCharge,
      gst,
      tcs,
      grandTotal,
    });
  }

  // 5️⃣ Prepare response with frozen values
  return {
    orderDetails: {
      currencyTo: booking.currencyTo,
      product: booking.product,
      forexAmount: booking.forexAmount,
      rate: booking.rate,
      amountInINR: booking.amountInINR,
      agentRate: booking.agentRate,
    },

    paymentBreakdown: {
      total,
      gst,
      tcs,
      serviceCharge,
      deliveryCharge,
      grandTotal,
    },

    message: "Booking review fetched successfully",
    success: true,
  };
}


  async confirmBooking(bookingRef) {
    const booking = await Booking.findOne({ where: { bookingRef }, include: [{ model: Payment, as: "payment" }] });
    if (!booking) throw new ApiError(404, "Booking not found");
    if (!booking.payment || booking.payment.paymentStatus !== "PAID") throw new ApiError(400, "Payment must be completed before confirmation");

    ensureNext(booking.status, "CONFIRMED");
    await booking.update({ status: "CONFIRMED", confirmedAt: new Date() });
    return formatBooking(booking);
  }

  async list(query) {
    const { startDate, endDate, status, serviceType, orderType, search, page = 1, limit = 10 } = query;
    const where = {};
    if (startDate && endDate) where.createdAt = { [Op.between]: [new Date(startDate), new Date(endDate)] };
    if (status) where.status = status;
    if (serviceType) where.serviceType = serviceType;
    if (orderType) where.orderType = orderType;
    if (search) where.bookingRef = { [Op.iLike]: `%${search}%` };

    const result = await Booking.findAndCountAll({
      where,
      include: [{ model: Payment, as: "payment" }],
      order: [["createdAt", "DESC"]],
      offset: (page - 1) * limit,
      limit: Number(limit),
    });

    return { count: result.count, rows: result.rows.map(formatBooking) };
  }

  async listAgentBookings({ agentId, startDate, endDate, page = 1, limit = 100 }) {
    console.log("🟢 [listAgentBookings] Called with:");
    console.log("   ➤ agentId:", agentId);
    console.log("   ➤ startDate:", startDate);
    console.log("   ➤ endDate:", endDate);
    console.log("   ➤ page:", page, "limit:", limit);
    const where = { agentId };
    if (startDate && endDate) where.createdAt = { [Op.between]: [new Date(startDate), new Date(endDate)] };

    const result = await Booking.findAndCountAll({
      where,
      include: [{ model: Payment, as: "payment" }],
      order: [["createdAt", "DESC"]],
      offset: (page - 1) * limit,
      limit: Number(limit),
    });

    return { count: result.count, rows: result.rows.map(formatBooking) };
  }
}

export default new BookingService();

export const getGrandTotalByBookingRef = async (bookingRef) => {
  const booking = await Booking.findOne({
    where: { bookingRef },
    attributes: ["grandTotal"], // fetch only grandTotal
  });

  if (!booking) {
    throw new Error(`Booking not found: ${bookingRef}`);
  }

  return booking.grandTotal;
};

export const getUserDetailsByID = async (bookingRef) => {
  const booking = await Booking.findOne({
    where: { bookingRef },
    attributes: ["userId", "agentId"], // fetch both
  });

  if (!booking) {
    throw new Error(`Booking not found: ${bookingRef}`);
  }

  // Prefer userId, fallback to agentId
  const id = booking.userId || booking.agentId;

  if (!id) {
    throw new Error(`No userId or agentId found for booking: ${bookingRef}`);
  }

  return id;
};


export async function createPaymentService({ bookingRef, transactionId, paymentDate, method }) {
  // Fetch booking data
  const booking = await Booking.findOne({ where: { bookingRef } });
  if (!booking) throw new ApiError(404, "Booking not found");

  // Prepare payload
  const payload = {
    bookingRef,
    transactionId,
    paymentDate,
    method: method, // store as payment_method
    amount: booking.grandTotal, // or booking.amount
    grand_Total: booking.grandTotal,
    product: booking.product,
    paymentMode: "Agent", // always Agent for agent payment
    paymentStatus: "PAID", // assume paid
  };


  // Update booking status to "CONFIRMED"
  await booking.update({ status: "CONFIRMED" });
  // Save to Payment table
  const payment = await Payment.create(payload);
  return payment;
}

export const addAdminRemarkService = async (bookingRef, adminRemark) => {
  // 1️⃣ Validate input
  if (!bookingRef) {
    const err = new Error("Booking Ref is required");
    err.statusCode = 400;
    throw err;
  }

  // 2️⃣ Find booking
  //const booking = await Booking.findByPk(bookingRef);

  // 2️⃣ Find booking USING bookingRef (NOT PK)
  const booking = await Booking.findOne({
    where: { bookingRef },
  });

  if (!booking) {
    const err = new Error("Booking not found");
    err.statusCode = 404;
    throw err;
  }

  // 3️⃣ Update admin remark
  booking.adminRemark = adminRemark || null;

  await booking.save();

  // 4️⃣ Return updated booking
  return booking;
};