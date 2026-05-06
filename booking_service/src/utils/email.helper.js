import axios from "axios";
import moment from "moment";
import { Booking } from "../db/models.js";
import BookingDetailsService from "../services/bookingdetails.service.js";
import { sendBookingConfirmationEmail ,sendSellBookingConfirmationEmail} from "../services/email.service.js";

console.log("🔧 EMAIL HELPER: Loading email.helper.js (FIXED VERSION)");

export const sendBookingEmail = async (bookingRef, transactionId, context = {}) => {
  console.log("=".repeat(80));
  console.log("📧 EMAIL HELPER: sendBookingEmail function called");
  console.log("📧 EMAIL HELPER: bookingRef:", bookingRef);
  console.log("📧 EMAIL HELPER: transactionId:", transactionId);
  console.log("📧 EMAIL HELPER: context:", JSON.stringify(context, null, 2));
  console.log("=".repeat(80));

  try {
    // ============================
    // 1️⃣ Fetch booking details (UI formatted data)
    // ============================
    console.log("📋 EMAIL HELPER: Step 1 - Fetching booking details...");
    console.log("📋 EMAIL HELPER: Calling BookingDetailsService.getBookingDetails with bookingRef:", bookingRef);
    
    const bookingDetailsResult = await BookingDetailsService.getBookingDetails(bookingRef, context);
    
    console.log("📋 EMAIL HELPER: BookingDetailsService response received");
    console.log("📋 EMAIL HELPER: bookingDetailsResult:", JSON.stringify(bookingDetailsResult, null, 2));

    if (!bookingDetailsResult) {
      console.error("❌ EMAIL HELPER: bookingDetailsResult is null or undefined");
      return;
    }

    // 🔥 FIX: The service returns data directly, not wrapped in {success, data}
    // Check if it has the expected structure instead of checking .success
    const hasValidStructure = bookingDetailsResult.bookingInfo && 
                              bookingDetailsResult.travellerDetails && 
                              bookingDetailsResult.payments;

    if (!hasValidStructure) {
      console.error("❌ EMAIL HELPER: Booking details missing required fields");
      console.error("❌ EMAIL HELPER: bookingInfo exists:", !!bookingDetailsResult.bookingInfo);
      console.error("❌ EMAIL HELPER: travellerDetails exists:", !!bookingDetailsResult.travellerDetails);
      console.error("❌ EMAIL HELPER: payments exists:", !!bookingDetailsResult.payments);
      return;
    }

    // 🔥 FIX: Use the result directly as bookingDetails
    const bookingDetails = bookingDetailsResult;
    console.log("✅ EMAIL HELPER: Booking details fetched successfully");
    console.log("📋 EMAIL HELPER: bookingDetails structure validated");

    // ============================
    // 2️⃣ Fetch booking record → get userId
    // ============================
    console.log("📋 EMAIL HELPER: Step 2 - Fetching booking record from DB...");
    console.log("📋 EMAIL HELPER: Querying Booking table with bookingRef:", bookingRef);
    
    const booking = await Booking.findOne({ where: { bookingRef } });
    
    console.log("📋 EMAIL HELPER: Booking query completed");
    console.log("📋 EMAIL HELPER: booking record:", JSON.stringify(booking?.toJSON ? booking.toJSON() : booking, null, 2));

    if (!booking) {
      console.error("❌ EMAIL HELPER: Booking record not found in database");
      return;
    }

    if (!booking.userId) {
      console.error("❌ EMAIL HELPER: userId not found in Booking record");
      console.error("❌ EMAIL HELPER: booking.userId is:", booking.userId);
      return;
    }

    console.log("✅ EMAIL HELPER: Booking record found, userId:", booking.userId);

    // ============================
    // 3️⃣ Fetch user email from USER SERVICE
    // ============================
    console.log("📋 EMAIL HELPER: Step 3 - Fetching user details from User Service...");
    
    let userEmail = "test@example.com";
    let userName = "Guest User";
    let userMobile = "N/A";
    let userAddress = "N/A";

    try {
      const USER_SERVICE_URL = process.env.USER_SERVICE_URL;
      console.log("📋 EMAIL HELPER: USER_SERVICE_URL:", USER_SERVICE_URL);
      console.log("📋 EMAIL HELPER: Fetching user with userId:", booking.userId);
      console.log("📋 EMAIL HELPER: Authorization token:", context.token ? "Present" : "Missing");

      const userServiceUrl = `${USER_SERVICE_URL}/api/v1/admin/users/${booking.userId}`;
      console.log("📋 EMAIL HELPER: Full user service URL:", userServiceUrl);

      const userRes = await axios.get(userServiceUrl, {
        headers: {
          Authorization: context.token || "",
        },
      });

      console.log("✅ EMAIL HELPER: User service response received");
      console.log("📋 EMAIL HELPER: userRes.status:", userRes.status);
      console.log("📋 EMAIL HELPER: userRes.data:", JSON.stringify(userRes.data, null, 2));

      // Extract from the actual response structure: data.personalDetails
      const personalDetails = userRes.data?.data?.personalDetails;
      const deliveryAddress = userRes.data?.data?.deliveryAddress;
      
      console.log("📋 EMAIL HELPER: Extracted personalDetails:", JSON.stringify(personalDetails, null, 2));
      console.log("📋 EMAIL HELPER: Extracted deliveryAddress:", JSON.stringify(deliveryAddress, null, 2));

      if (personalDetails) {
        userName = personalDetails.fullName || userName;
        userEmail = personalDetails.email || userEmail;
        userMobile = personalDetails.phoneNumber || userMobile;
        
        // Get address from deliveryAddress if available
        if (deliveryAddress && deliveryAddress.streetAddress) {
          const addressParts = [
            deliveryAddress.streetAddress,
            deliveryAddress.city,
            deliveryAddress.state,
            deliveryAddress.pincode,
            deliveryAddress.country
          ].filter(Boolean);
          userAddress = addressParts.join(", ");
        } else {
          userAddress = personalDetails.address || userAddress;
        }

        console.log("✅ EMAIL HELPER: User details extracted:");
        console.log("   - userName:", userName);
        console.log("   - userEmail:", userEmail);
        console.log("   - userMobile:", userMobile);
        console.log("   - userAddress:", userAddress);
      } else {
        console.warn("⚠️ EMAIL HELPER: personalDetails not found in response");
        console.warn("⚠️ EMAIL HELPER: Full response structure:", JSON.stringify(userRes.data, null, 2));
      }
    } catch (err) {
      console.error("⚠️ EMAIL HELPER: Failed to fetch user from User Service");
      console.error("⚠️ EMAIL HELPER: Error message:", err.message);
      console.error("⚠️ EMAIL HELPER: Error response:", err.response?.data);
      console.error("⚠️ EMAIL HELPER: Error status:", err.response?.status);
      console.error("⚠️ EMAIL HELPER: Error stack:", err.stack);
      console.warn("⚠️ EMAIL HELPER: Using fallback user data");
    }

    // ============================
    // 4️⃣ Prepare email payload (MAP EXACTLY TO HTML)
    // ============================
    console.log("📋 EMAIL HELPER: Step 4 - Preparing email data payload...");
    console.log("📋 EMAIL HELPER: Extracting fields from bookingDetails...");

    // 🔥 FIX: Handle the actual data structure we're receiving
    const emailData = {
      bookingRef,
      bookingDate: bookingDetails.bookingInfo?.bookingDate || moment().format("MMM DD, YYYY"),

      userName,
      userEmail,
      userMobile,
      userAddress,

      travellerName: bookingDetails.travellerDetails?.travellerName || "N/A",
      travellerPassport: bookingDetails.travellerDetails?.passportNumber || "N/A",
      travelCountry: bookingDetails.travellerDetails?.travellingCountry || "N/A",
      remitterName: bookingDetails.travellerDetails?.remitterName || "N/A",
      remitterPAN: bookingDetails.travellerDetails?.remitterPAN || "N/A",
      relationship: bookingDetails.travellerDetails?.relationship || "N/A",

      dateOfTravel: bookingDetails.travelDetails?.travelDate || "N/A",
      purposeOfTravel: bookingDetails.travelDetails?.purposeOfTravel || "N/A",
      deliveryMode: bookingDetails.travelDetails?.deliveryMode || "N/A",
      deliveryAddress: bookingDetails.travelDetails?.deliveryAddress || "N/A",
      deliveryPincode: bookingDetails.travelDetails?.deliveryPincode || "N/A",

      currency: bookingDetails.bookingInfo?.currencyTo || "N/A",
      forexQuantity: bookingDetails.bookingInfo?.forexQuantity || "0",
      bookingType: bookingDetails.bookingInfo?.bookingType || "N/A",
      rate: (bookingDetails.bookingInfo?.rate || "0").toString().replace("₹", ""),
      product: bookingDetails.bookingInfo?.product || "N/A",
      transactionId: transactionId || bookingDetails.bookingInfo?.transactionId || "N/A",

      totalINR: (bookingDetails.payments?.forexValue || "0").toString().replace(/[₹,]/g, ""),
      gst: (bookingDetails.payments?.gst || "0").toString().replace(/[₹,]/g, ""),
      tcs: (bookingDetails.payments?.tcs || "0").toString().replace(/[₹,]/g, ""),
      serviceCharges: (bookingDetails.payments?.serviceCharges || "0").toString().replace(/[₹,]/g, ""),
      deliveryCharges: (bookingDetails.payments?.deliveryCharges || "0").toString().replace(/[₹,]/g, ""),
      grandTotal: (bookingDetails.payments?.grandTotal || "0").toString().replace(/[₹,]/g, ""),
      paymentStatus: bookingDetails.payments?.paymentStatus || "Paid",
    };

    console.log("✅ EMAIL HELPER: Email data payload prepared");
    console.log("📋 EMAIL HELPER: emailData:", JSON.stringify(emailData, null, 2));

    // ============================
    // 5️⃣ Send email (USER + ADMIN)
    // ============================
    console.log("📋 EMAIL HELPER: Step 5 - Sending email...");
    console.log("📋 EMAIL HELPER: Calling sendBookingConfirmationEmail...");
    
    const emailResult = await sendBookingConfirmationEmail(emailData);
    
    console.log("✅ EMAIL HELPER: sendBookingConfirmationEmail completed");
    console.log("📋 EMAIL HELPER: emailResult:", JSON.stringify(emailResult, null, 2));

    console.log("=".repeat(80));
    console.log("✅ EMAIL HELPER: Booking email sent successfully");
    console.log("=".repeat(80));
    
    return emailResult;
  } catch (err) {
    console.error("=".repeat(80));
    console.error("❌ EMAIL HELPER: sendBookingEmail FAILED");
    console.error("❌ EMAIL HELPER: Error message:", err.message);
    console.error("❌ EMAIL HELPER: Error stack:", err.stack);
    console.error("❌ EMAIL HELPER: Error details:", err);
    console.error("=".repeat(80));
    throw err;
  }
};




export const sendBookingEmailAgent = async (bookingRef, transactionId, context = {}) => {
  console.log("=".repeat(80));
  console.log("📧 EMAIL HELPER: sendBookingEmail function called");
  console.log("📧 EMAIL HELPER: bookingRef:", bookingRef);
  console.log("📧 EMAIL HELPER: transactionId:", transactionId);
  console.log("📧 EMAIL HELPER: context:", JSON.stringify(context, null, 2));
  console.log("=".repeat(80));

  try {
    // ============================
    // 1️⃣ Fetch booking details (UI formatted data)
    // ============================
    console.log("📋 EMAIL HELPER: Step 1 - Fetching booking details...");
    console.log("📋 EMAIL HELPER: Calling BookingDetailsService.getBookingDetails with bookingRef:", bookingRef);

    const bookingDetailsResult = await BookingDetailsService.getBookingDetails(bookingRef, context);

    console.log("📋 EMAIL HELPER: BookingDetailsService response received");
    console.log("📋 EMAIL HELPER: bookingDetailsResult:", JSON.stringify(bookingDetailsResult, null, 2));

    if (!bookingDetailsResult) {
      console.error("❌ EMAIL HELPER: bookingDetailsResult is null or undefined");
      return;
    }

    const hasValidStructure =
      bookingDetailsResult.bookingInfo &&
      bookingDetailsResult.travellerDetails &&
      bookingDetailsResult.payments;

    if (!hasValidStructure) {
      console.error("❌ EMAIL HELPER: Booking details missing required fields");
      console.error("❌ EMAIL HELPER: bookingInfo exists:", !!bookingDetailsResult.bookingInfo);
      console.error("❌ EMAIL HELPER: travellerDetails exists:", !!bookingDetailsResult.travellerDetails);
      console.error("❌ EMAIL HELPER: payments exists:", !!bookingDetailsResult.payments);
      return;
    }

    const bookingDetails = bookingDetailsResult;
    console.log("✅ EMAIL HELPER: Booking details fetched successfully");
    console.log("📋 EMAIL HELPER: bookingDetails structure validated");

    // ============================
    // 2️⃣ Fetch booking record → get userId / agentId
    // ============================
    console.log("📋 EMAIL HELPER: Step 2 - Fetching booking record from DB...");
    console.log("📋 EMAIL HELPER: Querying Booking table with bookingRef:", bookingRef);

    const booking = await Booking.findOne({ where: { bookingRef } });

    console.log("📋 EMAIL HELPER: Booking query completed");
    console.log("📋 EMAIL HELPER: booking record:", JSON.stringify(booking?.toJSON ? booking.toJSON() : booking, null, 2));

    if (!booking) {
      console.error("❌ EMAIL HELPER: Booking record not found in database");
      return;
    }

    // ✅ Fallback: use agentId if userId is null
    const resolvedUserId = booking.agentId || booking.agentId;
    const resolvedIdType = booking.agentId ? "userId" : "agentId";

    if (!resolvedUserId) {
      console.error("❌ EMAIL HELPER: Neither userId nor agentId found in booking record");
      return;
    }

    console.log(`✅ EMAIL HELPER: Resolved ID type: ${resolvedIdType}, value: ${resolvedUserId}`);

    // ============================
    // 3️⃣ Fetch user email from USER SERVICE
    // ============================
    console.log("📋 EMAIL HELPER: Step 3 - Fetching user details from User Service...");

    let userEmail = "test@example.com";
    let userName = "Guest User";
    let userMobile = "N/A";
    let userAddress = "N/A";

    try {
      const USER_SERVICE_URL = process.env.USER_SERVICE_URL;
      console.log("📋 EMAIL HELPER: USER_SERVICE_URL:", USER_SERVICE_URL);
      console.log(`📋 EMAIL HELPER: Fetching user with ${resolvedIdType}:`, resolvedUserId);
      console.log("📋 EMAIL HELPER: Authorization token:", context.token ? "Present" : "Missing");

      const userServiceUrl = `${USER_SERVICE_URL}/api/v1/admin/users/${resolvedUserId}`;
      console.log("📋 EMAIL HELPER: Full user service URL:", userServiceUrl);

      const userRes = await axios.get(userServiceUrl, {
        headers: {
          Authorization: context.token || "",
        },
      });

      console.log("✅ EMAIL HELPER: User service response received");
      console.log("📋 EMAIL HELPER: userRes.status:", userRes.status);
      console.log("📋 EMAIL HELPER: userRes.data:", JSON.stringify(userRes.data, null, 2));

      const personalDetails = userRes.data?.data?.personalDetails;
      const deliveryAddress = userRes.data?.data?.deliveryAddress;

      console.log("📋 EMAIL HELPER: Extracted personalDetails:", JSON.stringify(personalDetails, null, 2));
      console.log("📋 EMAIL HELPER: Extracted deliveryAddress:", JSON.stringify(deliveryAddress, null, 2));

      if (personalDetails) {
        userName = personalDetails.fullName || userName;
        userEmail = personalDetails.email || userEmail;
        userMobile = personalDetails.phoneNumber || userMobile;

        if (deliveryAddress && deliveryAddress.streetAddress) {
          const addressParts = [
            deliveryAddress.streetAddress,
            deliveryAddress.city,
            deliveryAddress.state,
            deliveryAddress.pincode,
            deliveryAddress.country,
          ].filter(Boolean);
          userAddress = addressParts.join(", ");
        } else {
          userAddress = personalDetails.address || userAddress;
        }

        console.log("✅ EMAIL HELPER: User details extracted:");
        console.log("   - userName:", userName);
        console.log("   - userEmail:", userEmail);
        console.log("   - userMobile:", userMobile);
        console.log("   - userAddress:", userAddress);
      } else {
        console.warn("⚠️ EMAIL HELPER: personalDetails not found in response");
        console.warn("⚠️ EMAIL HELPER: Full response structure:", JSON.stringify(userRes.data, null, 2));
      }
    } catch (err) {
      console.error("⚠️ EMAIL HELPER: Failed to fetch user from User Service");
      console.error("⚠️ EMAIL HELPER: Error message:", err.message);
      console.error("⚠️ EMAIL HELPER: Error response:", err.response?.data);
      console.error("⚠️ EMAIL HELPER: Error status:", err.response?.status);
      console.error("⚠️ EMAIL HELPER: Error stack:", err.stack);
      console.warn("⚠️ EMAIL HELPER: Using fallback user data");
    }

    // ============================
    // 4️⃣ Prepare email payload (MAP EXACTLY TO HTML)
    // ============================
    console.log("📋 EMAIL HELPER: Step 4 - Preparing email data payload...");
    console.log("📋 EMAIL HELPER: Extracting fields from bookingDetails...");

    const emailData = {
      bookingRef,
      bookingDate: bookingDetails.bookingInfo?.bookingDate || moment().format("MMM DD, YYYY"),

      userName,
      userEmail,
      userMobile,
      userAddress,

      travellerName: bookingDetails.travellerDetails?.travellerName || "N/A",
      travellerPassport: bookingDetails.travellerDetails?.passportNumber || "N/A",
      travelCountry: bookingDetails.travellerDetails?.travellingCountry || "N/A",
      remitterName: bookingDetails.travellerDetails?.remitterName || "N/A",
      remitterPAN: bookingDetails.travellerDetails?.remitterPAN || "N/A",
      relationship: bookingDetails.travellerDetails?.relationship || "N/A",

      dateOfTravel: bookingDetails.travelDetails?.travelDate || "N/A",
      purposeOfTravel: bookingDetails.travelDetails?.purposeOfTravel || "N/A",
      deliveryMode: bookingDetails.travelDetails?.deliveryMode || "N/A",
      deliveryAddress: bookingDetails.travelDetails?.deliveryAddress || "N/A",
      deliveryPincode: bookingDetails.travelDetails?.deliveryPincode || "N/A",

      currency: bookingDetails.bookingInfo?.currencyTo || "N/A",
      forexQuantity: bookingDetails.bookingInfo?.forexQuantity || "0",
      bookingType: bookingDetails.bookingInfo?.bookingType || "N/A",
      rate: (bookingDetails.bookingInfo?.rate || "0").toString().replace("₹", ""),
      product: bookingDetails.bookingInfo?.product || "N/A",
      transactionId: transactionId || bookingDetails.bookingInfo?.transactionId || "N/A",

      totalINR: (bookingDetails.payments?.forexValue || "0").toString().replace(/[₹,]/g, ""),
      gst: (bookingDetails.payments?.gst || "0").toString().replace(/[₹,]/g, ""),
      tcs: (bookingDetails.payments?.tcs || "0").toString().replace(/[₹,]/g, ""),
      serviceCharges: (bookingDetails.payments?.serviceCharges || "0").toString().replace(/[₹,]/g, ""),
      deliveryCharges: (bookingDetails.payments?.deliveryCharges || "0").toString().replace(/[₹,]/g, ""),
      grandTotal: (bookingDetails.payments?.grandTotal || "0").toString().replace(/[₹,]/g, ""),
      paymentStatus: bookingDetails.payments?.paymentStatus || "Paid",
    };

    console.log("✅ EMAIL HELPER: Email data payload prepared");
    console.log("📋 EMAIL HELPER: emailData:", JSON.stringify(emailData, null, 2));

    // ============================
    // 5️⃣ Send email (USER + ADMIN)
    // ============================
    console.log("📋 EMAIL HELPER: Step 5 - Sending email...");
    console.log("📋 EMAIL HELPER: Calling sendBookingConfirmationEmail...");

    const emailResult = await sendBookingConfirmationEmail(emailData);

    console.log("✅ EMAIL HELPER: sendBookingConfirmationEmail completed");
    console.log("📋 EMAIL HELPER: emailResult:", JSON.stringify(emailResult, null, 2));

    console.log("=".repeat(80));
    console.log("✅ EMAIL HELPER: Booking email sent successfully");
    console.log("=".repeat(80));

    return emailResult;
  } catch (err) {
    console.error("=".repeat(80));
    console.error("❌ EMAIL HELPER: sendBookingEmail FAILED");
    console.error("❌ EMAIL HELPER: Error message:", err.message);
    console.error("❌ EMAIL HELPER: Error stack:", err.stack);
    console.error("❌ EMAIL HELPER: Error details:", err);
    console.error("=".repeat(80));
    throw err;
  }
};

export const sendSellBookingEmail = async (bookingRef, transactionId, context = {}) => {
  console.log("=".repeat(80));
  console.log("📧 SELL EMAIL HELPER: sendSellBookingEmail called");
  console.log("📧 SELL EMAIL HELPER: bookingRef:", bookingRef);
  console.log("📧 SELL EMAIL HELPER: transactionId:", transactionId);
  console.log("=".repeat(80));
 
  try {
    // ── 1. Fetch & validate booking details ───────────────────────────────────
    const bookingDetails = await _fetchAndValidateBookingDetails(bookingRef, context);
    if (!bookingDetails) return null;
 
    // ── 2. Guard: SELL bookings only ──────────────────────────────────────────
    if (!_isSell(bookingDetails)) {
      console.log("ℹ️ SELL EMAIL HELPER: Skipping — bookingType is not SELL, got:", bookingDetails.bookingInfo?.bookingType);
      return null;
    }
 
    // ── 3. Fetch DB record ─────────────────────────────────────────────────────
    const booking = await _fetchBookingRecord(bookingRef);
    if (!booking) return null;
 
    if (!booking.userId) {
      console.error("❌ SELL EMAIL HELPER: userId is missing on booking record");
      console.error("❌ SELL EMAIL HELPER: If this is an agent booking, use sendSellBookingEmailAgent instead");
      return null;
    }
 
    // ── 4. Fetch user profile ──────────────────────────────────────────────────
    const userProfile = await _fetchUserProfile(booking.userId, context);
 
    // ── 5. Build payload & send ────────────────────────────────────────────────
    const emailData = _buildEmailData(bookingRef, transactionId, bookingDetails, userProfile);
    const result = await sendSellBookingConfirmationEmail(emailData);
 
    console.log("✅ SELL EMAIL HELPER: sendSellBookingEmail done | userSent:", result.userEmailSent, "| adminSent:", result.adminEmailSent);
    return result;
  } catch (err) {
    console.error("❌ SELL EMAIL HELPER: sendSellBookingEmail FAILED:", err.message);
    console.error(err.stack);
    throw err;
  }
};
 
// ─────────────────────────────────────────────────────────────────────────────
// sendSellBookingEmailAgent
// Use this for agent bookings — falls back to agentId when userId is null
// ─────────────────────────────────────────────────────────────────────────────
export const sendSellBookingEmailAgent = async (bookingRef, transactionId, context = {}) => {
  console.log("=".repeat(80));
  console.log("📧 SELL EMAIL HELPER: sendSellBookingEmailAgent called");
  console.log("📧 SELL EMAIL HELPER: bookingRef:", bookingRef);
  console.log("📧 SELL EMAIL HELPER: transactionId:", transactionId);
  console.log("=".repeat(80));
 
  try {
    // ── 1. Fetch & validate booking details ───────────────────────────────────
    const bookingDetails = await _fetchAndValidateBookingDetails(bookingRef, context);
    if (!bookingDetails) return null;
 
    // ── 2. Guard: SELL bookings only ──────────────────────────────────────────
    if (!_isSell(bookingDetails)) {
      console.log("ℹ️ SELL EMAIL HELPER: Skipping — bookingType is not SELL, got:", bookingDetails.bookingInfo?.bookingType);
      return null;
    }
 
    // ── 3. Fetch DB record ─────────────────────────────────────────────────────
    const booking = await _fetchBookingRecord(bookingRef);
    if (!booking) return null;
 
    // ✅ Prefer userId, fall back to agentId
    const resolvedId = booking.userId || booking.agentId;
    if (!resolvedId) {
      console.error("❌ SELL EMAIL HELPER: Neither userId nor agentId found on booking record");
      return null;
    }
    console.log(`✅ SELL EMAIL HELPER: Resolved ID (${booking.userId ? "userId" : "agentId"}):`, resolvedId);
 
    // ── 4. Fetch user profile ──────────────────────────────────────────────────
    const userProfile = await _fetchUserProfile(resolvedId, context);
 
    // ── 5. Build payload & send ────────────────────────────────────────────────
    const emailData = _buildEmailData(bookingRef, transactionId, bookingDetails, userProfile);
    const result = await sendSellBookingConfirmationEmail(emailData);
 
    console.log("✅ SELL EMAIL HELPER: sendSellBookingEmailAgent done | userSent:", result.userEmailSent, "| adminSent:", result.adminEmailSent);
    return result;
  } catch (err) {
    console.error("❌ SELL EMAIL HELPER: sendSellBookingEmailAgent FAILED:", err.message);
    console.error(err.stack);
    throw err;
  }
};
 
// ─────────────────────────────────────────────────────────────────────────────
// PRIVATE HELPERS (not exported)
// ─────────────────────────────────────────────────────────────────────────────
 
async function _fetchAndValidateBookingDetails(bookingRef, context) {
  console.log("📋 SELL EMAIL HELPER: Step 1 — Fetching booking details for:", bookingRef);

  const result = await BookingDetailsService.getBookingDetails(bookingRef, context);

  if (!result) {
    console.error("❌ SELL EMAIL HELPER: BookingDetailsService returned null/undefined");
    return null;
  }
const data = result.data || result;

if (!data) {
  console.error("❌ No data returned");
  return null;
}
  //const data = result.data;

  const valid =
    data?.bookingInfo &&
    data?.travellerDetails &&
    data?.payments;

  if (!valid) {
    console.error("❌ SELL EMAIL HELPER: Booking details missing required sections:", {
      bookingInfo:      !!data?.bookingInfo,
      travellerDetails: !!data?.travellerDetails,
      payments:         !!data?.payments,
    });
    return null;
  }

  console.log("✅ SELL EMAIL HELPER: Booking details valid");

  return data; // ✅ IMPORTANT
}
 
function _isSell(bookingDetails) {
  return (bookingDetails.bookingInfo?.bookingType || "").toUpperCase() === "SELL";
}
 
async function _fetchBookingRecord(bookingRef) {
  console.log("📋 SELL EMAIL HELPER: Step 2 — Fetching DB record for:", bookingRef);
 
  const booking = await Booking.findOne({ where: { bookingRef } });
 
  if (!booking) {
    console.error("❌ SELL EMAIL HELPER: No booking found in DB for ref:", bookingRef);
    return null;
  }
 
  console.log("✅ SELL EMAIL HELPER: DB record found | userId:", booking.userId, "| agentId:", booking.agentId);
  return booking;
}
 
async function _fetchUserProfile(userId, context) {
  console.log("📋 SELL EMAIL HELPER: Step 3 — Fetching user profile for id:", userId);
 
  const defaults = {
    userName:    "Guest User",
    userEmail:   "noreply@ggsforex.com",
    userMobile:  "N/A",
    userAddress: "N/A",
  };
 
  try {
    const url = `${process.env.USER_SERVICE_URL}/api/v1/admin/users/${userId}`;
    console.log("📋 SELL EMAIL HELPER: Calling user service:", url);
 
    const res = await axios.get(url, {
      headers: { Authorization: context.token || "" },
    });
 
    const pd = res.data?.data?.personalDetails;
    const da = res.data?.data?.deliveryAddress;
 
    if (!pd) {
      console.warn("⚠️ SELL EMAIL HELPER: personalDetails not found — using fallback values");
      return defaults;
    }
 
    let userAddress = defaults.userAddress;
    if (da?.streetAddress) {
      userAddress = [da.streetAddress, da.city, da.state, da.pincode, da.country]
        .filter(Boolean)
        .join(", ");
    } else if (pd.address) {
      userAddress = pd.address;
    }
 
    const profile = {
      userName:    pd.fullName    || defaults.userName,
      userEmail:   pd.email       || defaults.userEmail,
      userMobile:  pd.phoneNumber || defaults.userMobile,
      userAddress,
    };
 
    console.log("✅ SELL EMAIL HELPER: User profile fetched:", { userName: profile.userName, userEmail: profile.userEmail });
    return profile;
  } catch (err) {
    console.error("⚠️ SELL EMAIL HELPER: User service call failed — using fallback values");
    console.error("   Error:", err.message);
    console.error("   Status:", err.response?.status);
    return defaults;
  }
}
 


function _buildEmailData(bookingRef, transactionId, bookingDetails, userProfile) {
  console.log("📋 SELL EMAIL HELPER: Step 4 — Building emailData payload");
 
  const strip = (val) => (val || "0").toString().replace(/[₹,]/g, "").trim();

  console.log("🔥 DEBUG bookingInfo inside builder:", bookingDetails.bookingInfo);
 
  return {
    // Meta
    bookingRef,
    bookingDate:   bookingDetails.bookingInfo?.bookingDate || moment().format("MMM DD, YYYY"),
 
    // User (spread from fetched profile)
    userName:    userProfile.userName,
    userEmail:   userProfile.userEmail,
    userMobile:  userProfile.userMobile,
    userAddress: userProfile.userAddress,
 
    // // Traveller
    // travellerName:     bookingDetails.travellerDetails?.travellerName     || "N/A",
    // travellerPassport: bookingDetails.travellerDetails?.passportNumber    || "N/A",
    // travelCountry:     bookingDetails.travellerDetails?.travellingCountry || "N/A",
    // remitterName:      bookingDetails.travellerDetails?.remitterName      || "N/A",
    // remitterPAN:       bookingDetails.travellerDetails?.remitterPAN       || "N/A",
    // relationship:      bookingDetails.travellerDetails?.relationship      || "N/A",
 
    // Travel & Delivery (always present)
    // dateOfTravel:    bookingDetails.travelDetails?.travelDate      || "N/A",
    // purposeOfTravel: bookingDetails.travelDetails?.purposeOfTravel || "N/A",
    // deliveryMode:    bookingDetails.travelDetails?.deliveryMode    || "N/A",
    // deliveryAddress: bookingDetails.travelDetails?.deliveryAddress || "N/A",
    // deliveryPincode: bookingDetails.travelDetails?.deliveryPincode || "N/A",

customerName: bookingDetails.bookingInfo?.customerName || "N/A",
customerEmail: bookingDetails.bookingInfo?.customerEmail || "N/A",
customerPhoneNumber: bookingDetails.bookingInfo?.customerPhoneNumber || "N/A",

deliverySaleDetails: bookingDetails.bookingInfo?.deliverySaleDetails || {},
 
    // Order
    currency:      bookingDetails.bookingInfo?.currencyTo    || "N/A",
    forexQuantity: bookingDetails.bookingInfo?.forexQuantity || "0",
    bookingType:   bookingDetails.bookingInfo?.bookingType   || "SELL",
    rate:          strip(bookingDetails.bookingInfo?.rate),
    product:       bookingDetails.bookingInfo?.product       || "N/A",
    transactionId: transactionId || bookingDetails.bookingInfo?.transactionId || "N/A",
 
    // Payments (TCS always present)
    totalINR:        strip(bookingDetails.payments?.forexValue),
    gst:             strip(bookingDetails.payments?.gst),
    tcs:             strip(bookingDetails.payments?.tcs),
    serviceCharges:  strip(bookingDetails.payments?.serviceCharges),
    deliveryCharges: strip(bookingDetails.payments?.deliveryCharges),
    grandTotal:      strip(bookingDetails.payments?.grandTotal),
    paymentStatus:   bookingDetails.payments?.paymentStatus || "Paid",
  };
}


export default { sendBookingEmail ,sendBookingEmailAgent,sendSellBookingEmail };

//Test2