import { ExchangeRate } from "../config/config.js";



/**
 * Convert currency using your stored sellRate or buyRate depending on orderType
 * @param {number} amount - amount to convert
 * @param {string} from - source currency code (e.g. "USD")
 * @param {string} to - target currency code (e.g. "INR")
 * @param {string} orderType - "buy" or "sell"
 */
export async function convertCurrency(amount, from, to, orderType) {
  try {
    // Fetch latest active rate for the currency pair
    const record = await ExchangeRate.findOne({
      where: { fromCurrency: from, toCurrency: to, status: "active" },
      order: [["lastUpdated", "DESC"]],
    });

    if (!record) {
      throw new Error(`No exchange rate found for ${from} → ${to}`);
    }

    const buyRate = record.buyRate;
    const sellRate = record.sellRate;
    const liveRate = record.marketRate;

    let rateToUse, convertedAmount;

    if (orderType === "buy") {
      rateToUse = buyRate;
      // For buy, divide
      convertedAmount = amount / rateToUse;
    } else if (orderType === "sell") {
      rateToUse = sellRate;
      // For sell, multiply
      convertedAmount = amount * rateToUse;
    } else {
      throw new Error("Invalid orderType. Must be 'buy' or 'sell'.");
    }

    return {
      from,
      to,
      amount,
      orderType,
      buyRate,
      sellRate,
      liveRate,
      rateUsed: rateToUse,
      convertedAmount: convertedAmount.toFixed(2),
    };
  } catch (err) {
    throw new Error("Currency conversion failed: " + err.message);
  }
}

