import { createClient } from 'redis';

let redisclient;

export async function connectRedis() {
  try {
    if (!redisclient) {
      console.log('Using Redis URL:', process.env.REDIS_URL || 'redis://localhost:6379');
      redisclient = createClient({
        url: process.env.REDIS_URL || 'redis://localhost:6379',
      });

      redisclient.on('connect', () => console.log('Connected to Redis!'));
      redisclient.on('error', (err) => console.error('Redis connection error:', err));
    }

    if (!redisclient.isOpen) {
      await redisclient.connect();
    }

    return redisclient;
  } catch (error) {
    console.warn("Redis connection failed. Running without Redis:", error.message);
    redisclient = null; // Mark as unavailable
    return null;
  }
}

export async function getRedisClient() {
  if (!redisclient || !redisclient.isOpen) {
      redisclient = await connectRedis(); // ensure it's connected
  }
  return redisclient;
}