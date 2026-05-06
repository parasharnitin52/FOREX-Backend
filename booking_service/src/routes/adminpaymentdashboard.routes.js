import express from "express";
import { earningsSummaryController,
  monthlyRevenueController,
  topCurrencyPairsController,
  transactionsController,exportTransactions } from "../controllers/adminpaymentdashboard.controller.js";
import { verifyToken,verifyAdmin } from "../middlewares/authmiddleware.js";

const router = express.Router();
// 1️⃣ Earnings Summary
router.get("/earnings",verifyToken,verifyAdmin,  earningsSummaryController);

// 2️⃣ Monthly Revenue Chart (with ?year=2025)
router.get("/revenue-chart",verifyToken,verifyAdmin,  monthlyRevenueController);

// 3️⃣ Top Currency Pairs (with ?year=2025&month=10)
router.get("/top-pairs",verifyToken,verifyAdmin,  topCurrencyPairsController);

// 4️⃣ Transactions (with ?page=1&limit=10&startDate=2025-01-01&endDate=2025-12-31)
router.get("/transactions", verifyToken,verifyAdmin, transactionsController);

//router.get("/earnings-summary",verifyToken, verifyAdmin, getEarningsDashboard);
router.get("/csv-export",verifyToken,verifyAdmin,exportTransactions);

export default router;
