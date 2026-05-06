import express from "express";
import { getAgentDashboard,exportAgentDashboardCSV } from "../controllers/paymentdashboard.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js"; 
import { checkAgentPermission } from "../middlewares/checkagentpermission.js";

const router = express.Router();

// GET /api/agent/dashboard
router.get("/dashboard", authMiddleware,checkAgentPermission("Earning / Commission", "view"), getAgentDashboard);
router.get("/dashboard/export", authMiddleware,checkAgentPermission("Earning / Commission", "view"), exportAgentDashboardCSV);

export default router;



// import express from "express";
// import {
//   getEarningsSummary,
//   getTransactions,
//   getPayouts
// } from "../controllers/paymentDashboard.controller.js";
// import { authMiddleware,authorizeRole } from "../middlewares/authMiddleware.js";

// const router = express.Router();

// router.get("/summary",authMiddleware, getEarningsSummary);
// router.get("/transactions",authMiddleware, getTransactions);
// router.get("/payouts",authMiddleware, getPayouts);

// export default router;
