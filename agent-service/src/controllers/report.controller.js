import Payout from "../models/payout.model.js";
import { exportToCSV } from "../utils/csvexporter.js";
import { Op } from "sequelize";

// Monthly Earnings Chart
export const getMonthlyEarnings = async (req, res) => {
  try {
    const { month, year } = req.query; // optional query params
    const today = new Date();
    const m = month ? parseInt(month) - 1 : today.getMonth();
    const y = year ? parseInt(year) : today.getFullYear();

    const startDate = new Date(y, m, 1);
    const endDate = new Date(y, m + 1, 0, 23, 59, 59);

    const payouts = await Payout.findAll({
      where: {
        agent_id: req.agent.id,
        payout_date: { [Op.between]: [startDate, endDate] }
      }
    });

    const totalEarnings = payouts.reduce((sum, p) => sum + parseFloat(p.amount), 0);
    return res.status(200).json({
      statusCode: 200,
      data: {
        statusCode: 200,
        data: { totalEarnings, payouts },
        message: "Monthly earnings fetched successfully",
        success: true
      },
      message: "Monthly earnings fetched successfully",
      success: true
    });
  } catch (error) {
    //console.error(error);
    return res.status(500).json({
      statusCode: 200,
      data: {
        statusCode: 500,
        data: null,
        message: "Server error",
        success: false
      },
      message: "Server error",
      success: false
    });
  }
};

// Top Currency Pairs by Commission (placeholder)
export const getTopCurrencyPairs = async (req, res) => {
  try {
    // Ideally fetched via Booking Service + Rates
    const topPairs = [
      { currency_pair: "USD/INR", commission: 1200 },
      { currency_pair: "EUR/INR", commission: 800 },
      { currency_pair: "GBP/INR", commission: 500 }
    ];

    return res.status(200).json({
      statusCode: 200,
      data: {
        statusCode: 200,
        data: topPairs,
        message: "Top currency pairs fetched successfully",
        success: true
      },
      message: "Top currency pairs fetched successfully",
      success: true
    });
  } catch (error) {
    //console.error(error);
    return res.status(500).json({
      statusCode: 200,
      data: {
        statusCode: 500,
        data: null,
        message: "Server error",
        success: false
      },
      message: "Server error",
      success: false
    });
  }
};

// Export Earnings as CSV
export const exportEarningsCSV = async (req, res) => {
  try {
    const { start, end } = req.query;
    let whereClause = { agent_id: req.agent.id };

    if (start && end) {
      whereClause.payout_date = { [Op.between]: [new Date(start), new Date(end)] };
    }

    const payouts = await Payout.findAll({
      where: whereClause,
      order: [['createdAt','DESC']]
    });

    const csv = exportToCSV(payouts, [
      "id", "amount", "status", "payment_method", "transaction_id", "payout_date", "createdAt"
    ]);

    res.header('Content-Type', 'text/csv');
    res.attachment(`earnings_${req.agent.id}.csv`);
    return res.send(csv);
  } catch (error) {
    //console.error(error);
    return res.status(500).json({
      statusCode: 200,
      data: {
        statusCode: 500,
        data: null,
        message: "Server error",
        success: false
      },
      message: "Server error",
      success: false
    });
  }
};
