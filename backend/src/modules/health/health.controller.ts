import type { Response } from 'express';
import mongoose from 'mongoose';
import { getRedisClient } from '@config/redis';
import { env } from '@config/env';
import { ApiResponse } from '@core/responses/ApiResponse';
import type { AuthenticatedRequest } from '@core/interfaces/request.types';
import { asyncHandler } from '@shared/utils/asyncHandler';

interface HealthStatus {
  status: 'ok' | 'degraded';
  service: string;
  version: string;
  environment: string;
  uptime: number;
  timestamp: string;
  checks: {
    database: { status: string; detail: string };
    redis: { status: string; detail: string };
  };
}

export const healthController = {
  check: asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
    const checks: HealthStatus['checks'] = {
      database: { status: 'up', detail: 'connected' },
      redis: { status: 'up', detail: 'connected' }
    };

    const dbState = mongoose.connection.readyState;
    if (dbState !== 1) {
      checks.database = { status: 'down', detail: `connection state ${dbState}` };
    }

    let redisOk = false;
    try {
      redisOk = (await getRedisClient().ping()) === 'PONG';
    } catch {
      redisOk = false;
    }
    if (!redisOk) {
      checks.redis = { status: 'down', detail: 'ping failed' };
    }

    const status: HealthStatus =
      dbState === 1 && redisOk
        ? {
            status: 'ok',
            service: env.appName,
            version: '1.0.0',
            environment: env.nodeEnv,
            uptime: process.uptime(),
            timestamp: new Date().toISOString(),
            checks
          }
        : {
            status: 'degraded',
            service: env.appName,
            version: '1.0.0',
            environment: env.nodeEnv,
            uptime: process.uptime(),
            timestamp: new Date().toISOString(),
            checks
          };

    const httpStatus = status.status === 'ok' ? 200 : 503;
    res.status(httpStatus).json(ApiResponse.success(status, 'Service health status', httpStatus));
  }),

  liveness: asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
    res.status(200).json(
      ApiResponse.success(
        { status: 'alive', uptime: process.uptime() },
        'Service is alive',
        200
      )
    );
  })
};

export default healthController;
