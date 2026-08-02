import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from '@config/database';
import { connectRedis, disconnectRedis } from '@config/redis';
import { env } from '@config/env';
import { Logger } from '@config/logger';
import { socketManager } from '@shared/services/realtime.service';
import { scheduler } from '@shared/services/scheduler.service';
import { reservationService } from '@modules/reservations/reservation.service';
import http from 'node:http';

async function bootstrap(): Promise<void> {
  try {
    if (!env.jwt.accessSecret || !env.jwt.refreshSecret) {
      throw new Error('JWT secrets are not configured. Set JWT_ACCESS_SECRET and JWT_REFRESH_SECRET.');
    }

    await connectDatabase();
    await connectRedis();

    const app = createApp();
    const server = http.createServer(app);

    socketManager.initialize(server);

    scheduler.register(
      'reservation-expiry',
      env.scheduler.reservationExpiryIntervalSec * 1000,
      () => reservationService.expireOverdue()
    );
    scheduler.start();

    server.listen(env.port, () => {
      Logger.info(
        `${env.appName} server started on port ${env.port} (${env.nodeEnv})`
      );
      Logger.info(`API base: ${env.apiPrefix}/${env.apiVersion}`);
      Logger.info(`Swagger docs: http://localhost:${env.port}/api-docs`);
    });

    const shutdown = async (signal: string): Promise<void> => {
      Logger.warn(`${signal} received, shutting down gracefully`);
      scheduler.stop();
      server.close(async () => {
        await disconnectDatabase();
        await disconnectRedis();
        process.exit(0);
      });
      setTimeout(() => process.exit(1), 10000).unref();
    };

    process.on('SIGTERM', () => void shutdown('SIGTERM'));
    process.on('SIGINT', () => void shutdown('SIGINT'));
    process.on('unhandledRejection', (reason) => {
      Logger.error('Unhandled promise rejection', reason);
    });
    process.on('uncaughtException', (error) => {
      Logger.error('Uncaught exception', error);
    });
 } catch (error) {
  console.error('BOOTSTRAP ERROR:', error);
  Logger.error('Failed to bootstrap application', error);
  process.exit(1);
}
}

void bootstrap();
