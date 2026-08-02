import dotenv from 'dotenv';

dotenv.config();

const parseBool = (value: string | undefined, fallback: boolean): boolean => {
  if (value === undefined) return fallback;
  return value.toLowerCase() === 'true';
};

const parseNumber = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const splitList = (value: string | undefined): string[] =>
  value
    ? value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
    : [];

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  appName: process.env.APP_NAME ?? 'SmartWMS',
  port: parseNumber(process.env.APP_PORT, 5000),
  apiPrefix: process.env.API_PREFIX ?? '/api',
  apiVersion: process.env.API_VERSION ?? 'v1',
  appUrl: process.env.APP_URL ?? 'http://localhost:5000',
  clientUrl: process.env.CLIENT_URL ?? 'http://localhost:3000',

  mongo: {
    uri: process.env.MONGO_URI ?? 'mongodb://localhost:27017/smart_wms',
    poolSize: parseNumber(process.env.MONGO_POOL_SIZE, 10),
    serverSelectionTimeoutMS: parseNumber(process.env.MONGO_SERVER_SELECTION_TIMEOUT_MS, 5000)
  },

  redis: {
    host: process.env.REDIS_HOST ?? 'localhost',
    port: parseNumber(process.env.REDIS_PORT, 6379),
    username: process.env.REDIS_USERNAME ?? 'default',
    password: process.env.REDIS_PASSWORD ?? '',
    db: parseNumber(process.env.REDIS_DB, 0),
    keyPrefix: process.env.REDIS_KEY_PREFIX ?? 'smartwms:',
    cacheTTL: parseNumber(process.env.REDIS_CACHE_TTL, 300)
  },
  kafka: {
    brokers: splitList(process.env.KAFKA_BROKERS),
    clientId: process.env.KAFKA_CLIENT_ID ?? `${process.env.APP_NAME ?? 'smartwms'}-producer`,
    ssl: parseBool(process.env.KAFKA_SSL, false),
    sasl: {
      mechanism: process.env.KAFKA_SASL_MECHANISM ?? undefined,
      username: process.env.KAFKA_SASL_USERNAME ?? undefined,
      password: process.env.KAFKA_SASL_PASSWORD ?? undefined
    }
  },

  elasticsearch: {
    node: process.env.ELASTICSEARCH_NODE ?? '',
    username: process.env.ELASTICSEARCH_USERNAME ?? undefined,
    password: process.env.ELASTICSEARCH_PASSWORD ?? undefined,
    apiKey: process.env.ELASTICSEARCH_API_KEY ?? undefined
  },

  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET ?? '',
    refreshSecret: process.env.JWT_REFRESH_SECRET ?? '',
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d',
    issuer: process.env.JWT_ISSUER ?? 'smartwms',
    audience: process.env.JWT_AUDIENCE ?? 'smartwms-api',
    cookieName: process.env.JWT_COOKIE_NAME ?? 'swms_refresh',
    cookieSecure: parseBool(process.env.JWT_COOKIE_SECURE, false)
  },

  security: {
    bcryptRounds: parseNumber(process.env.BCRYPT_ROUNDS, 12),
    corsWhitelist: splitList(process.env.CORS_WHITELIST),
    rateLimitWindowMs: parseNumber(process.env.RATE_LIMIT_WINDOW_MS, 60000),
    rateLimitMax: parseNumber(process.env.RATE_LIMIT_MAX, 100),
    rateLimitAuthMax: parseNumber(process.env.RATE_LIMIT_AUTH_MAX, 10),
    loginMaxAttempts: parseNumber(process.env.LOGIN_MAX_ATTEMPTS, 5),
    loginLockDurationMin: parseNumber(process.env.LOGIN_LOCK_DURATION_MIN, 15),
    otpExpiresInMin: parseNumber(process.env.OTP_EXPIRES_IN_MIN, 10),
    reservationExpiresInMin: parseNumber(process.env.RESERVATION_EXPIRES_IN_MIN, 15),
    passwordMinLength: parseNumber(process.env.PASSWORD_MIN_LENGTH, 8)
  },

  mail: {
    host: process.env.SMTP_HOST ?? 'smtp.gmail.com',
    port: parseNumber(process.env.SMTP_PORT, 587),
    secure: parseBool(process.env.SMTP_SECURE, false),
    user: process.env.SMTP_USER ?? '',
    pass: process.env.SMTP_PASS ?? '',
    from: process.env.MAIL_FROM ?? 'SmartWMS <no-reply@smartwms.io>'
  },

  upload: {
    dir: process.env.UPLOAD_DIR ?? 'uploads',
    maxSizeMB: parseNumber(process.env.UPLOAD_MAX_SIZE_MB, 10),
    allowedMime: splitList(process.env.UPLOAD_ALLOWED_MIME)
  },

  scheduler: {
    reservationExpiryIntervalSec: parseNumber(
      process.env.SCHEDULER_RESERVATION_EXPIRY_INTERVAL_SEC,
      60
    ),
    batchExpiryCheckIntervalSec: parseNumber(process.env.SCHEDULER_BATCH_EXPIRY_INTERVAL_SEC, 3600)
  },

  isProduction: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test'
} as const;

export type Env = typeof env;
