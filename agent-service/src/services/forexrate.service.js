
import axios from "axios";
import { AgentRate } from "../config/db.js";

// Base URL from env, then append the endpoint path
const FOREX_BASE_URL = process.env.FOREX_SERVICE_URL || "http://localhost:8083";
const FOREX_ADMIN_URL = `${FOREX_BASE_URL}/admin/exchange-rates/list`;

// Create new agent rate record with immediate calculation
export const createAgentRateService = async (data) => {
  try {
    const { agentId, fromCurrency, toCurrency, agentBuyMargin, agentSellMargin } = data;

    // 🧩 Step 0: Prevent duplicate entries
    const existingRate = await AgentRate.findOne({
      where: { agentId, fromCurrency, toCurrency },
    });

    if (existingRate) {
      throw new Error(
        `Rate for ${fromCurrency}-${toCurrency} already exists for this agent.`
      );
    }

    // 🧩 Step 1: Fetch admin rates
    console.log(`🔍 Fetching admin rate for ${fromCurrency}-${toCurrency}...`);
    const res = await axios.get(FOREX_ADMIN_URL);
    const adminRates = res.data?.data || [];

    // 🧩 Step 2: Find matching admin rate
    const adminRate = adminRates.find(
      (r) => r.fromCurrency === fromCurrency && r.toCurrency === toCurrency
    );

    if (!adminRate) {
      throw new Error(
        `Admin rate not found for ${fromCurrency}-${toCurrency}. Please make sure this currency pair exists in the admin service.`
      );
    }

    const adminBuyRate = parseFloat(adminRate.agentBuyRate);
    const adminSellRate = parseFloat(adminRate.agentSellRate);

    // 🧩 Step 3: Calculate agent rates
    const agentBuyRate = adminBuyRate + parseFloat(agentBuyMargin || 0);
    const agentSellRate = adminSellRate - parseFloat(agentSellMargin || 0);

    console.log(
      `✅ Calculated rates for ${fromCurrency}-${toCurrency}: Buy=${agentBuyRate.toFixed(
        4
      )}, Sell=${agentSellRate.toFixed(4)}`
    );

    // 🧩 Step 4: Create new record
    const newRate = await AgentRate.create({
      agentId,
      fromCurrency,
      toCurrency,
      agentBuyMargin: agentBuyMargin || 0,
      agentSellMargin: agentSellMargin || 0,
      agentBuyRate,
      agentSellRate,
      status: "active",
      lastSynced: new Date(),
    });

    return newRate;
  } catch (err) {
    console.error("❌ Error creating agent rate:", err.message);
    throw err;
  }
};

// Update existing agent rate record
export const updateAgentRateService = async (id, data) => {
  const rate = await AgentRate.findByPk(id);
  if (!rate) throw new Error("Rate not found");
  await rate.update(data);
  return rate;
};

// Get all rates for a specific agent
export const getAllAgentRatesService = async (agentId, page = 1, limit = 10) => {
  const offset = (page - 1) * limit;

  const { count, rows } = await AgentRate.findAndCountAll({
    where: { agentId },
    order: [
      ["fromCurrency", "ASC"],
      ["toCurrency", "ASC"]
    ],
    offset,
    limit,
    raw: true,
  });

  // Enrich each record with admin buy/sell rates
  const enrichedRates = rows.map((r) => {
    const adminBuyRate = parseFloat(r.agentBuyRate) - parseFloat(r.agentBuyMargin || 0);
    const adminSellRate = parseFloat(r.agentSellRate) + parseFloat(r.agentSellMargin || 0);

    return {
      ...r,
      adminBuyRate: adminBuyRate.toFixed(4),
      adminSellRate: adminSellRate.toFixed(4),
    };
  });

  return {
    data: enrichedRates,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      totalCount: count,
      totalPages: Math.ceil(count / limit),
    },
  };
};

// 🔁 Sync agent rates when admin updates forex rates
export const syncAgentRatesFromAdmin = async () => {
  try {
    console.log("🔹 Fetching admin rates from Forex Service...");
    
    // Fetch admin rates
    const res = await axios.get(FOREX_ADMIN_URL);
    const adminRates = res.data?.data || [];

    if (!adminRates.length) {
      throw new Error("No admin rates received from Forex service");
    }

    console.log(`📦 Received ${adminRates.length} admin rates`);

    // Get all agent rates
    const allAgentRates = await AgentRate.findAll({
      where: { status: 'active' }
    });

    console.log(`📦 Found ${allAgentRates.length} agent rates to sync`);

    let updatedCount = 0;

    // Sync each admin rate with matching agent rates
    for (const adminRate of adminRates) {
      const { fromCurrency, toCurrency, agentBuyRate: adminBuyRate, agentSellRate: adminSellRate } = adminRate;

      // Find all agent rates for this currency pair
      const matchingAgentRates = allAgentRates.filter(
        (r) => r.fromCurrency === fromCurrency && r.toCurrency === toCurrency
      );

      if (matchingAgentRates.length === 0) {
        console.log(`⚠️ No agent rates found for ${fromCurrency}-${toCurrency}`);
        continue;
      }

      // Update each matching agent rate
      for (const agentRate of matchingAgentRates) {
        try {
          // Calculate new agent rates by adding agent margins to admin rates
          const newAgentBuyRate = parseFloat(adminBuyRate) + parseFloat(agentRate.agentBuyMargin);
          const newAgentSellRate = parseFloat(adminSellRate) - parseFloat(agentRate.agentSellMargin);

          await agentRate.update({
            agentBuyRate: newAgentBuyRate,
            agentSellRate: newAgentSellRate,
            lastSynced: new Date(),
          });

          updatedCount++;
          console.log(
            `✅ Updated ${fromCurrency}-${toCurrency} for agent ${agentRate.agentId}: ` +
            `Buy: ${newAgentBuyRate.toFixed(4)}, Sell: ${newAgentSellRate.toFixed(4)}`
          );
        } catch (err) {
          console.error(`❌ Error updating agent rate ${agentRate.id}:`, err.message);
        }
      }
    }

    console.log(`✅ Sync completed! Updated ${updatedCount} agent rates`);

    return {
      success: true,
      message: `Agent rates synced successfully. Updated ${updatedCount} rates.`,
      updatedCount
    };
  } catch (err) {
    console.error("❌ Error syncing agent rates:", err.message);
    throw new Error(`Failed to sync agent rates: ${err.message}`);
  }
};

// Get agent rate by currency pair
export const getAgentRateByCurrencyPair = async (agentId, fromCurrency, toCurrency) => {
  const rate = await AgentRate.findOne({
    where: { agentId, fromCurrency, toCurrency }
  });
  
  if (!rate) {
    throw new Error(`Rate not found for ${fromCurrency}-${toCurrency}`);
  }
  
  return rate;
};


export const getAdminRateByPair = async (fromCurrency, toCurrency) => {
  try {
    console.log(`🌍 Fetching admin rates for ${fromCurrency}-${toCurrency}`);

    const response = await axios.get(`${FOREX_ADMIN_URL}`);
    const rates = response.data?.data || [];

    const match = rates.find(
      (r) =>
        r.fromCurrency?.toUpperCase() === fromCurrency.toUpperCase() &&
        r.toCurrency?.toUpperCase() === toCurrency.toUpperCase()
    );

    if (!match) {
      throw new Error(`Admin rate not found for ${fromCurrency}-${toCurrency}`);
    }

    return {
      buyRate: parseFloat(match.agentBuyRate),
      sellRate: parseFloat(match.agentSellRate),
    };
  } catch (error) {
    console.error(`❌ Error fetching admin rates: ${error.message}`);
    throw error;
  }
};
;
