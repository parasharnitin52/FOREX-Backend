import { Booking, Payment } from "../db/models.js";
import { Op } from "sequelize";
import axios from "axios";
import { exportToCSV } from "../utils/csvexporter.js";

const USER_SERVICE_URL = process.env.USER_SERVICE_URL;
const AGENT_SERVICE_URL = process.env.AGENT_SERVICE_URL;

class PaymentDashboardService {
  // ===================== 🔹 1. Get Bar Chart Data =====================
   async getBarChartData(agentId, { startDate, endDate }) {
    const monthNames = [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
    ];
    const monthlyTotals = {};
    monthNames.forEach(m => (monthlyTotals[m] = 0));

    const qualifiedStatuses = [
      "CONFIRMED", "DOCUMENTS_UPLOADED", "APPROVED", "DELIVERED"
    ];
    const whereFilter = {
      agentId,
      status: { [Op.in]: qualifiedStatuses }
    };
    if (startDate && endDate) {
      whereFilter.createdAt = {
        [Op.between]: [new Date(startDate), new Date(endDate)]
      };
    } else {
      const now = new Date();
      const yearStart = new Date(now.getFullYear(), 0, 1);
      const yearEnd = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
      whereFilter.createdAt = { [Op.between]: [yearStart, yearEnd] };
    }

    // Fetch all bookings with the statuses needed
    const bookings = await Booking.findAll({ where: whereFilter });

    // For each booking, add its agentCommission to the month's total
    bookings.forEach(b => {
      const monthIndex = b.createdAt.getMonth();
      const monthName = monthNames[monthIndex];
      monthlyTotals[monthName] += Number(b.agentCommission || 0);
    });

    const barChart = monthNames.map(m => ({
      month: m,
      commission: Number(monthlyTotals[m].toFixed(2))
    }));

    const totalCommission = Number(
      Object.values(monthlyTotals)
        .reduce((a, b) => a + b, 0)
        .toFixed(2)
    );

    return { barChart, totalCommission };
  }



  // ===================== 🔹 2. Get Transactions (Paginated) =====================
  async getTransactions(agentId, { page = 1, limit = 10, token }) {
    const offset = (Number(page) - 1) * Number(limit);

    // ===== Fetch all agent rates =====
    let agentRatesMap = {};
    try {
      const ratesRes = await axios.get(`${AGENT_SERVICE_URL}/api/agent/rates/internal`, {
        headers: { Authorization: token }
      });
      const rates = ratesRes.data?.data?.rates || [];
      rates.forEach(r => {
        const key = `${r.fromCurrency}-${r.toCurrency}`;
        agentRatesMap[key] = r;
      });
    } catch (err) {
      console.error("Error fetching agent rates:", err.message);
    }

    // ===== Fetch all paid bookings =====
    const whereFilter = { agentId };
    const allBookings = await Booking.findAndCountAll({
      where: whereFilter,
      include: [{ model: Payment, as: "payment", where: { paymentStatus: "PAID" }, required: true }],
      order: [["createdAt", "DESC"]],
      offset,
      limit: Number(limit)
    });

    // ===== Format transactions =====
    const transactions = await Promise.all(
      allBookings.rows.map(async b => {
        let customerName = null;
        const customerId = b.userId || b.agentId;
        if (customerId && token) {
          try {
            const userRes = await axios.get(`${USER_SERVICE_URL}/v1/auth/user/profile/${customerId}`, {
              headers: { Authorization: token },
            });
            customerName = userRes.data?.data?.fullName || null;
          } catch (err) {
            console.error(`Error fetching user for ID ${customerId}:`, err.message);
          }
        }

        const key = `${b.currencyFrom}-${b.currencyTo}`;
        const rate = agentRatesMap[key] || {};
        let agentMargin = 0;
        if (b.orderType === "BUY") {
          agentMargin = parseFloat(rate?.agentMarginBuy);
        } else if (b.orderType === "SELL") {
          agentMargin = parseFloat(rate?.agentMarginSell);
        }

        if (isNaN(agentMargin)) agentMargin = 0;


        // if (b.orderType === "BUY") {
        //   agentRate = rate?.agentBuyRate ?? 0; // use DB numeric value directly or 0
        // } else if (b.orderType === "SELL") {
        //   agentRate = rate?.agentSellRate ?? 0;
        // }
        // const agentRate =
        //   b.orderType === "BUY" ? Number(rate.agentBuyRate) : Number(rate.agentSellRate) || 0;
        const amount = parseFloat(b.payment?.amount || 0);
        const forexAmount=parseFloat(b.forexAmount||0);
        const myCommission = forexAmount ? (forexAmount * agentMargin) : 0.0;

        return {
          transactionId: b.payment?.transactionId || b.payment?.id,
          bookingRef: b.bookingRef,
          customerName: customerName || "null",
          product: b.payment?.product || null,
          currencyTo: b.currencyTo || "INR",
          amount,
          agentMarginPercentage: `${agentMargin.toFixed(2)}%`,
          // myCommission: parseFloat(myCommission),
          myCommission: Number(myCommission.toFixed(2)),
          paymentMethod: b.payment?.method || null,
          paymentCreatedAt: b.payment?.createdAt || null
        };
      })
    );

    const totalAgentEarnings = transactions.reduce((sum, t) => sum + (t.myCommission || 0), 0);

    return {
      totalAgentEarnings,
      transactions: {
        total: allBookings.count,
        page: Number(page),
        limit: Number(limit),
        rows: transactions
      }
    };
  }
}

export default new PaymentDashboardService();






// import { Booking, Payment } from "../db/models.js";
// import { Op } from "sequelize";
// import axios from "axios";

// const USER_SERVICE_URL = process.env.USER_SERVICE_URL;
// const AGENT_SERVICE_URL = process.env.AGENT_SERVICE_URL;

// class PaymentDashboardService {
//   async getAgentDashboard(agentId, { page = 1, limit = 10, startDate, endDate, token }) {
//     const offset = (Number(page) - 1) * Number(limit);

//     // ===== Fetch all agent rates once =====
//     let agentRatesMap = {};
//     try {
//       const ratesRes = await axios.get(`${AGENT_SERVICE_URL}/api/agent/rates`, {
//         headers: { Authorization: token }
//       });
//       const rates = ratesRes.data?.data?.rates || [];
//       rates.forEach(r => {
//         const key = `${r.fromCurrency}-${r.toCurrency}`;
//         agentRatesMap[key] = r;
//       });
//     } catch (err) {
//       console.error("Error fetching agent rates:", err.message);
//     }

//     // ===== Bar chart: 12 months in chronological order =====
//     const monthNames = [
//       "Jan", "Feb", "Mar", "Apr", "May", "Jun",
//       "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
//     ];
//     const monthlyEarnings = {};
//     monthNames.forEach(m => monthlyEarnings[m] = 0);

//     const whereFilter = { agentId };
//     if (startDate && endDate) {
//       whereFilter.createdAt = { [Op.between]: [new Date(startDate), new Date(endDate)] };
//     }

//     const allBookingsRaw = await Booking.findAll({
//       where: whereFilter,
//       include: [{ model: Payment, as: "payment", where: { paymentStatus: "PAID" }, required: true }],
//       order: [["createdAt", "ASC"]]
//     });

//     // Calculate monthly myCommission for bar chart
//     allBookingsRaw.forEach(b => {
//       const key = `${b.currencyFrom}-${b.currencyTo}`;
//       const rate = agentRatesMap[key] || {};
//       const agentRate = b.orderType === "BUY" ? Number(rate.agentBuyRate) : Number(rate.agentSellRate) || 0;
//       const amount = parseFloat(b.payment?.amount || 0);
//       const myCommission = amount ? ((amount * agentRate) / 100) : 0;

//       const monthIndex = b.createdAt.getMonth();
//       const monthName = monthNames[monthIndex];
//       monthlyEarnings[monthName] += myCommission;
//     });

//     const barChart = monthNames.map(m => ({
//       month: m,
//       totalEarnings: monthlyEarnings[m].toFixed(2)
//     }));

//     // ===== Transactions: paginated =====
//     const allBookings = await Booking.findAndCountAll({
//       where: whereFilter,
//       include: [{ model: Payment, as: "payment", where: { paymentStatus: "PAID" }, required: true }],
//       order: [["createdAt", "ASC"]],
//       offset,
//       limit: Number(limit)
//     });

//     const transactions = await Promise.all(
//       allBookings.rows.map(async b => {
//         // Customer name
//         let customerName = null;
//         const customerId = b.userId || b.agentId;
//         if (customerId && token) {
//           try {
//             const userRes = await axios.get(`${USER_SERVICE_URL}/v1/auth/user/profile/${customerId}`, {
//               headers: { Authorization: token },
//             });
//             customerName = userRes.data?.data?.fullName || null;
//           } catch (err) {
//             console.error(`Error fetching user for ID ${customerId}:`, err.message);
//           }
//         }

//         // Agent rate from pre-fetched map
//         const key = `${b.currencyFrom}-${b.currencyTo}`;
//         const rate = agentRatesMap[key] || {};
//         const agentRate = b.orderType === "BUY" ? Number(rate.agentBuyRate) : Number(rate.agentSellRate) || 0;

//         const amount = parseFloat(b.payment?.amount || 0);
//         const myCommission = amount ? ((amount * agentRate) / 100).toFixed(2) : "0.00";
//         const agentMarginPercentage = agentRate ? agentRate.toFixed(2) : "0.00";

//         return {
//           transactionId: b.payment?.transactionId || b.payment?.id,
//           bookingRef: b.bookingRef,
//           customerName: customerName || "null",
//           product: b.payment?.product || null,
//           currencyTo: b.currencyTo || "INR",
//           amount,
//           //agentMargin: agentRate,
//           agentMarginPercentage: `${agentMarginPercentage}%`,
//           myCommission: parseFloat(myCommission),
//           paymentMethod: b.payment?.method || null,
//           paymentCreatedAt: b.payment?.createdAt || null
//         };
//       })
//     );

//     const totalAgentEarnings = transactions.reduce((sum, t) => sum + (t.myCommission || 0), 0);

//     return {
//       barChart,
//       totalAgentEarnings,
//       transactions: {
//         total: allBookings.count,
//         page: Number(page),
//         limit: Number(limit),
//         rows: transactions
//       }
//     };
//   }
// }

// export default new PaymentDashboardService();






// import { Booking, Payment, } from "../db/models.js";
// import { Op } from "sequelize";

// class PaymentDashboardService {
//     async getAgentDashboard(agentId, { page = 1, limit = 10, startDate, endDate }) {
//         const offset = (Number(page) - 1) * Number(limit);

//         // ===== Bar chart: 12 months in chronological order =====
//         const monthNames = [
//             "Jan", "Feb", "Mar", "Apr", "May", "Jun",
//             "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
//         ];

//         const commissions = {};
//         monthNames.forEach(m => commissions[m] = 0);

//         // Fetch bookings for bar chart (ignore pagination)
//         const whereBar = { agentId };
//         if (startDate && endDate) {
//             whereBar.createdAt = { [Op.between]: [new Date(startDate), new Date(endDate)] };
//         }

//         const bookingsBar = await Booking.findAll({
//             where: whereBar,
//             include: [{ model: Payment, as: "payment" }],
//             order: [["createdAt", "ASC"]]
//         });

//         bookingsBar.forEach(b => {
//             const monthIndex = b.createdAt.getMonth(); // 0 = Jan
//             const monthName = monthNames[monthIndex];
//             commissions[monthName] += Number(b.commissionEarned || 0);
//         });

//         const barChart = monthNames.map(m => ({
//             month: m,
//             totalCommission: commissions[m] || 0
//         }));

//         // ===== Transactions: paginated =====
//         const whereTrans = { agentId };
//         if (startDate && endDate) {
//             whereTrans.createdAt = { [Op.between]: [new Date(startDate), new Date(endDate)] };
//         }

//         const allBookings = await Booking.findAndCountAll({
//             where: whereTrans,
//             include: [
//                 { model: Payment, as: "payment" },
//                 //{ model: Traveller, as: "traveller" } // Include traveller
//             ],
//             order: [["createdAt", "ASC"]],
//             offset,
//             limit: Number(limit)
//         });

//         // const transactions = allBookings.rows.map(b => ({
//         //   transactionId: b.payment?.id,
//         //   bookingId: b.id,
//         //   travellerName: b.traveller?.travellerName || "-", // Use travellerName
//         //   product: b.payment?.product || null,
//         //   currency: b.currencyFrom || "INR",
//         //   paidAmount: b.payment?.amount || "0.00",
//         //   agentMargin: b.commissionEarned || 0,
//         //   myCommission: b.commissionEarned || 0,
//         //   paymentMethod: b.payment?.method || null,
//         //   date: b.createdAt
//         // }));

//         const transactions = allBookings.rows.map(b => {
//             //console.log(`Booking ${b.id} traveller:`, b.traveller); // <-- log traveller object here

//             return {
//                 transactionId: b.payment?.id,
//                 bookingId: b.id,
//                 travellerName: b.travellerName || "null", // Use travellerName
//                 product: b.payment?.product || null,
//                 currency: b.currencyFrom || "INR",
//                 paidAmount: b.payment?.amount || "0.00",
//                 agentMargin: b.commissionEarned || 0,
//                 myCommission: b.commissionEarned || 0,
//                 paymentMethod: b.payment?.method || null,
//                 date: b.createdAt
//             };
//         });

//         //console.log("Transactions array after mapping:", transactions);


//         return {
//             barChart, // always full 12 months
//             transactions: {
//                 total: allBookings.count,
//                 page: Number(page),
//                 limit: Number(limit),
//                 rows: transactions
//             }
//         };
//     }
// }

// export default new PaymentDashboardService();









