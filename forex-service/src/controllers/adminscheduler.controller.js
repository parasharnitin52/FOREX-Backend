import { RateUpdateScheduler, ExchangeRate } from "../config/config.js";;

// Get Scheduler Settings
export const getScheduler = async (req, res) => {
  try {
    let scheduler = await RateUpdateScheduler.findOne();
    if (!scheduler) {
      scheduler = await RateUpdateScheduler.create({});
    }
    return res.json({ success: true, data: scheduler });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Update Scheduler Settings
export const updateScheduler = async (req, res) => {
  try {
    const { autoUpdate, frequency } = req.body;
    let scheduler = await RateUpdateScheduler.findOne();
    if (!scheduler) {
      scheduler = await RateUpdateScheduler.create({});
    }

    scheduler.autoUpdate = autoUpdate ?? scheduler.autoUpdate;
    scheduler.frequency = frequency ?? scheduler.frequency;
    scheduler.nextUpdateAt = new Date(Date.now() + parseFrequencyToMs(scheduler.frequency));

    await scheduler.save();
    return res.json({ success: true, message: "Scheduler updated", data: scheduler });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};


export const createScheduler = async (req, res) => {
  try {
    // Check if a scheduler already exists
    let existing = await RateUpdateScheduler.findOne();
    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Scheduler already exists. Use PUT to update.",
      });
    }

    const scheduler = await RateUpdateScheduler.create(req.body);
    res.status(201).json({ success: true, data: scheduler });
  } catch (error) {
    console.error("Error creating scheduler:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Manual Refresh API
export const manualRefresh = async (req, res) => {
  try {
    let scheduler = await RateUpdateScheduler.findOne();
    if (!scheduler) {
      scheduler = await RateUpdateScheduler.create({});
    }

    const start = Date.now();

    // ⚡ Mock update: increment all exchange rates
    const rates = await ExchangeRate.findAll();
    for (const rate of rates) {
      const newRate = (parseFloat(rate.marketRate) + 0.01).toFixed(4);
      rate.marketRate = newRate;
      rate.buyRate = newRate;
      rate.sellRate = newRate;
      await rate.save();
    }

    const duration = Date.now() - start;

    scheduler.lastUpdatedAt = new Date();
    scheduler.totalUpdatesToday += 1;
    scheduler.failedUpdates = scheduler.failedUpdates ?? 0;
    scheduler.averageUpdateTime =
      (scheduler.averageUpdateTime * (scheduler.totalUpdatesToday - 1) + duration) /
      scheduler.totalUpdatesToday;

    await scheduler.save();

    return res.json({ success: true, message: "Rates updated manually" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Helper: Parse frequency string to ms
function parseFrequencyToMs(freq) {
  switch (freq) {
    case "5m": return 5 * 60 * 1000;
    case "15m": return 15 * 60 * 1000;
    case "1h": return 60 * 60 * 1000;
    default: return 5 * 60 * 1000;
  }
}
