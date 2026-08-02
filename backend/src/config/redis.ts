import Redis from 'ioredis';
import { env } from '@config/env';
import { Logger } from '@config/logger';

let redisClient: Redis | null = null;

export function getRedisClient(): Redis {
  if (!redisClient) {
    redisClient = new Redis({
      host: env.redis.host,
      port: env.redis.port,
      username: env.redis.username,
      password: env.redis.password,
      db: env.redis.db,
      keyPrefix: env.redis.keyPrefix,

      lazyConnect: true,

      // Required for Upstash
      tls: {},

      enableReadyCheck: false,
      maxRetriesPerRequest: null,

      retryStrategy(times) {
        return Math.min(times * 100, 3000);
      },
    });

    redisClient.on('connect', () => {
      Logger.info(`Redis connected: ${env.redis.host}:${env.redis.port}`);
    });

    redisClient.on('ready', () => {
      Logger.info('Redis ready');
    });

    redisClient.on('error', (error) => {
      console.error('REDIS ERROR:', error);
      Logger.error('Redis error', error);
    });

    redisClient.on('close', () => {
      Logger.warn('Redis connection closed');
    });

    redisClient.on('reconnecting', () => {
      Logger.warn('Redis reconnecting...');
    });

    redisClient.on('end', () => {
      Logger.warn('Redis connection ended');
    });
  }

  return redisClient;
}

export async function connectRedis(): Promise<void> {
  const client = getRedisClient();

  if (client.status === 'ready') {
    return;
  }

  await client.connect();

  const pong = await client.ping();
  Logger.info(`Redis Ping: ${pong}`);
}

export async function disconnectRedis(): Promise<void> {
  if (!redisClient) return;

  try {
    await redisClient.quit();
  } finally {
    redisClient = null;
  }
}

export { redisClient };