import { RateUpdateScheduler } from "../config/config.js";

export const getScheduler = async () => {
  // Always ensure only one scheduler row
  let scheduler = await RateUpdateScheduler.findOne();
  if (!scheduler) {
    scheduler = await RateUpdateScheduler.create({});
  }
  return scheduler;
};

export const updateScheduler = async (updates) => {
  let scheduler = await RateUpdateScheduler.findOne();
  if (!scheduler) {
    scheduler = await RateUpdateScheduler.create({});
  }

  await scheduler.update(updates);
  return scheduler;
};
