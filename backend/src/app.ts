import express, { type Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import swaggerUi from 'swagger-ui-express';
import { env } from '@config/env';
import { swaggerSpec } from '@config/swagger';
import {
  assignRequestId,
  errorHandler,
  globalRateLimiter,
  httpRequestLogger,
  notFoundHandler,
  sanitizeRequest
} from '@core/middlewares';
import { registerModuleRoutes } from '@modules/index';

const apiBasePath = `${env.apiPrefix}/${env.apiVersion}`;

export function createApp(): Express {
  const app = express();

  app.disable('x-powered-by');

  app.use(
    helmet({
      contentSecurityPolicy: env.isProduction ? undefined : false,
      crossOriginResourcePolicy: { policy: 'cross-origin' }
    })
  );

  app.use(
    cors({
      origin: env.isProduction
        ? (origin, callback) => {
            if (!origin || env.security.corsWhitelist.includes(origin)) {
              callback(null, true);
              return;
            }
            callback(new Error('Not allowed by CORS'));
          }
        : true,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
    })
  );

  app.use(compression());
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(cookieParser());
  app.use(assignRequestId);
  app.use(httpRequestLogger);
  app.use(globalRateLimiter);
  app.use(sanitizeRequest);

  app.get('/api-docs.json', (_req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });

  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customSiteTitle: `${env.appName} API Documentation`,
    swaggerOptions: { persistAuthorization: true }
  }));

  app.get('/', (_req, res) => {
    res.status(200).json({
      service: env.appName,
      status: 'running',
      docs: '/api-docs',
      health: `${apiBasePath}/health`
    });
  });

  app.use(apiBasePath, registerModuleRoutes());

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
