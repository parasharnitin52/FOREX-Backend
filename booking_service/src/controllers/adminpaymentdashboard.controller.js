import { getEarningsSummary,
  getMonthlyRevenueChart,
  getTopCurrencyPairs,
  getTransactions,exportTransactionsCSV } from "../services/adminpaymentdashboard.service.js";

export const earningsSummaryController = async (req, res) => {
  try {
    const data = await getEarningsSummary(req.query);
    res.status(200).json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const monthlyRevenueController = async (req, res) => {
  try {
    const { year } = req.query;
    const data = await getMonthlyRevenueChart(year);
    res.status(200).json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const topCurrencyPairsController = async (req, res) => {
  try {
    const { year, month } = req.query;
    const data = await getTopCurrencyPairs(year, month);
    res.status(200).json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const transactionsController = async (req, res) => {
  try {
    const data = await getTransactions(req.query, req.headers.authorization);
    res.status(200).json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const exportTransactions = async (req, res) => {
  try {
    // ✅ ADD THIS LINE - Pass the authorization token
    const csvData = await exportTransactionsCSV(req.query, req.headers.authorization);

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=transactions.csv");
    res.status(200).send(csvData);
  } catch (error) {
    console.error("CSV Export Error:", error);
    res.status(500).json({ success: false, message: "Failed to export transactions" });
  }
};




// import AdminPaymentDashboardService from "../services/adminpaymentdashboard.service.js";

// export const getAdminDashboardController = async (req, res) => {
//   try {
//     const { page, limit, startDate, endDate } = req.query;
//     const dashboard = await AdminPaymentDashboardService.getAdminDashboard({ page, limit, startDate, endDate });
//     res.status(200).json({ success: true, data: dashboard });
//   } catch (error) {
//     console.error("Admin Dashboard Error:", error);
//     res.status(500).json({ success: false, message: "Failed to fetch admin dashboard" });
//   }
// };
