

import {
  createAgentRateService,
  updateAgentRateService,
  getAllAgentRatesService,
  syncAgentRatesFromAdmin,
  getAgentRateByCurrencyPair,
  getAdminRateByPair

} from "../services/forexrate.service.js";
import { Agent } from "../config/db.js";
import { validationResult } from "express-validator";

import { logAudit } from "../utils/logaudit.js";

// Helper function for validation errors
const handleValidationErrors = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errors.array()
    });
  }
};

// ➕ Create Agent Rate
export const createAgentRate = async (req, res) => {
  try {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const agentId = req.user?.id || req.user?.agentId || req.userId;
    if (!agentId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: missing agent ID"
      });
    }


    // ✅ ADD THIS CHECK HERE
     
    const agent = await Agent.findOne({ where: { userId: agentId } });
    if (!agent) {
      return res.status(404).json({
        success: false,
        message: "Agent not found",
      });
    }

    if (agent.verification_status !== "Approved") {
      return res.status(403).json({
        success: false,
        message: "Your account is under verification. Once approved, you’ll be able to add commission to rates.",
      });
    }
    // ✅ CHECK ENDS HERE


    const { fromCurrency, toCurrency, agentBuyMargin, agentSellMargin } = req.body;

    // Create rate with immediate calculation from admin rates
    const rate = await createAgentRateService({
      agentId,
      fromCurrency,
      toCurrency,
      agentBuyMargin: agentBuyMargin || 0,
      agentSellMargin: agentSellMargin || 0,
    });


    await logAudit({
      userId: agentId,
      userName: req.userName,      // or req.user.fullName
      userType: req.user?.role || "Agent",
      activity: `Created agent rate for ${fromCurrency} to ${toCurrency}`
    });

    res.status(201).json({
      success: true,
      message: "Agent rate created successfully",
      data: rate,
    });
  } catch (err) {
    console.error("❌ Error creating agent rate:", err);

    // Check if it's a "rate not found" error
    if (err.message.includes("Admin rate not found")) {
      return res.status(404).json({
        success: false,
        message: err.message
      });
    }

    res.status(500).json({
      success: false,
      message: err.message || "Failed to create agent rate"
    });
  }
};

// ✏️ Update Agent Rate (margins only)
export const updateAgentRate = async (req, res) => {
  try {
    const validationError = handleValidationErrors(req, res);
    if (validationError) return validationError;

    const { id } = req.params;
    const { agentBuyMargin, agentSellMargin } = req.body;

    // Only allow updating margins, rates will be recalculated
    const updateData = {};
    if (agentBuyMargin !== undefined) updateData.agentBuyMargin = agentBuyMargin;
    if (agentSellMargin !== undefined) updateData.agentSellMargin = agentSellMargin;

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields to update"
      });
    }

    const rate = await updateAgentRateService(id, updateData);

    // Trigger sync to recalculate rates with new margins
    await syncAgentRatesFromAdmin();


    await logAudit({
      userId: req.user?.id || req.user?.agentId || req.userId,
      userName: req.userName,
      userType: req.user?.role || "Agent",
      activity: `Updated agent rate (ID: ${id})`
    });

    res.json({
      success: true,
      message: "Agent rate updated successfully",
      data: rate,
    });
  } catch (err) {
    console.error("❌ Error updating agent rate:", err);
    res.status(500).json({
      success: false,
      message: err.message || "Failed to update agent rate"
    });
  }
};

// 📄 Get All Rates for logged-in agent
export const getAgentRates = async (req, res) => {
  try {
    const agentId = req.user?.id || req.user?.agentId || req.userId;
    const { page = 1, limit = 10 } = req.query;

    if (!agentId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: Missing agent ID",
      });
    }

    const { data, pagination } = await getAllAgentRatesService(agentId, page, limit);

    res.status(200).json({
      success: true,
      message: "Agent rates fetched successfully",
      data,
      pagination,
    });
  } catch (err) {
    console.error("❌ Error fetching agent rates:", err);
    res.status(500).json({
      success: false,
      message: err.message || "Failed to fetch agent rates",
    });
  }
};


// 📄 Get Single Rate by Currency Pair
export const getAgentRateByCurrency = async (req, res) => {
  try {
    const agentId = req.user?.id || req.user?.agentId || req.userId;
    const { fromCurrency, toCurrency } = req.params;

    if (!agentId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: missing agent ID"
      });
    }

    const rate = await getAgentRateByCurrencyPair(agentId, fromCurrency, toCurrency);

    // 📝 Audit log
    await logAudit({
      userId: agentId,
      userName: req.userName,
      userType: req.user?.role || "Agent",
      activity: `Fetched agent rate for ${fromCurrency} to ${toCurrency}`
    });

    res.json({
      success: true,
      message: "Agent rate fetched successfully",
      data: rate
    });
  } catch (err) {
    console.error("❌ Error fetching agent rate:", err);
    res.status(404).json({
      success: false,
      message: err.message || "Rate not found"
    });
  }
};

// 🔁 Trigger sync from Admin Forex Service (webhook endpoint - NO AUTH)
export const triggerAgentRateSync = async (req, res) => {
  try {
    console.log("🔄 Agent rate sync triggered via webhook from admin service");

    const result = await syncAgentRatesFromAdmin();

    res.json({
      success: true,
      message: result.message,
      data: {
        updatedCount: result.updatedCount
      }
    });
  } catch (err) {
    console.error("❌ Sync failed:", err);
    res.status(500).json({
      success: false,
      message: err.message || "Failed to sync agent rates",
    });
  }
};

// 🔄 Manual sync endpoint for agents
export const manualSyncAgentRates = async (req, res) => {
  try {
    const agentId = req.user?.id || req.user?.agentId || req.userId;

    if (!agentId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: missing agent ID"
      });
    }

    console.log(`🔄 Manual sync requested by agent ${agentId}`);

    const result = await syncAgentRatesFromAdmin();

    res.json({
      success: true,
      message: "Rates synchronized successfully",
      data: {
        updatedCount: result.updatedCount
      }
    });
  } catch (err) {
    console.error("❌ Manual sync failed:", err);
    res.status(500).json({
      success: false,
      message: err.message || "Failed to sync rates",
    });
  }
};


export const getAdminRateController = async (req, res) => {
  try {
    const { fromCurrency, toCurrency } = req.params;

    if (!fromCurrency || !toCurrency) {
      return res.status(400).json({
        success: false,
        message: "fromCurrency and toCurrency are required",
      });
    }

    const { buyRate, sellRate } = await getAdminRateByPair(fromCurrency, toCurrency);

    res.status(200).json({
      success: true,
      data: { fromCurrency, toCurrency, buyRate, sellRate },
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message || "Failed to fetch admin rates",
    });
  }
};


export const currencyConvertorController = async (req, res) => {
  try {
    // ✅ Extract agent ID from token middleware
    const agentId = req.user?.id || req.user?.agentId || req.userId;
    const { fromCurrency, toCurrency, amount, orderType } = req.body;

    // ✅ Validate token & input
    if (!agentId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: missing agent ID from token",
      });
    }

    if (!fromCurrency || !toCurrency || !amount || !orderType) {
      return res.status(400).json({
        success: false,
        message: "fromCurrency, toCurrency, amount, and orderType are required.",
      });
    }

    // ✅ Swap currencies per your rule
    const rate = await getAgentRateByCurrencyPair(
      agentId,
      toCurrency,   // swapped
      fromCurrency  // swapped
    );

    if (!rate) {
      return res.status(404).json({
        success: false,
        message: `No rate found for ${toCurrency}-${fromCurrency} for agent ${agentId}`,
      });
    }

    const { agentBuyRate, agentSellRate } = rate;

    // ✅ Conversion logic
    let convertedAmount = 0;
    let usedRate = 0;

    if (orderType.toLowerCase() === "buy") {
      usedRate = parseFloat(agentBuyRate);
      convertedAmount = parseFloat(amount) * usedRate;
    } else if (orderType.toLowerCase() === "sell") {
      usedRate = parseFloat(agentSellRate);
      convertedAmount = parseFloat(amount) * usedRate;
    } else {
      return res.status(400).json({
        success: false,
        message: "Invalid orderType. Use 'buy' or 'sell'.",
      });
    }



    // ✅ Success response
    return res.status(200).json({
      success: true,
      message: "Currency converted successfully",
      data: {
        agentId,
        fromCurrency,
        toCurrency,
        orderType,
        amount: parseFloat(amount),
        usedRate,
        convertedAmount,
      },
    });

  } catch (err) {
    console.error("❌ Error in currency converter:", err);
    return res.status(500).json({
      success: false,
      message: err.message || "Currency conversion failed",
    });
  }
};




export const getAgentVerificationStatus = async (req, res) => {
  try {
    const userId = req.user?.id || req.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: User ID missing in token",
      });
    }

    const agent = await Agent.findOne({
      where: { userId },
      attributes: ["id", "verification_status"],
    });

    if (!agent) {
      return res.status(404).json({
        success: false,
        message: "Agent not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        agentId: agent.id,
        verification_status: agent.verification_status,
      },
    });
  } catch (err) {
    console.error("❌ Error fetching agent verification status:", err);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching agent verification status",
    });
  }
};
