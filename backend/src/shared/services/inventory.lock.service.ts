import { randomUUID } from 'node:crypto';
import { getRedisClient } from '@config/redis';
import { ConflictException } from '@core/exceptions';

const LOCK_PREFIX = 'inventory:lock:';

const RELEASE_SCRIPT = `
if redis.call('get', KEYS[1]) == ARGV[1] then
  return redis.call('del', KEYS[1])
end
return 0
`;

export interface LockOptions {
  ttlMs?: number;
  retries?: number;
  retryDelayMs?: number;
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export const inventoryLockService = {
  keyFor(productId: string, warehouseId: string): string {
    return `${LOCK_PREFIX}${productId}:${warehouseId}`;
  },

  async acquire(
    productId: string,
    warehouseId: string,
    options: LockOptions = {}
  ): Promise<string | null> {
    const { ttlMs = 5000, retries = 10, retryDelayMs = 150 } = options;
    const key = this.keyFor(productId, warehouseId);
    const token = randomUUID();
    const client = getRedisClient();

    for (let attempt = 0; attempt <= retries; attempt++) {
      const result = await client.set(key, token, 'PX', ttlMs, 'NX');
      if (result === 'OK') return token;
      if (attempt < retries) await sleep(retryDelayMs);
    }
    return null;
  },

  async release(productId: string, warehouseId: string, token: string): Promise<void> {
    const key = this.keyFor(productId, warehouseId);
    await getRedisClient().eval(RELEASE_SCRIPT, 1, key, token);
  },

  async withLock<T>(
    productId: string,
    warehouseId: string,
    task: () => Promise<T>,
    options: LockOptions = {}
  ): Promise<T> {
    const token = await this.acquire(productId, warehouseId, options);
    if (!token) {
      throw new ConflictException('Inventory is busy, please retry shortly');
    }
    try {
      return await task();
    } finally {
      await this.release(productId, warehouseId, token);
    }
  }
};
