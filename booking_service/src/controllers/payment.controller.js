// =====================
// PAYMENT CONTROLLER (UPDATED - ALLOWS RETRY FOR UNPAID)
// =====================
import bookingService from "../services/booking.service.js";
import { getGrandTotalByBookingRef, getUserDetailsByID } from "../services/booking.service.js";
import BookingDetailsService from "../services/bookingdetails.service.js";
import { createCashfreeOrder } from "../services/payment.service.js";
import { Payment, Booking } from "../db/models.js";
import axios from "axios";
import { sendBookingEmail } from "../utils/email.helper.js";

export const initiateBookingPayment = async (req, res) => {
  const bookingRef = req.params.bookingRef || req.body.bookingRef;

  if (!bookingRef) {
    return res.status(400).json({
      success: false,
      message: "bookingRef is required",
    });
  }

  try {
    const reqUserSafe = req.user || { role: "ADMIN", sub: null, token: null };

    // 1️⃣ Get booking details for validation
    const bookingData = await BookingDetailsService.getBookingDetails(bookingRef, reqUserSafe);
    if (!bookingData) {
      return res.status(404).json({
        success: false,
        message: `Booking not found for bookingRef: ${bookingRef}`,
      });
    }

    // 2️⃣ Get userId from booking
    const userId = await getUserDetailsByID(bookingRef);
    const USER_SERVICE_URL = process.env.USER_SERVICE_URL;

    // 3️⃣ Fetch user details from User Service
    let userData = {};
    try {
      const userResponse = await axios.get(
        `${USER_SERVICE_URL}/api/v1/admin/users/${userId}` ||
          `http://localhost:8080/api/v1/admin/users/${userId}`
      );
      const user = userResponse.data?.data;

      if (user && user.personalDetails) {
        userData = {
          id: user.id,
          name: user.personalDetails.fullName || "Guest User",
          email: user.personalDetails.email || "test@example.com",
          phone: user.personalDetails.phoneNumber || "9999999999",
        };
      }
    } catch (err) {
      console.error("⚠️ Failed to fetch user details:", err.message);
      userData = {
        id: `CUST_${bookingRef}`,
        name: "Guest User",
        email: "test@example.com",
        phone: "9999999999",
      };
    }

    // 4️⃣ Get Grand Total
    const grandTotal = (await getGrandTotalByBookingRef(bookingRef)) || 100;
    if (!grandTotal || grandTotal <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment amount. Cannot proceed.",
      });
    }

    // 5️⃣ Get product from Booking table
    const booking = await Booking.findOne({ where: { bookingRef } });
    const product = booking?.product || "NA";

    // 6️⃣ Check for existing payment - UPDATED LOGIC
    let existingPayment = await Payment.findOne({ where: { bookingRef } });
    
    if (existingPayment) {
      // ✅ Only prevent duplicate if payment is already PAID
      if (existingPayment.paymentStatus === "PAID") {
        return res.status(409).json({
          success: false,
          message: `Payment already completed for bookingRef: ${bookingRef}`,
        });
      }
      
      // ✅ If UNPAID or FAILED, delete the old record to allow retry
      console.log(`🔄 Deleting old ${existingPayment.paymentStatus} payment for retry:`, bookingRef);
      await existingPayment.destroy();
    }

    // 7️⃣ Create Cashfree order
    let paymentData;
    try {
      paymentData = await createCashfreeOrder(bookingRef, grandTotal, userData);
    } catch (cfError) {
      console.error("❌ Cashfree order creation failed:", cfError.message);
      return res.status(502).json({
        success: false,
        message: "Failed to create Cashfree order",
        details: cfError.message,
      });
    }

    // 8️⃣ Save Payment record
    if (paymentData && paymentData.order_id) {
      await Payment.create({
        bookingRef,
        paymentStatus: "UNPAID",
        amount: grandTotal,
        grand_Total: grandTotal,
        product,
      });

      console.log("✅ Payment record created:", {
        bookingRef,
        cashfreeOrderId: paymentData.order_id,
        amount: grandTotal,
        product,
      });

      return res.status(200).json({
        success: true,
        message: "Payment initiated successfully",
        paymentData: {
          order_id: paymentData.order_id,
          payment_session_id: paymentData.payment_session_id,
          amount: grandTotal,
          currency: "INR",
          product,
        },
      });
    } else {
      throw new Error("Invalid Cashfree response: missing order_id");
    }
  } catch (error) {
    console.error("❌ Payment initiation error:", error);
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

// =====================
// VERIFY PAYMENT
// =====================
export const verifyPayment = async (req, res) => {
  const { orderId } = req.params;

  try {
    const headers = {
      "x-client-id": process.env.CF_APP_ID,
      "x-client-secret": process.env.CF_SECRET_KEY,
      "x-api-version": "2025-01-01",
    };

    const cfApiBase = process.env.REACT_APP_CASHFREE_API || "https://sandbox.cashfree.com";

    const cfResponse = await axios.get(`${cfApiBase}/pg/orders/${orderId}`, { headers });
    const cfPayment = cfResponse.data;

    const bookingRef = orderId.split("_").slice(2).join("_");
    const payment = await Payment.findOne({ where: { bookingRef } });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment record not found",
      });
    }

    const rawMethod = cfPayment?.payment_method || "";
    const formattedMethod = rawMethod.toUpperCase().replace(/\s/g, "_");
    const allowedMethods = [
      "UPI",
      "CREDIT_CARD",
      "DEBIT_CARD",
      "NET_BANKING",
      "PAY_LATER",
      "EMI",
      "CASH_ON_DELIVERY",
    ];
    const finalMethod = allowedMethods.includes(formattedMethod)
      ? formattedMethod
      : null;

    if (cfPayment.order_status === "PAID") {
      await payment.update({
        paymentStatus: "PAID",
        transactionId: cfPayment.cf_payment_id || cfPayment.cf_order_id,
        method: finalMethod,
      });

      await Booking.update(
        { status: "CONFIRMED" },
        { where: { bookingRef } }
      );

      console.log("✅ Payment verified and updated for:", bookingRef);

            // ✅ Send booking confirmation email (single line call)
      const context = {
        token: req.headers.authorization || req.user?.token || "",
      };
      
 sendBookingEmail(
  bookingRef,
  cfPayment.cf_payment_id || cfPayment.cf_order_id,
  { token: req.headers.authorization || "" }
).catch(() => {});


      return res.status(200).json({
        success: true,
        message: "Payment verified successfully",
        data: {
          order_id: cfPayment.order_id,
          cf_payment_id: cfPayment.cf_payment_id || cfPayment.cf_order_id,
          order_amount: cfPayment.order_amount,
          payment_method: finalMethod,
          order_status: "PAID",
        },
      });
    } else {
      await payment.update({
        paymentStatus: cfPayment.order_status || "FAILED",
        method: finalMethod,
      });

      return res.status(400).json({
        success: false,
        message: "Payment not completed",
        status: cfPayment.order_status,
      });
    }
  } catch (error) {
    console.error("❌ Payment verification error:", error.response?.data || error.message);
    res.status(500).json({
      success: false,
      message: "Failed to verify payment",
      error: error.message,
    });
  }
};

// =====================
// WEBHOOK HANDLER
// =====================
export const handleWebhook = async (req, res) => {
  try {
    console.log("📥 Webhook received:", JSON.stringify(req.body, null, 2));

    const { order_id, order_status, payment } = req.body.data || req.body;

    if (!order_id) {
      return res.status(400).json({ message: "Invalid webhook data" });
    }

    const bookingRef = order_id.split("_").slice(2).join("_");
    const paymentRecord = await Payment.findOne({ where: { bookingRef } });

    if (paymentRecord) {
      await paymentRecord.update({
        paymentStatus: order_status === "PAID" ? "PAID" : order_status,
        transactionId: payment?.cf_payment_id || order_id,
        paymentMethod: payment?.payment_method || "UNKNOWN",
      });

      console.log(`✅ Payment updated via webhook: ${bookingRef} -> ${order_status}`);
    }

    if (order_status === "PAID") {
      await Booking.update({ status: "CONFIRMED" }, { where: { bookingRef } });

      sendBookingEmail(
    bookingRef,
    payment?.cf_payment_id || order_id,
    { token: "" }
  ).catch(() => {});

    }

    res.status(200).json({ message: "Webhook processed" });
  } catch (error) {
    console.error("❌ Webhook error:", error);
    res.status(500).json({ message: "Webhook processing failed" });
  }
};


export const triggerBookingEmail = async (req, res) => {
  console.log("=".repeat(100));
  console.log("🚀 EMAIL TRIGGER: triggerBookingEmail endpoint hit!");
  console.log("=".repeat(100));

  try {
    console.log("📋 EMAIL TRIGGER: Request body:", JSON.stringify(req.body, null, 2));
    console.log("📋 EMAIL TRIGGER: Request params:", JSON.stringify(req.params, null, 2));
    console.log("📋 EMAIL TRIGGER: Request query:", JSON.stringify(req.query, null, 2));
    console.log("📋 EMAIL TRIGGER: Authorization header:", req.headers.authorization);

    // Extract data from request
    const { bookingRef, transactionId } = req.body;

    console.log("📋 EMAIL TRIGGER: Extracted bookingRef:", bookingRef);
    console.log("📋 EMAIL TRIGGER: Extracted transactionId:", transactionId);

    // Validation
    if (!bookingRef) {
      console.error("❌ EMAIL TRIGGER: bookingRef is missing!");
      return res.status(400).json({
        success: false,
        message: "bookingRef is required",
      });
    }

    if (!transactionId) {
      console.warn("⚠️ EMAIL TRIGGER: transactionId is missing, using default");
    }

    // Prepare context
    const context = {
      token: req.headers.authorization || req.user?.token || "",
    };

    console.log("📋 EMAIL TRIGGER: Context prepared:", JSON.stringify(context, null, 2));
    console.log("📋 EMAIL TRIGGER: Calling sendBookingEmail...");
    console.log("=".repeat(100));

    // Call the email helper
    const result = await sendBookingEmail(
      bookingRef,
      transactionId || "TEST_TRANSACTION_ID",
      context
    );

    console.log("=".repeat(100));
    console.log("✅ EMAIL TRIGGER: Email sent successfully!");
    console.log("📋 EMAIL TRIGGER: Result:", JSON.stringify(result, null, 2));
    console.log("=".repeat(100));

    return res.status(200).json({
      success: true,
      message: "Booking email sent successfully",
      data: {
        bookingRef,
        transactionId,
        emailResult: result,
      },
    });
  } catch (error) {
    console.error("=".repeat(100));
    console.error("❌ EMAIL TRIGGER: Failed to send booking email");
    console.error("❌ EMAIL TRIGGER: Error message:", error.message);
    console.error("❌ EMAIL TRIGGER: Error stack:", error.stack);
    console.error("❌ EMAIL TRIGGER: Error details:", error);
    console.error("=".repeat(100));

    return res.status(500).json({
      success: false,
      message: "Failed to send booking email",
      error: error.message,
      stack: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
};

/**
 * ROUTE SETUP EXAMPLE
 * Add this to your routes file:
 * 
 * import { triggerBookingEmail } from './utils/email.trigger.js';
 * router.post('/trigger-booking-email', triggerBookingEmail);
 * 
 * Then test with:
 * POST http://localhost:3000/api/trigger-booking-email
 * Body: {
 *   "bookingRef": "your-booking-ref-here",
 *   "transactionId": "your-transaction-id-here"
 * }
 */

export default { triggerBookingEmail };