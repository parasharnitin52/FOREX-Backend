import { Booking, Payment } from "../db/models.js";
import { Op } from "sequelize";
import moment from "moment";
import { Parser } from "json2csv";
import fs from "fs";
import path from "path";
import { logAudit } from "../utils/logaudit.js";
/**
 * 1️⃣ Commission Graph API
 * GET /api/agent/:agentId/commission-graph
 */


export const getAgentCommissionGraph = async (req, res) => {
  try {
    const { agentId } = req.params;
    const { startDate, endDate } = req.query;

    if (!agentId) {
      return res.status(400).json({ success: false, message: "Agent ID is required" });
    }

    // Set up date range
    const from = startDate ? moment(startDate) : moment().startOf("year");
    const to = endDate ? moment(endDate) : moment().endOf("year");

    // Qualifying statuses
    const qualifiedStatuses = [
      "CONFIRMED", "DOCUMENTS_UPLOADED", "APPROVED", "DELIVERED"
    ];

    // Query Bookings directly, not Payment
    const bookings = await Booking.findAll({
      where: {
        agentId,
        status: { [Op.in]: qualifiedStatuses },
        createdAt: { [Op.between]: [from.toDate(), to.toDate()] },
      },
      attributes: ["agentCommission", "createdAt"]
    });

    // Initialize months
    const monthly = Array(12).fill(0);

    bookings.forEach((b) => {
      const month = moment(b.createdAt).month();
      monthly[month] += Number(b.agentCommission || 0);
    });

    const result = monthly.map((amt, i) => ({
      month: moment().month(i).format("MMM"),
      commission: Number(amt.toFixed(2)),
    }));

     await logAudit({
      userId: req.user?.id,
      userName: req.user?.name,
      userType: req.user?.role ,
      activity: "Agent viewed Earning Dashboard"
    });

    res.json({ success: true, data: result });
  } catch (error) {
    console.error("❌ Error in Commission Graph API:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * 🧾 Get Transactions for Agent (Only CONFIRMED + PAID)
 * GET /api/agent/:agentId/transactions
 */
export const getAgentTransactions = async (req, res) => {
  try {
    const { agentId } = req.params;
    const { startDate, endDate } = req.query;

    if (!agentId)
      return res.status(400).json({ success: false, message: "Agent ID is required" });

   const qualifiedStatuses = ["DELIVERED", "CONFIRMED","DOCUMENTS_UPLOADED", "APPROVED"];

const bookingWhere = {
  agentId,
  status: { [Op.in]: qualifiedStatuses }
};

if (startDate && endDate) {
  bookingWhere.createdAt = { [Op.between]: [new Date(startDate), new Date(endDate)] };
}

const bookings = await Booking.findAll({
  where: bookingWhere,
  raw: true,
  attributes: [
    "bookingRef",
    "travellerName",
    "product",
    "currencyTo",
    "orderType",
    "rate",
    "agentRate",
    "agentCommission",
    "grandTotal"
  ]
});


    if (!bookings.length)
      return res.status(200).json({ success: true, count: 0, data: [] });

    const bookingRefs = bookings.map((b) => b.bookingRef);

    const payments = await Payment.findAll({
      where: {
        bookingRef: { [Op.in]: bookingRefs },
        paymentStatus: "PAID",
      },
      raw: true,
    });

    const paymentMap = new Map(payments.map((p) => [p.bookingRef, p]));

    // Merge results
    const transactions = bookings
      .map((b) => {
        const pay = paymentMap.get(b.bookingRef);
        if (!pay) return null;

        // Ensure numeric, not string or undefined/null
        const rate = Number(b.rate || 0);
        const agentRate = Number(b.agentRate || 0);

        let agentMargin = 0;
        if (b.orderType === "BUY") {
          agentMargin = agentRate - rate;
        } else if (b.orderType === "SELL") {
          agentMargin = rate - agentRate;
        }

         console.log({
  ref: b.bookingRef,
  rate: b.rate,
  agentRate: b.agentRate,
  serviceType: b.serviceType,
  computedBuy: Number(b.agentRate) - Number(b.rate),
  computedSell: Number(b.rate) - Number(b.agentRate),
});



        return {
          bookingRef: b.bookingRef || "NA",
          customerName: b.travellerName || "NA",
          product: b.product || "NA",
          currency: b.currencyTo || "NA",
          agentMargin: Number(agentMargin.toFixed(4)),
          commission: b.agentCommission || 0,
          transactionId: pay.transactionId || "NA",
          paymentMethod: pay.method || "NA",
          paidAmount: b.grandTotal || pay.amount || 0,
          paymentDate: pay.createdAt
            ? new Date(pay.createdAt).toISOString().split("T")[0]
            : "NA",
        };
      })
      .filter(Boolean);
      
       // Audit log before success response
    await logAudit({
      userId: req.user?.id,
      userName: req.user?.name,
      userType: req.user?.role,
      activity: "viewed earning dashboard"
    });

    return res.status(200).json({
      success: true,
      count: transactions.length,
      data: transactions,
    });
  } catch (error) {
    console.error("❌ Error in Transactions API:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * 3️⃣ Export CSV API
 * GET /api/agent/:agentId/export-csv
 */

export const exportAgentTransactionsCSV = async (req, res) => {
  try {
    const { agentId } = req.params;

    if (!agentId) {
      return res.status(400).json({
        success: false,
        message: "Agent ID is required",
      });
    }

    // Step 1: Get all bookings for this agent with valid statuses
    const qualifiedStatuses = ["DELIVERED", "CONFIRMED", "DOCUMENTS_UPLOADED", "APPROVED"];
    const bookings = await Booking.findAll({
      where: {
        agentId,
        status: { [Op.in]: qualifiedStatuses },
      },
      raw: true,
      attributes: [
        "bookingRef",
        "travellerName",
        "product",
        "currencyTo",
        "orderType",
        "rate",
        "agentRate",
        "agentCommission",
        "grandTotal"
      ]
    });

    if (!bookings.length) {
      return res.status(200).json({
        success: true,
        message: "No qualified bookings found for this agent",
        count: 0,
        data: [],
      });
    }

    // Step 2: Extract bookingRefs
    const bookingRefs = bookings.map((b) => b.bookingRef);

    // Step 3: Find paid payments for those bookings
    const paidPayments = await Payment.findAll({
      where: {
        bookingRef: { [Op.in]: bookingRefs },
        paymentStatus: "PAID",
      },
      raw: true,
    });

    const paymentMap = new Map(paidPayments.map((p) => [p.bookingRef, p]));

    // Step 4: Merge booking + payment data with improved margin/commission logic
    const data = bookings
      .map((b) => {
        const pay = paymentMap.get(b.bookingRef);
        if (!pay) return null;

        // Margin logic as used in UI
        const rate = Number(b.rate || 0);
        const agentRate = Number(b.agentRate || 0);

        let agentMargin = 0;
        if (b.orderType === "BUY") {
          agentMargin = agentRate - rate;
        } else if (b.orderType === "SELL") {
          agentMargin = rate - agentRate;
        }

        return {
          bookingRef: b.bookingRef,
          customerName: b.travellerName || "NA",
          product: b.product || "NA",
          currency: b.currencyTo || "NA",
          agentMargin: Number(agentMargin.toFixed(4)),
          commission: b.agentCommission || 0,
          transactionId: pay.transactionId || "NA",
          paymentMethod: pay.method || "NA",
          paidAmount: b.grandTotal || pay.amount || 0,
          paymentDate: pay.createdAt
            ? new Date(pay.createdAt).toISOString().split("T")[0]
            : "NA",
        };
      })
      .filter(Boolean);

    // Step 5: Convert to CSV
    const fields = [
      "bookingRef",
      "customerName",
      "product",
      "currency",
      "agentMargin",
      "commission",
      "transactionId",
      "paymentMethod",
      "paidAmount",
      "paymentDate"
    ];

    const json2csvParser = new Parser({ fields });
    const csv = json2csvParser.parse(data);

    // Step 6: Write file to /tmp
    const tmpDir = path.join(process.cwd(), "tmp");
    if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir);

    const filePath = path.join(tmpDir, `agent_${agentId}_transactions.csv`);
    fs.writeFileSync(filePath, csv);

    // Step 7: Send CSV file
    res.download(filePath, `agent_${agentId}_transactions.csv`, (err) => {
      if (err) {
        console.error("❌ CSV download error:", err);
        res.status(500).json({ success: false, message: "Error downloading CSV file" });
      } else {
        setTimeout(() => fs.unlinkSync(filePath), 5000);
      }
    });
  } catch (error) {
    console.error("❌ Error in CSV Export API:", error);
    res.status(500).json({
      success: false,
      message: "Error exporting transactions to CSV",
      error: error.message,
    });
  }
};