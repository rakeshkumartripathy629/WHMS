import { getRedisClient } from '@config/redis';
import { env } from '@config/env';

const DEFAULT_TTL = env.redis.cacheTTL;

export const cacheService = {
  async get<T>(key: string): Promise<T | null> {
    const raw = await getRedisClient().get(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  },

  async set(key: string, value: unknown, ttlSeconds = DEFAULT_TTL): Promise<void> {
    const raw = JSON.stringify(value);
    await getRedisClient().set(key, raw, 'EX', ttlSeconds);
  },

  async del(...keys: string[]): Promise<number> {
    if (keys.length === 0) return 0;
    return getRedisClient().del(...keys);
  },

  async delByPattern(pattern: string): Promise<number> {
    const client = getRedisClient();
    const stream = client.scanStream({ match: pattern, count: 100 });
    let deleted = 0;
    const keys: string[] = [];
    for await (const chunk of stream) {
      keys.push(...chunk);
    }
    if (keys.length > 0) {
      deleted = await client.del(...keys);
    }
    return deleted;
  },

  async remember<T>(
    key: string,
    fetcher: () => Promise<T>,
    ttlSeconds = DEFAULT_TTL
  ): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null) return cached;
    const value = await fetcher();
    await this.set(key, value, ttlSeconds);
    return value;
  },

  async getOrSet<T>(key: string, fetcher: () => Promise<T>, ttlSeconds = DEFAULT_TTL): Promise<T> {
    return this.remember(key, fetcher, ttlSeconds);
  },

  async increment(key: string, by = 1): Promise<number> {
    return getRedisClient().incrby(key, by);
  },

  async expire(key: string, ttlSeconds: number): Promise<boolean> {
    return (await getRedisClient().expire(key, ttlSeconds)) === 1;
  }
};
