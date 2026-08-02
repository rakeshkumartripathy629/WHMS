process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-access-secret-min-32-characters-long!!';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-min-32-characters-long!';
process.env.MONGO_URI = 'mongodb://localhost:27017/smart_wms_test';
process.env.SMTP_HOST = 'localhost';
process.env.SMTP_PORT = '2525';
process.env.RATE_LIMIT_MAX = '1000';
process.env.RATE_LIMIT_AUTH_MAX = '1000';
process.env.LOGIN_MAX_ATTEMPTS = '5';
process.env.OTP_EXPIRES_IN_MIN = '10';

const redisStore = new Map<string, { value: string; ttl: number }>();

jest.mock('@shared/services/redis.service', () => ({
  cacheService: {
    __store: redisStore,
    async get<T>(key: string): Promise<T | null> {
      const entry = redisStore.get(key);
      if (!entry) return null;
      if (Date.now() > entry.ttl) {
        redisStore.delete(key);
        return null;
      }
      return JSON.parse(entry.value) as T;
    },
    async set(key: string, value: unknown, ttl: number): Promise<void> {
      redisStore.set(key, { value: JSON.stringify(value), ttl: Date.now() + ttl * 1000 });
    },
    async del(...keys: string[]): Promise<number> {
      let count = 0;
      keys.forEach((k) => {
        if (redisStore.delete(k)) count += 1;
      });
      return count;
    },
    async delByPattern(pattern: string): Promise<number> {
      const regex = new RegExp(pattern.replace('*', '.*'));
      let count = 0;
      for (const key of redisStore.keys()) {
        if (regex.test(key)) {
          redisStore.delete(key);
          count++;
        }
      }
      return count;
    },
    async remember<T>(key: string, fetcher: () => Promise<T>, ttlSeconds = 300): Promise<T> {
      const cached = await this.get<T>(key);
      if (cached !== null) return cached;
      const value = await fetcher();
      await this.set(key, value, ttlSeconds);
      return value;
    },
    async getOrSet<T>(key: string, fetcher: () => Promise<T>, ttlSeconds = 300): Promise<T> {
      return this.remember(key, fetcher, ttlSeconds);
    },
    async increment(key: string, by = 1): Promise<number> {
      const entry = redisStore.get(key);
      const current = entry ? parseInt(JSON.parse(entry.value), 10) : 0;
      const next = current + by;
      await this.set(key, next, 3600);
      return next;
    },
    async expire(key: string, ttlSeconds: number): Promise<boolean> {
      const entry = redisStore.get(key);
      if (!entry) return false;
      entry.ttl = Date.now() + ttlSeconds * 1000;
      return true;
    }
  }
}));

jest.mock('@config/logger', () => {
  const noop = {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn()
  };
  return {
    logger: noop,
    Logger: {
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
      debug: jest.fn()
    },
    __esModule: true,
    default: noop
  };
});
