import { Router } from 'express';
import { analyticsController } from '@modules/analytics/analytics.controller';
import { authenticate } from '@core/middlewares/authenticate';
import { authorize } from '@core/middlewares/authorize';
import { validate } from '@core/middlewares/validate';
import { ROLES } from '@shared/constants/roles';
import { analyticsQuerySchema } from '@modules/analytics/analytics.validation';

export const analyticsRouter: Router = Router();
analyticsRouter.use(authenticate);
analyticsRouter.use(authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER, ROLES.AUDITOR));

/**
 * @swagger
 * /analytics/overview:
 *   get:
 *     summary: KPI overview (revenue, orders, inventory value, low stock)
 *     tags: [Analytics]
 *     parameters:
 *       - in: query
 *         name: warehouseId
 *         schema: { type: string }
 *       - in: query
 *         name: from
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: to
 *         schema: { type: string, format: date }
 *     responses:
 *       200:
 *         description: KPIs
 */
analyticsRouter.get('/overview', validate({ query: analyticsQuerySchema }), analyticsController.overview);

/**
 * @swagger
 * /analytics/sales-trend:
 *   get:
 *     summary: Sales trend grouped by day/week/month
 *     tags: [Analytics]
 *     parameters:
 *       - in: query
 *         name: warehouseId
 *         schema: { type: string }
 *       - in: query
 *         name: from
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: to
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: period
 *         schema: { type: string, enum: [day, week, month] }
 *     responses:
 *       200:
 *         description: Trend series
 */
analyticsRouter.get('/sales-trend', validate({ query: analyticsQuerySchema }), analyticsController.salesTrend);

/**
 * @swagger
 * /analytics/top-products:
 *   get:
 *     summary: Best-selling products
 *     tags: [Analytics]
 *     parameters:
 *       - in: query
 *         name: warehouseId
 *         schema: { type: string }
 *       - in: query
 *         name: from
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: to
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: limit
 *         schema: { type: number }
 *     responses:
 *       200:
 *         description: Top products
 */
analyticsRouter.get('/top-products', validate({ query: analyticsQuerySchema }), analyticsController.topProducts);

/**
 * @swagger
 * /analytics/order-status:
 *   get:
 *     summary: Order status distribution
 *     tags: [Analytics]
 *     parameters:
 *       - in: query
 *         name: warehouseId
 *         schema: { type: string }
 *       - in: query
 *         name: from
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: to
 *         schema: { type: string, format: date }
 *     responses:
 *       200:
 *         description: Status counts
 */
analyticsRouter.get('/order-status', validate({ query: analyticsQuerySchema }), analyticsController.orderStatus);

/**
 * @swagger
 * /analytics/warehouse-performance:
 *   get:
 *     summary: Per-warehouse inventory performance
 *     tags: [Analytics]
 *     responses:
 *       200:
 *         description: Warehouse performance rows
 */
analyticsRouter.get('/warehouse-performance', analyticsController.warehousePerformance);

/**
 * @swagger
 * /analytics/inventory-valuation:
 *   get:
 *     summary: Inventory value by warehouse
 *     tags: [Analytics]
 *     responses:
 *       200:
 *         description: Valuation rows
 */
analyticsRouter.get('/inventory-valuation', analyticsController.inventoryValuation);

/**
 * @swagger
 * /analytics/dead-stock:
 *   get:
 *     summary: Dead stock (no movement in N days)
 *     tags: [Analytics]
 *     parameters:
 *       - in: query
 *         name: days
 *         schema: { type: number }
 *       - in: query
 *         name: warehouseId
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Dead stock rows
 */
analyticsRouter.get('/dead-stock', analyticsController.deadStock);

export default analyticsRouter;
