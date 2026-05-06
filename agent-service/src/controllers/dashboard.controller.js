

import { fetchBookings } from "../services/bookingapi.js";
import { getDateRange, toISOWithOffset } from "../utils/datehelper.js";
import { logAudit } from "../utils/logaudit.js";
import {  Agent} from "../config/db.js";


export const getDashboardData = async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    const agentId = req.userId;

    if (!token || !agentId) {
      return res.status(400).json({
        statusCode: 400,
        data: {},
        message: "Missing token or agent ID",
        success: false,
      });
    }

    let { startDate, endDate, range } = req.query;

    // 🔧 Date range setup
    if (range) {
      const rangeDates = getDateRange(range);
      startDate = rangeDates.startWithOffset;
      endDate = rangeDates.endWithOffset;
    }

    const { count, rows } = await fetchBookings(agentId, startDate, endDate, token);

    // ---- 📊 Dashboard Stats ----
    //const { count, rows } = await fetchBookings(agentId, startDate, endDate, token);

    const bookings = rows || []; // use this as your bookings array!

    const qualifiedStatuses = ["CONFIRMED", "DOCUMENTS_UPLOADED", "APPROVED", "DELIVERED"];
    const reviewedStatus = ["REVIEWED", "PENDING"];

    // 1. Total qualified bookings
    const totalBookings = count || bookings.length;

    // 2️⃣ Earnings = sum(agentCommission) for qualified statuses
    const qualifiedBookings = bookings.filter(b => qualifiedStatuses.includes(b.status));
    const earnings = qualifiedBookings.reduce(
      (sum, b) => sum + Number(b.agentCommission || 0),
      0
    );

    // 3️⃣ Commission Rate Average = earnings / count(qualifiedBookings)
    const commissionRateAvg =
      qualifiedBookings.length > 0 ? earnings / qualifiedBookings.length : 0;

    // 4️⃣ Pending payouts = sum(grandtotal) for reviewed statuses
    const pendingPayouts = bookings
      .filter(b => reviewedStatus.includes(b.status))
      .reduce((sum, b) => sum + Number(b.grandtotal || 0), 0);

    const stats = {
      totalBookings,
      earnings,
      commissionRateAvg,
      pendingPayouts,
    };


    // ---- 📈 Order Summary Graph ----
    // ---- 📈 Order Summary Graph ----
    const dailySummary = {};

    bookings.forEach(b => {
      const dateKey = new Date(b.date).toISOString().split("T")[0];
      if (!dailySummary[dateKey]) dailySummary[dateKey] = { buy: 0, sell: 0 };

      if (b.serviceType === "BUY") dailySummary[dateKey].buy += 1;
      if (b.serviceType === "SELL") dailySummary[dateKey].sell += 1;
    });

    const orderGraph = Object.entries(dailySummary).map(([date, val]) => ({
      date,
      buyOrders: val.buy,
      sellOrders: val.sell,
    }));
    // ---- 📋 Recent Bookings (for table) ----
    const recentBookings = rows
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 5)
      .map(b => ({
        bookingId: b.bookingId,
        currencyTo:b.currencyTo,
        customerName: b.travellerName || "NA",
        mobile: b.agentMobile || "NA",
        product: b.product || "NA",
        forexAmount: b.forexAmount || "NA",
        amount: b.amount || "NA",
        rate: typeof b.rate === "object" ? b.rate.rate : b.rate,
        serviceType: b.serviceType || "NA",
        date: b.date,
        status: b.status || "NA",
      }));

      const agent = await Agent.findOne({
  where: { userId: agentId },
  attributes: ["verification_status"],
  raw: true
});

const verificationStatus = agent?.verification_status || "Pending";


    await logAudit({
      userId: agentId,
      userName: req.userName,        // Ensure this is set or use req.user.fullName
      userType: req.user?.role || "Agent",
      activity: "Fetched agent dashboard data"
    });

    return res.status(200).json({
      statusCode: 200,
      data: {
        stats,
        orderGraph,
        verificationStatus,
        recentBookings,
        appliedRange: range || null,
        appliedStartDate: startDate || null,
        appliedEndDate: endDate || null,
      },
      message: "Dashboard data fetched successfully",
      success: true,
    });
  } catch (err) {
    console.error("Dashboard Error:", err.message);
    return res.status(500).json({
      statusCode: 500,
      data: {},
      message: "Failed to fetch dashboard data",
      success: false,
    });
  }
};




