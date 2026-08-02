import mongoose from 'mongoose';
import { env } from '@config/env';
import { Logger } from '@config/logger';

export async function connectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    Logger.info('MongoDB already connected');
    return;
  }

  mongoose.connection.on('connected', () => {
    Logger.info(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
  });

  mongoose.connection.on('error', (error) => {
    Logger.error('MongoDB connection error', error);
  });

  mongoose.connection.on('disconnected', () => {
    Logger.warn('MongoDB disconnected');
  });

  await mongoose.connect(env.mongo.uri, {
    maxPoolSize: env.mongo.poolSize,
    serverSelectionTimeoutMS: env.mongo.serverSelectionTimeoutMS,
    autoIndex: !env.isProduction,
    autoCreate: true
  });
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  Logger.info('MongoDB disconnected');
}

export const getConnection = (): mongoose.Connection => mongoose.connection;
