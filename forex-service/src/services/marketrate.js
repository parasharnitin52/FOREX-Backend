import axios from "axios";
import dotenv from "dotenv";
import cron from "node-cron";

dotenv.config();

const API_KEY = process.env.EXCHANGE_RATE_API_KEY;
const BASE_URL = process.env.EXCHANGE_RATE_API_URL;
// Fetch live rate from ExchangeRate API
// export async function fetchMarketRate(baseCurrency = "USD", targetCurrency = "INR") {
//   try {
//     const url = `${BASE_URL}/v6/${API_KEY}/latest/${baseCurrency}`;
//     const { data } = await axios.get(url);

//     if (data.result !== "success") {
//       throw new Error("Failed to fetch exchange rate");
//     }

//     return data.conversion_rates[targetCurrency];
//   } catch (err) {
//     console.error("Error fetching rate:", err.message);
//     throw err;
//   }
// }

// Fetch live rate from IBR Live API
// export async function fetchMarketRate(baseCurrency = "USD", targetCurrency = "INR") {
//   try {
//     // Build the IBR Live API endpoint
//     const url = `${BASE_URL}/api/forex/snapshot/${baseCurrency}${targetCurrency}?apiKey=${API_KEY}`;
//    // console.log("Fetching market rate from URL:", url);

//     const { data } = await axios.get(url);

//     // Log raw response for debugging
//    // console.log("IBR Live Response:", data);

//     // ✅ Extract the live rate from `trade.p` (latest traded price)
//     const rate = data?.trade?.p;

//     if (!rate) {
//       throw new Error("Failed to parse exchange rate from IBR Live response");
//     }

//     return rate;
//   } catch (err) {
//     console.error("Error fetching rate:", err.message);
//     throw err;
//   }
// }

export async function fetchMarketRate(baseCurrency, targetCurrency) {
  try {
    const url = `${BASE_URL}/api/forex/snapshot/${baseCurrency}${targetCurrency}?apiKey=${API_KEY}`;

    const { data } = await axios.get(url);

    const rate = data?.trade?.p;

    if (rate === undefined || rate === null) {
      throw new Error("RATE_NOT_AVAILABLE");
    }

    return rate;
  } catch (err) {
    if (err.response?.status === 404) {
      throw new Error(`Pair ${baseCurrency}/${targetCurrency} not supported by IBR`);
    }

    throw new Error("External rate service unavailable");
  }
}


