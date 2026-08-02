import { Router } from 'express';
import { settingController } from '@modules/settings/setting.controller';
import { authenticate } from '@core/middlewares/authenticate';
import { authorize } from '@core/middlewares/authorize';
import { validate } from '@core/middlewares/validate';
import { ROLES } from '@shared/constants/roles';
import {
  settingGroupParamsSchema,
  settingKeyParamsSchema,
  settingParamsSchema,
  settingQuerySchema,
  updateSettingSchema,
  upsertSettingSchema
} from '@modules/settings/setting.validation';

export const settingRouter: Router = Router();
settingRouter.use(authenticate);

/**
 * @swagger
 * /settings:
 *   get:
 *     summary: List settings, optionally filtered by group
 *     tags: [Settings]
 *     parameters:
 *       - in: query
 *         name: group
 *         schema: { type: string }
 *       - in: query
 *         name: includeSecrets
 *         schema: { type: boolean }
 *     responses:
 *       200:
 *         description: List of settings
 */
settingRouter.get('/', validate({ query: settingQuerySchema }), settingController.list);

/**
 * @swagger
 * /settings:
 *   post:
 *     summary: Create or update a setting by key + group
 *     tags: [Settings]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [key, value]
 *             properties:
 *               key: { type: string }
 *               group: { type: string }
 *               value: {}
 *               isSecret: { type: boolean }
 *     responses:
 *       201:
 *         description: Setting saved
 */
settingRouter.post(
  '/',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER),
  validate({ body: upsertSettingSchema }),
  settingController.upsert
);

/**
 * @swagger
 * /settings/key/{key}:
 *   get:
 *     summary: Get a setting by its unique key
 *     tags: [Settings]
 *     parameters:
 *       - in: path
 *         name: key
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Setting value
 */
settingRouter.get('/key/:key', validate({ params: settingKeyParamsSchema }), settingController.getByKey);

/**
 * @swagger
 * /settings/group/{group}:
 *   get:
 *     summary: Get all settings within a group
 *     tags: [Settings]
 *     parameters:
 *       - in: path
 *         name: group
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Grouped settings
 */
settingRouter.get('/group/:group', validate({ params: settingGroupParamsSchema }), settingController.getByGroup);

/**
 * @swagger
 * /settings/{settingId}:
 *   patch:
 *     summary: Update a setting
 *     tags: [Settings]
 *     parameters:
 *       - in: path
 *         name: settingId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               value: {}
 *     responses:
 *       200:
 *         description: Setting updated
 */
settingRouter.patch(
  '/:settingId',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER),
  validate({ params: settingParamsSchema, body: updateSettingSchema }),
  settingController.update
);

/**
 * @swagger
 * /settings/{settingId}:
 *   delete:
 *     summary: Delete a setting
 *     tags: [Settings]
 *     parameters:
 *       - in: path
 *         name: settingId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Setting deleted
 */
settingRouter.delete(
  '/:settingId',
  authorize(ROLES.ADMIN),
  validate({ params: settingParamsSchema }),
  settingController.remove
);

export default settingRouter;
