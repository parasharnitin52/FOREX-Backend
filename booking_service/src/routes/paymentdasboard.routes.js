// routes/agentDashboard.routes.js
import express from "express";
import {
  getAgentCommissionGraph,
  getAgentTransactions,
  exportAgentTransactionsCSV,
} from "../controllers/paymentdasboard.controller.js";

import { checkAgentPermission } from "../middlewares/checkpermission.js";
import { verifyToken, verifyAgentAdmin } from "../middlewares/authmiddleware.js";

const router = express.Router();

router.get("/commission-graph/:agentId",verifyToken,checkAgentPermission("Earning / Commission","view"), getAgentCommissionGraph);
router.get("/transactions/:agentId",verifyToken,checkAgentPermission("Earning / Commission","view"), getAgentTransactions);
router.get("/export-csv/:agentId",verifyToken,checkAgentPermission("Earning / Commission","view"), exportAgentTransactionsCSV);


export default router;
