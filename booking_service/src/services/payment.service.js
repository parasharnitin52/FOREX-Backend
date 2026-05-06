import axios from "axios";

const CF_APP_ID = process.env.CF_APP_ID;
const CF_SECRET_KEY = process.env.CF_SECRET_KEY;
const CF_API_URL = process.env.CF_API_URL || "https://sandbox.cashfree.com/pg/orders";

if (!CF_APP_ID || !CF_SECRET_KEY) {
  console.error("❌ Missing Cashfree credentials in .env file");
}

export const createCashfreeOrder = async (bookingRef, amount, customer) => {
  try {
    const orderId = `ORD_${Date.now()}_${bookingRef}`.substring(0, 50);

    const payload = {
      order_id: orderId,
      order_amount: Number(amount).toFixed(2),
      order_currency: "INR",
      customer_details: {
        customer_id: customer?.id || bookingRef,
        customer_name: customer?.name || "Guest User",
        customer_email: customer?.email || "guest@example.com",
        customer_phone: customer?.phone || "9999999999",
      },
      order_meta: {
        return_url: `${process.env.REACT_APP_BASE_URL}/payment/success?order_id=${orderId}` || `http://localhost:3000/payment/success?order_id=${orderId}`,
        notify_url: `${process.env.BOOKING_URL}/api/payments/webhook` || `http://localhost:8082/api/payments/webhook`,
        
      },
    };

    const headers = {
      "x-client-id": CF_APP_ID,
      "x-client-secret": CF_SECRET_KEY,
      "x-api-version": "2025-01-01",
      "Content-Type": "application/json",
    };

    console.log("📤 Creating Cashfree order:", orderId);
    const response = await axios.post(CF_API_URL, payload, { headers });

    if (!response.data?.payment_session_id) {
      throw new Error("Cashfree returned invalid response");
    }

    console.log("✅ Cashfree order created:", response.data.order_id);

    return {
      order_id: response.data.order_id,
      payment_session_id: response.data.payment_session_id,
      amount: Number(amount),
      currency: "INR",
    };
  } catch (error) {
    console.error("❌ Cashfree API Error:", error.response?.data || error.message);
    throw new Error(`Cashfree Error: ${error.response?.data?.message || error.message}`);
  }
};