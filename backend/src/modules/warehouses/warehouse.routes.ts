import { Router } from 'express';
import { warehouseController } from '@modules/warehouses/warehouse.controller';
import { authenticate } from '@core/middlewares/authenticate';
import { authorize } from '@core/middlewares/authorize';
import { paginate } from '@core/middlewares/paginate';
import { validate } from '@core/middlewares/validate';
import { ROLES } from '@shared/constants/roles';
import {
  createWarehouseSchema,
  updateWarehouseSchema,
  warehouseIdParamsSchema
} from '@modules/warehouses/warehouse.validation';

export const warehouseRouter: Router = Router();

warehouseRouter.use(authenticate);

/**
 * @swagger
 * /warehouses:
 *   get:
 *     summary: List warehouses with pagination, search and filters
 *     tags: [Warehouses]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *       - in: query
 *         name: type
 *         schema: { type: string, enum: [DISTRIBUTION, STORAGE, FULFILLMENT, CROSS_DOCK, COLD_STORAGE] }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [ACTIVE, INACTIVE, MAINTENANCE] }
 *       - in: query
 *         name: sortBy
 *         schema: { type: string, default: createdAt }
 *       - in: query
 *         name: sortOrder
 *         schema: { type: string, enum: [asc, desc], default: desc }
 *     responses:
 *       200:
 *         description: Paginated list of warehouses
 */
warehouseRouter.get('/', paginate, warehouseController.list);

/**
 * @swagger
 * /warehouses:
 *   post:
 *     summary: Create a new warehouse
 *     tags: [Warehouses]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string }
 *               type: { type: string, enum: [DISTRIBUTION, STORAGE, FULFILLMENT, CROSS_DOCK, COLD_STORAGE] }
 *               status: { type: string, enum: [ACTIVE, INACTIVE, MAINTENANCE] }
 *               description: { type: string }
 *               phone: { type: string }
 *               email: { type: string, format: email }
 *               managerId: { type: string }
 *               isDefault: { type: boolean }
 *     responses:
 *       201:
 *         description: Warehouse created
 *       409:
 *         description: Warehouse with this name already exists
 */
warehouseRouter.post(
  '/',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER),
  validate({ body: createWarehouseSchema }),
  warehouseController.create
);

/**
 * @swagger
 * /warehouses/{warehouseId}:
 *   get:
 *     summary: Get a single warehouse by id
 *     tags: [Warehouses]
 *     parameters:
 *       - in: path
 *         name: warehouseId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Warehouse details
 *       404:
 *         description: Warehouse not found
 */
warehouseRouter.get(
  '/:warehouseId',
  validate({ params: warehouseIdParamsSchema }),
  warehouseController.getById
);

/**
 * @swagger
 * /warehouses/{warehouseId}:
 *   patch:
 *     summary: Update a warehouse
 *     tags: [Warehouses]
 *     parameters:
 *       - in: path
 *         name: warehouseId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               type: { type: string, enum: [DISTRIBUTION, STORAGE, FULFILLMENT, CROSS_DOCK, COLD_STORAGE] }
 *               status: { type: string, enum: [ACTIVE, INACTIVE, MAINTENANCE] }
 *               description: { type: string }
 *               phone: { type: string }
 *               email: { type: string, format: email }
 *               managerId: { type: string }
 *               isDefault: { type: boolean }
 *     responses:
 *       200:
 *         description: Warehouse updated
 *       404:
 *         description: Warehouse not found
 */
warehouseRouter.patch(
  '/:warehouseId',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER),
  validate({ params: warehouseIdParamsSchema, body: updateWarehouseSchema }),
  warehouseController.update
);

/**
 * @swagger
 * /warehouses/{warehouseId}:
 *   delete:
 *     summary: Soft-delete a warehouse
 *     tags: [Warehouses]
 *     parameters:
 *       - in: path
 *         name: warehouseId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Warehouse deleted
 *       404:
 *         description: Warehouse not found
 */
warehouseRouter.delete(
  '/:warehouseId',
  authorize(ROLES.ADMIN),
  validate({ params: warehouseIdParamsSchema }),
  warehouseController.remove
);

/**
 * @swagger
 * /warehouses/{warehouseId}/default:
 *   patch:
 *     summary: Mark a warehouse as the default
 *     tags: [Warehouses]
 *     parameters:
 *       - in: path
 *         name: warehouseId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Warehouse marked as default
 *       404:
 *         description: Warehouse not found
 */
warehouseRouter.patch(
  '/:warehouseId/default',
  authorize(ROLES.ADMIN),
  validate({ params: warehouseIdParamsSchema }),
  warehouseController.setDefault
);

export default warehouseRouter;
