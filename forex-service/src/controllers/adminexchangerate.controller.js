import * as exchangeRateService from "../services/exchangerate.service.js";
import { io } from '../server.js'; 
import { fetchMarketRate } from "../services/marketrate.js";
import { ExchangeRate } from "../config/config.js";

export const addPair = async (req, res, next) => {
  try {
    const result = await exchangeRateService.createExchangeRate(req.body);

    // Remove unwanted fields
   // const { agentBuyRate, agentSellRate, ...cleanedData } = result;

    res.status(201).json({
      success: true,
      message: "Currency pair added",
     // data: cleanedData,
      data: result,
    });
  } catch (err) {
    console.error("❌ Error while adding pair:", err.message);

    // Return clean JSON response
    res.status(err.statusCode || 500).json({
      success: false,
      message: err.message || "Internal server error",
    });
    //next(err);
  }
};


export const listPairs = async (req, res, next) => {
  try {
    const { fromCurrency, toCurrency, status, page, limit } = req.query;

    const result = await exchangeRateService.getAllExchangeRates({
      fromCurrency,
      toCurrency,
      status,
      page,
      limit,
    });

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: result.message,
        error: result.error,
      });
    }

    res.status(200).json({
      success: true,
      data: result.data,
      meta: result.meta,
    });
  } catch (err) {
    next(err);
  }
};

export const getActiveExchangeRatesController = async (req, res, next) => {
  try {
    const { fromCurrency, toCurrency, page = 1, limit = 10 } = req.query;

    // Fetch active exchange rates from DB
    const result = await exchangeRateService.getAllExchangeRates({
      fromCurrency,
      toCurrency,
      page,
      limit,
      status: "active",
    });

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: result.message,
        error: result.error,
      });
    }

    // Process each exchange rate record
    const dataWithTrends = await Promise.all(
      result.data.map(async (rate) => {
        let liveRate = null;
        let trend = null;
        let percentDiff = null;
        let diff = null; // ✅ define here (accessible outside try)

        try {
          // Fetch live market rate (from IBR Live or other API)
          liveRate = await fetchMarketRate(rate.fromCurrency, rate.toCurrency);

          const storedMarketRate = parseFloat(rate.marketRate);
          diff = parseFloat(liveRate) - storedMarketRate;

          percentDiff =
            storedMarketRate === 0
              ? null
              : ((diff / storedMarketRate) * 100).toFixed(2);

          trend = diff > 0 ? "up" : diff < 0 ? "down" : "unchanged";
        } catch (err) {
          console.warn(
            `⚠️ Live rate fetch failed for ${rate.fromCurrency}-${rate.toCurrency}:`,
            err.message
          );
        }

        return {
          fromCurrency: rate.fromCurrency,
          toCurrency: rate.toCurrency,
          buyRate: rate.buyRate,
          sellRate: rate.sellRate,
          marketRate: rate.marketRate, // stored in DB
          liveRate: liveRate,          // fetched live from API
          trend: trend,
          percentTrend:
            percentDiff !== null
              ? `${diff > 0 ? "+" : ""}${percentDiff}%`
              : null,
        };
      })
    );

    // Send response
    return res.status(200).json({
      success: true,
      message: "Active exchange rates with trends",
      date: new Date().toISOString().split("T")[0],
      data: dataWithTrends,
      meta: result.meta,
    });
  } catch (error) {
    console.error("🔥 Error in getActiveExchangeRatesController:", error.message);
    next(error);
  }
};

// export const updatePair = async (req, res, next) => {
//   try {
//     const result = await exchangeRateService.updateExchangeRate(req.params.id, req.body);
//     res.status(200).json({ success: true, message: "Pair updated", data: result });
//   } catch (err) { next(err); }
// };
export const updatePair = async (req, res, next) => {
  try {
    const { fromCurrency, toCurrency } = req.params;
    const result = await exchangeRateService.updateExchangeRateByPair(
      fromCurrency,
      toCurrency,
      req.body
    );
    console.log("RESDTYHIJO")
    try {

      io.emit('exchangeRatesUpdate', {
      fromCurrency: result.fromCurrency, // Or whatever fields your UI/client expects
      toCurrency: result.toCurrency,
      buyRate: result.buyRate,
      sellRate: result.sellRate,
      lastUpdated: result.lastUpdated || new Date()
    });
    console.log("EMITTED")

    } catch (error) {
      console.log("❌ Error emitting WebSocket event:", error);
    }
    io.emit('exchangeRatesUpdate', {
      fromCurrency: result.fromCurrency, // Or whatever fields your UI/client expects
      toCurrency: result.toCurrency,
      buyRate: result.buyRate,
      sellRate: result.sellRate,
      lastUpdated: result.lastUpdated || new Date()
    });

    res.status(200).json({
      success: true,
      message: "Pair updated",
      data: result,
    });
  } catch (err) {
    next(err);
  }
};




export const deletePair = async (req, res) => {
  try {
    const { fromCurrency, toCurrency } = req.params;

    const result = await exchangeRateService.deleteExchangeRate(fromCurrency, toCurrency);

    res.status(200).json({
      success: true,
      message: `Currency pair ${fromCurrency} → ${toCurrency} deleted successfully`,
      data: result,
    });
  } catch (err) {
    console.error("❌ Error deleting pair:", err.message);

    res.status(err.statusCode || 500).json({
      success: false,
      message: err.message || "Failed to delete currency pair",
    });
  }
};


export const getActiveCurrencyPairCount = async (req, res) => {
  try {
    const filters = req.query || {};
    const result = await exchangeRateService.getAllExchangeRates(filters);

    // Normalize data
    const allRates = Array.isArray(result)
      ? result
      : result?.data || result?.rows || [];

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



export const getMarketRate = async (req, res) => {
  try {
    const { fromCurrency, toCurrency } = req.query;

    // 🧩 Basic validation
    if (!fromCurrency || !toCurrency) {
      return res.status(400).json({
        success: false,
        message: "Both fromCurrency and toCurrency are required",
      });
    }

    // 🧩 Call the existing service (no change in service)
    const rate = await fetchMarketRate(fromCurrency, toCurrency);

    res.status(200).json({
      success: true,
      message: `Market rate fetched successfully`,
      data: {
        fromCurrency,
        toCurrency,
        rate,
      },
    });
  } catch (err) {
    //console.error("❌ Error fetching market rate:", err.message);
    if (err.message.includes("not supported BY IBR")) {
      return res.status(404).json({
        success: false,
        message: err.message,
      });
    }
    res.status(500).json({
      success: false,
      message: err.message || "Failed to fetch market rate",
    });
  }
};



export const getActiveCurrencyPairs = async (req, res, next) => {
  try {
    const activeRates = await ExchangeRate.findAll({
      where: { status: "active" },
      attributes: ["fromCurrency"], // fetch only these columns
    });

    // Format output as currency pair names (e.g. "USD/INR")
    const currencyPairs = activeRates.map(
      (rate) => `${rate.fromCurrency}`
    );

    return res.status(200).json({
      success: true,
      message: "Active currency pairs fetched successfully",
      data: currencyPairs,
    });
  } catch (error) {
    console.error("❌ Error fetching active currency pairs:", error);
    next(error);
  }
};
