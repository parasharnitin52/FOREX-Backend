import express from "express";
import { getMonthlyEarnings, getTopCurrencyPairs, exportEarningsCSV } from "../controllers/report.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";

const router = express.Router();
router.use(authMiddleware);

router.get("/monthly-earnings", getMonthlyEarnings);
router.get("/top-currency-pairs", getTopCurrencyPairs);
router.get("/export/earnings", exportEarningsCSV);

export default router;
