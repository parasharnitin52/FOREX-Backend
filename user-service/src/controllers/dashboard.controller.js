import {
  dashboardSummaryService,
  totalPaymentsService,
  orderSummaryService,
  recentBookingsService
} from "../services/dashboard.service.js";

/**
 * GET /dashboard/summary
 * Query params: startDate, endDate (ISO format)
 */
export const getDashboardSummary = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ message: "startDate and endDate are required" });
    }

    const config = { headers: { Authorization: req.headers.authorization } };

    // 1️⃣ Get filtered bookings & dashboard summary
    const { totalBookings, activeCurrencies, bookings } = await dashboardSummaryService(
      config,
      startDate,
      endDate
    );

     // 2️⃣ Get total payments
    const totalPayments = await totalPaymentsService(config, startDate, endDate);

    // 2️⃣ Get order summary
    const orderSummary = await orderSummaryService(bookings);

    // 3️⃣ Get recent bookings
    const recentBookings = await recentBookingsService(bookings);

    res.json({
      totalBookings,
      activeCurrencies,
      totalPayments,
      orderSummary,
      recentBookings
    });
  } catch (err) {
    console.error("🔥 Dashboard Controller Error:", err.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};
