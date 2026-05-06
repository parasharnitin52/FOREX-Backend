import { Booking, Payment } from "../db/models.js";
import { Op, fn, col, literal } from "sequelize";
import axios from "axios";
import { exportToCSV } from "../utils/csvexporter.js";

const USER_SERVICE_URL = process.env.USER_SERVICE_URL;

// 🧾 Common Date Utility
const getDateRange = (startDate, endDate) => {
  const start = startDate ? new Date(startDate + "T00:00:00.000Z") : new Date("1970-01-01");
  const end = endDate ? new Date(endDate + "T23:59:59.999Z") : new Date();
  return { start, end };
};

// 1️⃣ Earnings Summary
export const getEarningsSummary = async (query = {}) => {
  const { startDate, endDate } = query;
  const { start, end } = getDateRange(startDate, endDate);

  // Get all PAID bookings
  const paidBookings = await Booking.findAll({
    where: {
      createdAt: { [Op.between]: [start, end] },
    },
    include: [
      {
        model: Payment,
        as: "payment",
        where: { paymentStatus: "PAID" },
        required: true,
        attributes: ["amount"],
      },
    ],
    attributes: ["commissionEarned", "forexAmount"],
    raw: true,
  });

  // Calculate totalPlatformEarnings = sum of (commissionEarned * forexAmount) for PAID bookings
  const totalPlatformEarnings = paidBookings.reduce((sum, booking) => {
    const commission = parseFloat(booking.commissionEarned || 0);
    const forex = parseFloat(booking.forexAmount || 0);
    return sum + (commission * forex);
  }, 0);

  // Calculate avgMarginPerBooking = sum of commissionEarned for PAID bookings
  const totalCommissionEarned = paidBookings.reduce((sum, booking) => {
    return sum + parseFloat(booking.commissionEarned || 0);
  }, 0);

  const totalBookings = paidBookings.length;

  // Calculate total transaction volume from PAID payments
  const totalTransactionVolume = paidBookings.reduce((sum, booking) => {
    return sum + parseFloat(booking["payment.amount"] || 0);
  }, 0);

  const averageBookingValue = totalBookings ? totalTransactionVolume / totalBookings : 0;

  return {
    totalTransactionVolume: Number(totalTransactionVolume),
    averageBookingValue: Number(averageBookingValue),
    totalPlatformEarnings: Number(totalPlatformEarnings.toFixed(2)),
   // avgMarginPerBooking: Number(totalCommissionEarned.toFixed(2)),
   avgMarginPerBooking: totalBookings ? Number((totalCommissionEarned / totalBookings).toFixed(2)) : 0,

  };
};

// 2️⃣ Monthly Revenue Chart (with year filter)
export const getMonthlyRevenueChart = async (year) => {
  const currentYear = year || new Date().getFullYear();

  const start = new Date(`${currentYear}-01-01T00:00:00Z`);
  const end = new Date(`${currentYear}-12-31T23:59:59Z`);

  const wherePayment = {
    paymentStatus: "PAID",
    createdAt: { [Op.between]: [start, end] },
  };

  const monthlyRevenueRaw = await Payment.findAll({
    where: wherePayment,
    attributes: [
      [fn("to_char", fn("date_trunc", "month", col("createdAt")), "YYYY-MM"), "month"],
      [fn("SUM", col("amount")), "totalRevenue"],
    ],
    group: [literal("1")],
    order: [[literal("month"), "ASC"]],
    raw: true,
  });

  const months = Array.from({ length: 12 }, (_, i) =>
    `${currentYear}-${String(i + 1).padStart(2, "0")}`
  );

  const monthlyRevenue = months.map((m) => {
    const data = monthlyRevenueRaw.find(r => r.month === m);
    return { month: m, totalRevenue: Number(data?.totalRevenue || 0) };
  });

  return monthlyRevenue;
};

// 3️⃣ Top Currency Pairs (with month + year filters)
export const getTopCurrencyPairs = async (year, month) => {
  const start = new Date(`${year}-${String(month).padStart(2, "0")}-01T00:00:00Z`);
  const end = new Date(start);
  end.setMonth(end.getMonth() + 1);

  const whereBooking = {
    createdAt: { [Op.between]: [start, end] },
    currencyTo: { [Op.ne]: null },
  };

  const topPairsRaw = await Booking.findAll({
    where: whereBooking,
    attributes: [
      [fn("CONCAT", col("currencyFrom"), "-", col("currencyTo")), "pair"],
      [fn("COUNT", col("id")), "count"],
    ],
    group: ["pair"],
    order: [[literal("count"), "DESC"]],
    limit: 5,
    raw: true,
  });

  const totalPairCount = topPairsRaw.reduce((a, p) => a + parseInt(p.count), 0);
  return topPairsRaw.map(p => ({
    pair: p.pair,
    percent: totalPairCount ? ((p.count / totalPairCount) * 100).toFixed(2) : 0,
  }));
};

// 4️⃣ Transactions (Paginated)
export const getTransactions = async (query = {}, token = "") => {
  const { startDate, endDate, page = 1, limit = 10 } = query;
  const { start, end } = getDateRange(startDate, endDate);

  const whereBooking = { createdAt: { [Op.between]: [start, end] } };
  const wherePayment = { paymentStatus: "PAID" };
  const offset = (page - 1) * limit;

  const bookings = await Booking.findAll({
    where: whereBooking,
    include: [
      {
        model: Payment,
        as: "payment",
        required: true,
        where: wherePayment,
        attributes: ["transactionId", "amount", "method", "createdAt"],
      },
    ],
    order: [["createdAt", "DESC"]],
    offset,
    limit: Number(limit),
    raw: false,
  });

  const transactions = await Promise.all(
    bookings.map(async (b) => {
      const payment = b.payment || null;
      const customerId = b.userId || b.agentId;
      let customerName = null;

      if (customerId && token) {
        try {
          const userRes = await axios.get(`${USER_SERVICE_URL}/api/v1/admin/user/${customerId}`, {
            headers: { Authorization: token },
          });
          customerName = userRes.data?.data?.personalDetails?.fullName || null;
        } catch (err) {
          console.error(`Error fetching user for ID ${customerId}:`, err.message);
        }
      }

      // adminMargin is commissionEarned from booking
      const adminMargin = parseFloat(b.commissionEarned || 0);
      
      // adminEarning = forexAmount * commissionEarned
      const forexAmount = parseFloat(b.forexAmount || 0);
      const adminEarning = (forexAmount * adminMargin).toFixed(2);

      const amount = parseFloat(payment?.amount || 0);
      const formattedDate = payment?.createdAt 
  ? new Date(payment.createdAt).toISOString().replace('T', ' ').substring(0, 19)
  : "N/A";

      return {
        transactionId: payment?.transactionId || null,
        bookingRef: b.bookingRef,
        customerName,
        product: b.product,
        currencyTo: b.currencyTo,
        amount,
        adminMargin: adminMargin.toFixed(2),
        adminEarning,
        paymentMethod: payment?.method || null,
        paymentCreatedAt:  formattedDate || null,
      };
    })
  );

  const total = await Booking.count({
    where: whereBooking,
    include: [{ model: Payment, as: "payment", where: wherePayment }],
  });

  return {
    transactions,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const exportTransactionsCSV = async (query = {}, token = "") => {
  // Fetch all transactions ignoring pagination
  const { transactions } = await getTransactions({ ...query, page: 1, limit: 1000000 }, token);

  const fields = [
    "transactionId",
    "bookingRef",
    "customerName",
    "product",
    "currencyTo",
    "amount",
    "adminMargin",
    "adminEarning",
    "paymentMethod",
    "paymentCreatedAt",
  ];

  // Returns CSV buffer/string
  return exportToCSV(transactions, fields);
};