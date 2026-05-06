import { ExchangeRate } from "../config/config.js";
import { fetchMarketRate } from "./marketrate.js";
import { triggerAgentRateSync } from "../utils/triggeragentsync.js";

const computeRates = (marketRate, buyMargin, sellMargin) => {
  const buyRate = parseFloat(marketRate) + parseFloat(buyMargin || 0);
  const sellRate = parseFloat(marketRate) + parseFloat(sellMargin || 0);
  return { buyRate, sellRate };
};

// export const createExchangeRate = async (data) => {
//   const { marketRate, buyMargin, sellMargin } = data;
//   const { buyRate, sellRate } = computeRates(marketRate, buyMargin, sellMargin);
//   return await ExchangeRate.create({ ...data, buyRate, sellRate });
// };

/*export const createExchangeRate = async (data) => {
  const { fromCurrency, toCurrency, marketRate, buyMargin = 0, sellMargin = 0, status = "active" } = data;

  // Auto-calc buy/sell
  const buyRate = parseFloat(marketRate) + parseFloat(buyMargin);
  const sellRate = parseFloat(marketRate) - parseFloat(sellMargin);

  return await ExchangeRate.create({
    fromCurrency,
    toCurrency,
    marketRate,
    buyMargin,
    sellMargin,
    buyRate,
    sellRate,
    status,
    lastUpdated: new Date(),
  });
};*/

export const createExchangeRate = async (data) => {
  const { fromCurrency, toCurrency, buyMargin = 0, sellMargin = 0,agentBuyMargin = 0,agentSellMargin = 0, status = "active" } = data;

   // 🧩 Step 1: Validate input
  if (!fromCurrency || !toCurrency) {
    const err = new Error("Both fromCurrency and toCurrency are required");
    err.statusCode = 400;
    throw err;
  }


    // 🧩 Step 2: Check if the same pair already exists
  const existingPair = await ExchangeRate.findOne({
    where: { fromCurrency, toCurrency },
  });

  if (existingPair) {
    const err = new Error(`Currency pair ${fromCurrency} → ${toCurrency} already exists`);
    err.statusCode = 400;
    throw err;
  }

  // Fetch live market rate
  const marketRate = await fetchMarketRate(fromCurrency, toCurrency);


  const buyRate = parseFloat(marketRate) + parseFloat(buyMargin);
  const sellRate = parseFloat(marketRate) - parseFloat(sellMargin);


    // 🧮 Agent rates
  const agentBuyRate =
    parseFloat(marketRate) + parseFloat(agentBuyMargin);
  const agentSellRate =
    parseFloat(marketRate) - parseFloat(agentSellMargin);

    const exchangeRate = await ExchangeRate.create({
    fromCurrency,
    toCurrency,
    marketRate,
    buyMargin,
    sellMargin,
    buyRate,
    sellRate,
    agentMarginBuy: agentBuyMargin.toString(),
    agentMarginSell: agentSellMargin.toString(),
    agentBuyRate,
    agentSellRate,
    status,
    lastUpdated: new Date(),
  });

  // Return plain JSON object (no Sequelize instance)
  return exchangeRate.toJSON();
};



export const getAllExchangeRates = async (filters = {}) => {
  try {
    const where = {};

    // 🔹 Apply filters
    if (filters.fromCurrency) where.fromCurrency = filters.fromCurrency;
    if (filters.toCurrency) where.toCurrency = filters.toCurrency;
    if (filters.status) where.status = filters.status; // "active" or "inactive"

    // 🔹 Pagination defaults
    const page = parseInt(filters.page, 10) || 1;
    const limit = parseInt(filters.limit, 10) || 10;
    const offset = (page - 1) * limit;

    // 🔹 Fetch data with pagination and exclude agent rates
    const { count, rows } = await ExchangeRate.findAndCountAll({
      where,
      //attributes: { exclude: ["agentBuyRate", "agentSellRate"] },
      order: [["lastUpdated", "ASC"]],
      limit,
      offset,
      raw: true,
    });

    // 🔹 Format the results
    const rates = rows.map((rate) => ({
      ...rate,
      marketRate: parseFloat(rate.marketRate).toFixed(4),
      buyMargin: parseFloat(rate.buyMargin).toFixed(4),
      sellMargin: parseFloat(rate.sellMargin).toFixed(4),
      buyRate: parseFloat(rate.buyRate).toFixed(4),
      sellRate: parseFloat(rate.sellRate).toFixed(4),
      lastUpdated: rate.lastUpdated
        ? new Date(rate.lastUpdated).toLocaleString("en-US", {
            month: "short",
            day: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          })
        : "N/A",
    }));

    // 🔹 Pagination metadata
    const totalPages = Math.ceil(count / limit);

    return {
      success: true,
      data: rates,
      meta: {
        totalRecords: count,
        totalPages,
        currentPage: page,
        pageSize: limit,
      },
    };
  } catch (error) {
    console.error("❌ Error fetching exchange rates:", error.message);
    return {
      success: false,
      message: "Failed to fetch exchange rates",
      error: error.message,
    };
  }
};



export const getActiveCurrencyPairCount = async (req, res) => {
  try {
    const filters = req.query || {}; // optional filters (fromCurrency, toCurrency)
    const allRates = await getAllExchangeRates(filters);

    // Count only active ones
    const activeCount = allRates.filter(rate => rate.status === "active").length;

    return res.status(200).json({
      statusCode: 200,
      success: true,
      message: "Active currency pairs counted successfully",
      data: { activeCount }
    });

  } catch (error) {
    console.error("Error in getActiveCurrencyPairCount:", error);

    return res.status(500).json({
      statusCode: 500,
      success: false,
      message: "Failed to count active currency pairs",
      data: null
    });
  }
};

// export const updateExchangeRate = async (id, data) => {
//   const exchangeRate = await ExchangeRate.findByPk(id);
//   if (!exchangeRate) throw new Error("Exchange rate not found");

//   const { marketRate = exchangeRate.marketRate, buyMargin = exchangeRate.buyMargin, sellMargin = exchangeRate.sellMargin } = data;
//   const { buyRate, sellRate } = computeRates(marketRate, buyMargin, sellMargin);

//   await exchangeRate.update({ ...data, marketRate, buyMargin, sellMargin, buyRate, sellRate, lastUpdated: new Date() });
//   return exchangeRate;
// };


// Update Exchange Rate

// export const updateExchangeRate = async (id, data) => {
//   const record = await ExchangeRate.findByPk(id);
//   if (!record) throw new Error("Exchange rate not found");

//   const { marketRate = record.marketRate, buyMargin = record.buyMargin, sellMargin = record.sellMargin, status = record.status } = data;

//   // Auto-calc buy/sell
//   const buyRate = parseFloat(marketRate) + parseFloat(buyMargin);
//   const sellRate = parseFloat(marketRate) - parseFloat(sellMargin);

//   await record.update({
//     marketRate,
//     buyMargin,
//     sellMargin,
//     buyRate,
//     sellRate,
//     status,
//     lastUpdated: new Date(),
//   });

//   return record;
// };




export const updateExchangeRateByPair = async (
  fromCurrency,
  toCurrency,
  payload
) => {
  try {
    const record = await ExchangeRate.findOne({
      where: { fromCurrency, toCurrency },
    });

    if (!record) {
      throw new Error("Exchange rate not found");
    }

    /* =========================
       1️⃣ Extract values from payload or use existing
    ========================= */

    const marketRate =
      payload.marketRate !== undefined
        ? parseFloat(payload.marketRate)
        : parseFloat(record.marketRate);

    const buyMargin =
      payload.buyMargin !== undefined
        ? parseFloat(payload.buyMargin)
        : parseFloat(record.buyMargin);

    const sellMargin =
      payload.sellMargin !== undefined
        ? parseFloat(payload.sellMargin)
        : parseFloat(record.sellMargin);

    const agentMarginBuy =
      payload.agentMarginBuy !== undefined
        ? parseFloat(payload.agentMarginBuy)
        : record.agentMarginBuy !== null
        ? parseFloat(record.agentMarginBuy)
        : null;

    const agentMarginSell =
      payload.agentMarginSell !== undefined
        ? parseFloat(payload.agentMarginSell)
        : record.agentMarginSell !== null
        ? parseFloat(record.agentMarginSell)
        : null;

    const status = payload.status ?? record.status;

    // Validation
    if (isNaN(marketRate) || isNaN(buyMargin) || isNaN(sellMargin)) {
      throw new Error("Invalid numeric values in payload");
    }

    if (agentMarginBuy !== null && isNaN(agentMarginBuy)) {
      throw new Error("Invalid agentMarginBuy value");
    }

    if (agentMarginSell !== null && isNaN(agentMarginSell)) {
      throw new Error("Invalid agentMarginSell value");
    }

    /* =========================
       2️⃣ Calculate rates with proper rounding
    ========================= */

    const round = (num, decimals) => {
      return Math.round(num * Math.pow(10, decimals)) / Math.pow(10, decimals);
    };

    // Customer rates (4 decimals)
    const buyRate = round(marketRate + buyMargin, 4);
    const sellRate = round(marketRate - sellMargin, 4);

    // Agent rates (6 decimals)
    const agentBuyRate =
      agentMarginBuy !== null
        ? round(marketRate + agentMarginBuy, 6)
        : null;

    const agentSellRate =
      agentMarginSell !== null
        ? round(marketRate - agentMarginSell, 6)
        : null;

    /* =========================
       3️⃣ Update database
    ========================= */

    await record.update({
      marketRate,
      buyMargin,
      sellMargin,
      buyRate,
      sellRate,
      agentMarginBuy,
      agentMarginSell,
      agentBuyRate,
      agentSellRate,
      status,
      lastUpdated: new Date(),
    });

    /* =========================
       4️⃣ Return formatted response
    ========================= */

    const plain = record.get({ plain: true });

    const formatNumber = (value, decimals = 4) => {
      if (value === null || value === undefined) return null;
      const num = Number(value);
      return isNaN(num) ? null : parseFloat(num.toFixed(decimals));
    };

    // 🔔 Trigger agent sync WITHOUT blocking admin flow
triggerAgentRateSync()
  .then((res) => {
    if (res.success) {
      console.log(
        "🔁 Agent rate sync triggered from updateExchangeRateByPair"
      );
    } else {
      console.warn(
        "⚠️ Agent sync triggered but returned unsuccessful response"
      );
    }
  })
  .catch((err) => {
    // Extra safety (should never crash)
    console.error("❌ Agent rate sync trigger error:", err.message);
  });


    return {
      id: plain.id,
      fromCurrency: plain.fromCurrency,
      toCurrency: plain.toCurrency,

      marketRate: formatNumber(plain.marketRate, 4),
      buyMargin: formatNumber(plain.buyMargin, 4),
      sellMargin: formatNumber(plain.sellMargin, 4),
      buyRate: formatNumber(plain.buyRate, 4),
      sellRate: formatNumber(plain.sellRate, 4),

      agentMarginBuy: formatNumber(plain.agentMarginBuy, 6),
      agentMarginSell: formatNumber(plain.agentMarginSell, 6),
      agentBuyRate: formatNumber(plain.agentBuyRate, 6),
      agentSellRate: formatNumber(plain.agentSellRate, 6),

      status: plain.status,
      lastUpdated: plain.lastUpdated,
      createdAt: plain.createdAt,
      updatedAt: plain.updatedAt,
    };
  } catch (error) {
    console.error("❌ updateExchangeRateByPair:", error.message);
    throw error;
  }
};







export const deleteExchangeRate = async (fromCurrency, toCurrency) => {
  // 🔍 Find the pair
  const exchangeRate = await ExchangeRate.findOne({
    where: { fromCurrency, toCurrency },
  });

  // ❌ If not found, throw error
  if (!exchangeRate) {
    const err = new Error(`Currency pair ${fromCurrency} → ${toCurrency} not found`);
    err.statusCode = 404;
    throw err;
  }

  // 🧩 Permanently delete the record
  await exchangeRate.destroy();

  return { fromCurrency, toCurrency };
};

