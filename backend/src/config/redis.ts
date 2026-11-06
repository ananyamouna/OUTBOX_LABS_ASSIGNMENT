import Redis, { RedisOptions } from 'ioredis';
import { config } from './env';

export const redisConnectionOptions: RedisOptions = {
  host: config.redis.host,
  port: config.redis.port,
  password: config.redis.password || undefined,
  maxRetriesPerRequest: null, // Required by BullMQ
  enableReadyCheck: false,
  retryStrategy(times) {
    const delay = Math.min(times * 100, 3000);
    return delay;
  },
};

export const redisClient = new Redis(redisConnectionOptions);

redisClient.on('connect', () => {
  console.log(`[Redis] Connected successfully to ${config.redis.host}:${config.redis.port}`);
});

redisClient.on('error', (err) => {
  console.warn(`[Redis] Connection warning/error: ${err.message}`);
});
