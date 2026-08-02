import { Router } from 'express';
import { healthController } from '@modules/health/health.controller';
import { globalRateLimiter } from '@core/middlewares/rateLimiter';

/**
 * @swagger
 * /health:
 *   get:
 *     summary: Service health check
 *     tags: [Health]
 *     security: []
 *     responses:
 *       200:
 *         description: Service healthy
 *       503:
 *         description: Service degraded
 */
/**
 * @swagger
 * /health/live:
 *   get:
 *     summary: Liveness probe
 *     tags: [Health]
 *     security: []
 *     responses:
 *       200:
 *         description: Service alive
 */
export const healthRouter: Router = Router();

healthRouter.use(globalRateLimiter);
healthRouter.get('/', healthController.check);
healthRouter.get('/live', healthController.liveness);

export default healthRouter;
