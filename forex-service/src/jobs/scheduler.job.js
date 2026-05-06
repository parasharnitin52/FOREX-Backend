import cron from "node-cron";
import { RateUpdateScheduler, ExchangeRate } from "../models/index.js";

// Function that runs updates
async function runAutoUpdate() {
  const scheduler = await RateUpdateScheduler.findOne();
  if (!scheduler || !scheduler.autoUpdate) return;

  const now = new Date();
  if (scheduler.nextUpdateAt && now < scheduler.nextUpdateAt) return; // not time yet

  const start = Date.now();
  try {
    const rates = await ExchangeRate.findAll();
    for (const rate of rates) {
      const newRate = (parseFloat(rate.marketRate) + 0.01).toFixed(4); // mock increment
      rate.marketRate = newRate;
      rate.buyRate = newRate;
      rate.sellRate = newRate;
      await rate.save();
    }

    const duration = Date.now() - start;

    scheduler.lastUpdatedAt = new Date();
    scheduler.totalUpdatesToday += 1;
    scheduler.averageUpdateTime =
      (scheduler.averageUpdateTime * (scheduler.totalUpdatesToday - 1) + duration) /
      scheduler.totalUpdatesToday;

    scheduler.nextUpdateAt = new Date(Date.now() + parseFrequencyToMs(scheduler.frequency));
    await scheduler.save();

    console.log("✅ Auto update executed at", new Date());
  } catch (err) {
    scheduler.failedUpdates += 1;
    await scheduler.save();
    console.error("❌ Auto update failed:", err.message);
  }
}

// Run job every minute to check
// cron.schedule("* * * * *", () => {
//   runAutoUpdate();
// });

// Helper
function parseFrequencyToMs(freq) {
  if (!freq) return 5 * 60 * 1000;
  if (freq.endsWith("m")) return parseInt(freq) * 60 * 1000;
  if (freq.endsWith("h")) return parseInt(freq) * 60 * 60 * 1000;
  return 5 * 60 * 1000;
}

export default runAutoUpdate;
