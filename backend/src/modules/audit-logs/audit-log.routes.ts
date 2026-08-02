import { Router } from 'express';
import { auditLogController } from '@modules/audit-logs/audit-log.controller';
import { authenticate } from '@core/middlewares/authenticate';
import { authorize } from '@core/middlewares/authorize';
import { paginate } from '@core/middlewares/paginate';
import { validate } from '@core/middlewares/validate';
import { ROLES } from '@shared/constants/roles';
import {
  auditLogParamsSchema,
  auditLogQuerySchema
} from '@modules/audit-logs/audit-log.validation';

export const auditLogRouter: Router = Router();
auditLogRouter.use(authenticate);
auditLogRouter.use(authorize(ROLES.ADMIN, ROLES.AUDITOR));

/**
 * @swagger
 * /audit-logs:
 *   get:
 *     summary: List audit trail entries with filters (admin/auditor only)
 *     tags: [Audit Logs]
 *     parameters:
 *       - in: query
 *         name: action
 *         schema: { type: string }
 *       - in: query
 *         name: entity
 *         schema: { type: string }
 *       - in: query
 *         name: actorId
 *         schema: { type: string }
 *       - in: query
 *         name: actorEmail
 *         schema: { type: string }
 *       - in: query
 *         name: entityId
 *         schema: { type: string }
 *       - in: query
 *         name: from
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: to
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: page
 *         schema: { type: number }
 *       - in: query
 *         name: limit
 *         schema: { type: number }
 *     responses:
 *       200:
 *         description: Paginated audit logs
 */
auditLogRouter.get('/', paginate, validate({ query: auditLogQuerySchema }), auditLogController.list);

/**
 * @swagger
 * /audit-logs/{auditLogId}:
 *   get:
 *     summary: Get a single audit log entry
 *     tags: [Audit Logs]
 *     parameters:
 *       - in: path
 *         name: auditLogId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Audit log entry
 */
auditLogRouter.get(
  '/:auditLogId',
  validate({ params: auditLogParamsSchema }),
  auditLogController.getById
);

export default auditLogRouter;
