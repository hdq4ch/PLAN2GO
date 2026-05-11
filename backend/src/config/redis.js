const { createClient } = require('redis');
const logger = require('../utils/logger');

let client;

const connectRedis = async () => {
  client = createClient({ url: process.env.REDIS_URL || 'redis://localhost:6379' });

  client.on('error', (err) => logger.error(`Redis error: ${err.message}`));
  client.on('connect', () => logger.info('✅ Redis connected'));
  client.on('reconnecting', () => logger.warn('⚠️ Redis reconnecting...'));

  await client.connect();
  return client;
};

const getRedisClient = () => {
  if (!client) throw new Error('Redis not initialized. Call connectRedis() first.');
  return client;
};

const cache = {
  get: async (key) => {
    try {
      const val = await client.get(key);
      return val ? JSON.parse(val) : null;
    } catch { return null; }
  },
  set: async (key, value, ttlSeconds = 3600) => {
    try {
      await client.setEx(key, ttlSeconds, JSON.stringify(value));
    } catch (err) { logger.warn(`Cache set failed: ${err.message}`); }
  },
  del: async (key) => {
    try { await client.del(key); } catch { /* silent */ }
  },
};

module.exports = { connectRedis, getRedisClient, cache };
