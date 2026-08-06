import Redis from 'ioredis';
import dotenv from 'dotenv';
import { logger } from '../utils/logger';

dotenv.config();

const redisConfig = {
  host: process.env.REDIS_HOST,
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
  db: parseInt(process.env.REDIS_DB || '0'),
  retryStrategy: (times: number) => {
    const delay = Math.min(times * 100, 2000);
    logger.warn(`Redis retry attempt ${times}, retrying in ${delay}ms`);
    return delay;
  },
  // Keep retries bounded so request paths degrade quickly under Redis issues.
  maxRetriesPerRequest: 3,
  connectTimeout: 10000,
  commandTimeout: 15000,
};

export const redis = new Redis(redisConfig);

redis.on('connect', () => logger.info('Redis connected successfully'));
redis.on('ready', () => logger.info('Redis is ready to receive commands'));
redis.on('error', (error) => logger.error(`Redis connection error: ${error.message}`));
redis.on('close', () => logger.warn('Redis connection closed'));

/* ---------------- Cache Helpers ---------------- */

export const cacheGet = async (key: string): Promise<any> => {
  try {
    const data = await redis.get(key);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    logger.error('Redis cacheGet error', { key, error });
    return null;
  }
};

export const cacheSet = async (key: string, value: any, ttl?: number): Promise<void> => {
  try {
    const serialized = JSON.stringify(value);
    if (ttl) {
      await redis.setex(key, ttl, serialized);
    } else {
      await redis.set(key, serialized);
    }
    logger.debug(`Cache set: ${key}`);
  } catch (error) {
    logger.error('Redis cacheSet error', { key, error });
  }
};

export const cacheDel = async (key: string): Promise<void> => {
  try {
    await redis.del(key);
    logger.debug(`Cache deleted: ${key}`);
  } catch (error) {
    logger.error('Redis cacheDel error', { key, error });
  }
};

// SCAN-based pattern delete — safe for production, non-blocking
export const cacheDelByPattern = async (pattern: string): Promise<void> => {
  try {
    let cursor = '0';
    const keysToDelete: string[] = [];

    do {
      const [nextCursor, keys] = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
      cursor = nextCursor;
      keysToDelete.push(...keys);
    } while (cursor !== '0');

    if (keysToDelete.length > 0) {
      await redis.del(...keysToDelete);
      logger.debug(`Cache pattern deleted: ${pattern}`, { count: keysToDelete.length });
    }
  } catch (error) {
    logger.error('Redis cacheDelByPattern error', { pattern, error });
  }
};

export const cacheDelMultiple = async (keys: string[]): Promise<void> => {
  try {
    if (keys.length > 0) {
      await redis.del(...keys);
      logger.debug('Multiple cache keys deleted', { keys });
    }
  } catch (error) {
    logger.error('Redis cacheDelMultiple error', { keys, error });
  }
};
