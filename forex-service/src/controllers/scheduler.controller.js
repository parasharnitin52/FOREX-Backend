import {
  getSchedulerConfig,
  updateSchedulerConfig,
  performRateUpdate,
} from "../services/autoupdate.service.js";
import moment from "moment";

export const getSchedulerStatus = async (req, res, next) => {
  try {
    const config = await getSchedulerConfig();

    res.status(200).json({
      success: true,
      data: {
        autoUpdate: config.autoUpdate,
        frequency: config.frequency,
        lastUpdatedAt: config.lastUpdatedAt
          ? moment(config.lastUpdatedAt).fromNow()
          : "Never",
        nextUpdateAt: config.nextUpdateAt
          ? moment(config.nextUpdateAt).format("YYYY-MM-DD HH:mm:ss")
          : null,
        totalUpdatesToday: config.totalUpdatesToday,
        failedUpdates: config.failedUpdates,
        averageUpdateTime: config.averageUpdateTime,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const updateSchedulerSettings = async (req, res, next) => {
  try {
    const { autoUpdate, frequency } = req.body;
    const updated = await updateSchedulerConfig({ autoUpdate, frequency });
    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

export const triggerManualRateUpdate = async (req, res, next) => {
  try {
    const result = await performRateUpdate(true);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};
