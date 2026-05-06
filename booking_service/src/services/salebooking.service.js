import axios from "axios";
import { Op } from "sequelize";
import { Booking ,Charges} from "../db/models.js";
import { ApiError } from "../utils/apierror.js";
//import ApiError from "../utils/apierror.js";

// Generate booking reference like BK000001
const genRef = (id) => `BK${String(id).padStart(6, "0")}`;

class SaleCurrencyService {
  constructor() {
    this.drafts = {};
  }

  // ===============================
  // ADMIN RATE FETCH (EMBEDDED)
  // ===============================
  async getRate(currencyFrom, currencyTo, orderType) {
    const FOREX_BASE_URL =
      process.env.FOREX_SERVICE_URL ||
      "http://localhost:8083/admin/exchange-rates";

    const res = await axios.get(`${FOREX_BASE_URL}/list`, {
      params: { toCurrency: currencyFrom, fromCurrency: currencyTo },
    });

    if (!res.data.success || !res.data.data.length) {
      throw new ApiError(
        404,
        `No rate found for ${currencyFrom} → ${currencyTo}`
      );
    }

    const record = res.data.data[0];

    const buyRate = Number(record.buyRate);
    const sellRate = Number(record.sellRate);
    const marketRate = Number(record.marketRate);

    const agentBuyRate = Number(record.agentBuyRate);
    const agentSellRate = Number(record.agentSellRate);

    const rate = orderType === "BUY" ? buyRate : sellRate;

    return { rate, marketRate, agentBuyRate, agentSellRate };
  }

  // ===============================
  // MAIN SALE FLOW
  // ===============================
  async processSaleStep(data, reqUser) {
    const key = reqUser.sub;
    const role = reqUser.role?.toUpperCase();

    if (role !== "USER") {
      throw new ApiError(403, "Only users can place SALE currency orders");
    }

    // ===============================
    // LOAD / INIT DRAFT
    // ===============================
    let draft = this.drafts[key];

    let existingBooking = await Booking.findOne({
      where: {
        userId: key,
        status: {
          [Op.notIn]: [
            "CONFIRMED",
            "REJECTED",
            "DELIVERED",
            "PAYMENT_COMPLETED",
            "DOCUMENTS_UPLOADED",
            "APPROVED",
            "REVIEWED",
          ],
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

    if (!draft) {
      if (existingBooking) {
        draft = { bookingId: existingBooking.id, ...existingBooking.dataValues };
      } else {
        draft = { createdBy: key, status: "INITIATED" };
      }
      this.drafts[key] = draft;
    }

    // ==================================================
    // STEP-1 : SALE BASIC DETAILS (RATE + INR CALC)
    // ==================================================
    if (data.currencyFrom && data.currencyTo && data.forexAmount) {
      draft.serviceType = "EXCHANGE_CURRENCY";
      draft.orderType = "SELL"; // 🔒 FIXED
      draft.currencyFrom = data.currencyFrom;
      draft.currencyTo = data.currencyTo;
      draft.forexAmount = Number(data.forexAmount);
      draft.product = data.forexProduct;
      draft.cityYouHave = data.cityYouHave;

      // 🔥 ADMIN SELL RATE
      const { rate, marketRate } = await this.getRate(
        draft.currencyFrom,
        draft.currencyTo,
        "SELL"
      );

      draft.rate = rate;
      draft.rateUsed = rate;

      // ✅ SALE CALCULATION
      draft.amountInINR = Number(
        (draft.forexAmount * rate).toFixed(2)
      );

      // ✅ COMMISSION (ADMIN SIDE)
      draft.commissionEarned = Number(
        (marketRate - rate).toFixed(4)
      );

      draft.status = "EXCHANGE_CURRENCY_FILLED";

      if (draft.bookingId) {
        await Booking.update(draft, { where: { id: draft.bookingId } });
      }

      return {
        step: 1,
        message: "Sale currency step-1 saved",
        rate,
        amountInINR: draft.amountInINR,
        status: draft.status,
      };
    }

    // ==================================================
    // STEP-2 : ORDER DETAILS
    // ==================================================
    if (data.product && data.forexAmount) {
      draft.product = data.product;
      draft.forexAmount = Number(data.forexAmount);
      draft.currencyTo = data.currencyTo || draft.currencyTo;

      // 🔄 Recalculate INR using stored rate
      if (!draft.rate) {
        throw new ApiError(400, "Rate missing, complete step-1 first");
      }

      draft.amountInINR = Number(
        (draft.forexAmount * draft.rate).toFixed(2)
      );

      draft.status = "ORDER_DETAILS_ADDED";

      if (draft.bookingId) {
        await Booking.update(draft, { where: { id: draft.bookingId } });
      }

      return {
        step: 2,
        message: "Order details saved",
        amountInINR: draft.amountInINR,
        status: draft.status,
      };
    }

 // ==================================================
// STEP-3 : CUSTOMER DETAILS + CREATE BOOKING ✅
// ==================================================
if (
  data.customerName &&
  data.customerEmail &&
  data.customerPhoneNumber
) {
  draft.customerName = data.customerName;
  draft.customerEmail = data.customerEmail;
  draft.customerPhoneNumber = data.customerPhoneNumber;

  draft.status = "PENDING";

  let booking;

  if (!draft.bookingId) {
    booking = await Booking.create({
      userId: key,        // ✅ FIXED
      ...draft,
      status: "PENDING",
    });

    const bookingRef = genRef(booking.id);
    await booking.update({ bookingRef });
    draft.bookingId = booking.id;
  } else {
    booking = await Booking.findByPk(draft.bookingId);
    if (!booking) throw new ApiError(404, "Booking not found");

    await booking.update(draft);
  }

  // 🧹 clear draft after final save
  delete this.drafts[key]; // ✅ FIXED

  return {
    step: 3,
    bookingId: booking.id,
    bookingRef: booking.bookingRef,
    status: "PENDING",
  };
}

  }
}

const saleCurrencyService = new SaleCurrencyService();
export default saleCurrencyService;


export const saveBookingDeclarations = async ({
  bookingRef,
  isIndianResident,
  hasValidDocuments,
}) => {
  if (!bookingRef) {
    throw new ApiError(400, "bookingRef is required");
  }

  if (typeof isIndianResident !== "boolean") {
    throw new ApiError(400, "isIndianResident must be boolean");
  }

  if (typeof hasValidDocuments !== "boolean") {
    throw new ApiError(400, "hasValidDocuments must be boolean");
  }

  const booking = await Booking.findOne({
    where: { bookingRef },
  });

  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }

  const declarations = {
    isIndianResident,
    hasValidDocuments,
  };

  await booking.update({
    declarations,
  });

  return {
    bookingRef: booking.bookingRef,
    declarations,
  };
};


export const saveDeliveryDetails = async ({
  bookingRef,
  deliveryPhone,
  city,
  state,
  pincode,
  streetAddress,
  deliveryMode,
}) => {
  if (!bookingRef) {
    throw new ApiError(400, "bookingRef is required");
  }

  if (
   // !deliveryPhone ||
    !city ||
    !state ||
    !pincode ||
    !streetAddress
  ) {
    throw new ApiError(400, "All delivery fields are required");
  }

    // ✅ Validate deliveryMode
  if (!["DOOR_DELIVERY", "BRANCH_PICKUP"].includes(deliveryMode)) {
    throw new ApiError(400, "Invalid deliveryMode");
  }

  const booking = await Booking.findOne({
    where: { bookingRef },
  });

  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }

    let deliveryCharge = 0; // ✅ default = 0

  // ===============================
  // ✅ DOOR DELIVERY → FETCH CHARGE
  // ===============================
  if (deliveryMode === "DOOR_DELIVERY") {
    const chargeData = await Charges.findOne({
      attributes: ["deliveryCharge"],
      order: [["createdAt", "DESC"]], // latest config
      raw: true,
    });

    if (!chargeData) {
      throw new ApiError(404, "Charges not configured");
    }

    deliveryCharge = Number(chargeData.deliveryCharge);
  }


  const deliverySaleDetails = {
    deliveryPhone,
    city,
    state,
    pincode,
    streetAddress,
  };

  await booking.update({
    deliverySaleDetails,
        deliveryMode,
    deliveryCharge,
  });

  return {
    bookingRef: booking.bookingRef,
    deliverySaleDetails,
        deliveryMode,
    deliveryCharge,
  };
};

// 🔒 Allowed receiving methods (ENUM at service layer)
const ALLOWED_RECEIVING_METHODS = [
  "OFFLINE_BANK_TRANSFER",
  "CASH",
];

export const saveReceivingMethod = async ({
  bookingRef,
  receivingMethod,
}) => {
  if (!bookingRef) {
    throw new ApiError(400, "bookingRef is required");
  }

  if (!receivingMethod) {
    throw new ApiError(400, "receivingMethod is required");
  }

  if (!ALLOWED_RECEIVING_METHODS.includes(receivingMethod)) {
    throw new ApiError(
      400,
      `Invalid receivingMethod. Allowed values: ${ALLOWED_RECEIVING_METHODS.join(
        ", "
      )}`
    );
  }

  const booking = await Booking.findOne({
    where: { bookingRef },
  });

  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }

  // 🔒 Prevent reconfirm
  if (booking.status === "CONFIRMED") {
    throw new ApiError(400, "Booking is already confirmed");
  }

  await booking.update({
    receivingMethod,        // STRING stored
    status: "CONFIRMED",
    confirmedAt: new Date(),
  });

  return {
    bookingRef: booking.bookingRef,
    receivingMethod,
    status: "CONFIRMED",
  };
};