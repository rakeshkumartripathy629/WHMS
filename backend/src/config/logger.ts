import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import path from 'node:path';
import fs from 'node:fs';
import { env } from '@config/env';

const { combine, timestamp, printf, colorize, errors } = winston.format;

const logDir = path.join(process.cwd(), 'logs');

if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

const consoleFormat = combine(
  colorize({ all: true }),
  timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  errors({ stack: true }),
  printf(({ level, message, timestamp, stack, context }) => {
    const meta = context ? ` [${context}]` : '';
    return `${timestamp} ${level}${meta}: ${stack ?? message}`;
  })
);

const fileFormat = combine(
  timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  errors({ stack: true }),
  printf(({ level, message, timestamp, stack, context }) => {
    const meta = context ? ` [${context}]` : '';
    return `${timestamp} ${level}${meta}: ${stack ?? message}`;
  })
);

const transports: winston.transport[] = [new winston.transports.Console({ format: consoleFormat })];

if (!env.isTest) {
  transports.push(
    new DailyRotateFile({
      filename: path.join(logDir, 'app-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '14d',
      format: fileFormat
    }),
    new DailyRotateFile({
      filename: path.join(logDir, 'error-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      level: 'error',
      maxSize: '20m',
      maxFiles: '30d',
      format: fileFormat
    })
  );
}

export const logger = winston.createLogger({
  level: env.isTest ? 'error' : env.isProduction ? 'info' : 'debug',
  defaultMeta: { service: env.appName },
  transports,
  exitOnError: false
});

export class Logger {
  static info(message: string, meta?: unknown): void {
    logger.info(message, { ...(meta as object) });
  }

  static warn(message: string, meta?: unknown): void {
    logger.warn(message, { ...(meta as object) });
  }

  static error(message: string, error?: unknown, context?: string): void {
    logger.error(message, { error, context });
  }

  static debug(message: string, meta?: unknown): void {
    logger.debug(message, { ...(meta as object) });
  }
}

export default logger;
