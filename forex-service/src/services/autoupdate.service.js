import { RateUpdateScheduler } from "../config/config.js"; // adjust path
import { ExchangeRate } from "../config/config.js"; // your exchange rate model
import { fetchMarketRate } from "./marketrate.js"; // existing function
import moment from "moment";
import { triggerAgentRateSync } from "../utils/triggeragentsync.js";
/**
 * 🟢 Get or create scheduler config
 */
export async function getSchedulerConfig() {
  let config = await RateUpdateScheduler.findOne();
  if (!config) {
    config = await RateUpdateScheduler.create({});
  }
  return config;
}

/**
 * 🟢 Parse frequency string like "5m", "1h", "1d" to milliseconds
 */
function parseFrequency(frequency) {
  const match = frequency.match(/(\d+)([mhd])/);
  if (!match) return 5 * 60 * 1000; // default 5 minutes
  const value = parseInt(match[1]);
  const unit = match[2];
  switch (unit) {
    case "m":
      return value * 60 * 1000;
    case "h":
      return value * 60 * 60 * 1000;
    case "d":
      return value * 24 * 60 * 60 * 1000;
    default:
      return 5 * 60 * 1000;
  }
}

/**
 * 🟢 Update scheduler config
 */
export async function updateSchedulerConfig({ autoUpdate, frequency }) {
  const config = await getSchedulerConfig();
  const nextUpdateAt = autoUpdate
    ? new Date(Date.now() + parseFrequency(frequency))
    : null;

  await config.update({ autoUpdate, frequency, nextUpdateAt });
  return config;
}

/**
 * 🟢 Perform rate update for all currencies (manual or auto)
 */
export async function performRateUpdate(isManual = false) {
  const start = Date.now();
  let successCount = 0;
  let failCount = 0;

  try {
    const allRates = await ExchangeRate.findAll();

    for (const rate of allRates) {
      try {
        const marketRate = await fetchMarketRate(rate.fromCurrency, rate.toCurrency);

        const buyRate = parseFloat(marketRate) + parseFloat(rate.buyMargin || 0);
        const sellRate = parseFloat(marketRate) - parseFloat(rate.sellMargin || 0);

             // Calculate agent rates (based on agent margins)
        const agentBuyRate = parseFloat(marketRate) + parseFloat(rate.agentMarginBuy || 0);
        const agentSellRate = parseFloat(marketRate) - parseFloat(rate.agentMarginSell || 0);

        await rate.update({
          marketRate,
          buyRate,
          sellRate,
          agentBuyRate,      // ✅ Update agent buy rate
          agentSellRate, 
          lastUpdated: new Date(),
        });

        successCount++;
      } catch (err) {
        console.log(`❌ Failed to update ${rate.fromCurrency}/${rate.toCurrency}:`, err.message);
        failCount++;
      }
    }

    const duration = ((Date.now() - start) / 1000).toFixed(2);

    const config = await getSchedulerConfig();

    // Reset daily stats if a new day has started
    const today = moment().format("YYYY-MM-DD");
    let totalUpdatesToday =
      config.lastResetDate === today ? config.totalUpdatesToday + 1 : 1;

    await config.update({
      lastUpdatedAt: new Date(),
      nextUpdateAt: new Date(Date.now() + parseFrequency(config.frequency)),
      totalUpdatesToday,
      failedUpdates: failCount,
      averageUpdateTime: parseFloat(duration),
      lastResetDate: today,
    });

    await config.reload();

     // ✅ Step 2: Trigger agent service after successful update
    await triggerAgentRateSync();

    return {
      success: true,
      updated: successCount,
      failed: failCount,
      duration: `${duration}s`,
      lastUpdatedAt: new Date(config.lastUpdatedAt).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour12: true,
  }),
      //lastUpdatedAt: config.lastUpdatedAt,
    };
  } catch (error) {
    console.error("❌ Error performing rate update:", error);
    return { success: false, message: error.message };
  }
}

/**
 * 🕒 Automatic update scheduler
 */
export async function autoRateUpdateScheduler() {
  try {
    const config = await getSchedulerConfig();

    if (!config.autoUpdate) {
      //console.log("⏸️  Auto-update is disabled");
      return;
    }

    const now = moment();
    const next = moment(config.nextUpdateAt);

    if (!config.nextUpdateAt || now.isSameOrAfter(next)) {
      console.log("🔁 Running automatic rate update...");
      await performRateUpdate(false);
    } else {
      console.log(`⏳ Next update scheduled at: ${next.format("YYYY-MM-DD HH:mm:ss")}`);
    }
  } catch (error) {
    console.error("❌ Auto-update scheduler error:", error);
  }
}
