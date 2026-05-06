import { Subscriber } from "../db/index.js";

export const createSubscriber = async (email) => {
  return Subscriber.create({ email });
};



