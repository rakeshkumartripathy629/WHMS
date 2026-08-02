import { Router } from 'express';
import { reportController } from '@modules/reports/report.controller';
import { authenticate } from '@core/middlewares/authenticate';
import { authorize } from '@core/middlewares/authorize';
import { validate } from '@core/middlewares/validate';
import { ROLES } from '@shared/constants/roles';
import {
  inventoryReportQuerySchema,
  movementReportQuerySchema,
  purchaseReportQuerySchema,
  salesReportQuerySchema
} from '@modules/reports/report.validation';

export const reportRouter: Router = Router();
reportRouter.use(authenticate);
reportRouter.use(authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER, ROLES.AUDITOR));

/**
 * @swagger
 * /reports/inventory:
 *   get:
 *     summary: Inventory valuation report (JSON/CSV/Excel/PDF)
 *     tags: [Reports]
 *     parameters:
 *       - in: query
 *         name: warehouseId
 *         schema: { type: string }
 *       - in: query
 *         name: categoryId
 *         schema: { type: string }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [IN_STOCK, LOW_STOCK, OUT_OF_STOCK, DAMAGED, EXPIRED] }
 *       - in: query
 *         name: format
 *         schema: { type: string, enum: [json, csv, excel, pdf] }
 *     responses:
 *       200:
 *         description: Report payload or file download
 */
reportRouter.get('/inventory', validate({ query: inventoryReportQuerySchema }), reportController.inventory);

/**
 * @swagger
 * /reports/sales:
 *   get:
 *     summary: Sales report (JSON/CSV/Excel/PDF)
 *     tags: [Reports]
 *     parameters:
 *       - in: query
 *         name: from
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: to
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: warehouseId
 *         schema: { type: string }
 *       - in: query
 *         name: status
 *         schema: { type: string }
 *       - in: query
 *         name: format
 *         schema: { type: string, enum: [json, csv, excel, pdf] }
 *     responses:
 *       200:
 *         description: Report payload or file download
 */
reportRouter.get('/sales', validate({ query: salesReportQuerySchema }), reportController.sales);

/**
 * @swagger
 * /reports/purchases:
 *   get:
 *     summary: Purchase report (JSON/CSV/Excel/PDF)
 *     tags: [Reports]
 *     parameters:
 *       - in: query
 *         name: from
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: to
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: supplierId
 *         schema: { type: string }
 *       - in: query
 *         name: warehouseId
 *         schema: { type: string }
 *       - in: query
 *         name: status
 *         schema: { type: string }
 *       - in: query
 *         name: format
 *         schema: { type: string, enum: [json, csv, excel, pdf] }
 *     responses:
 *       200:
 *         description: Report payload or file download
 */
reportRouter.get('/purchases', validate({ query: purchaseReportQuerySchema }), reportController.purchases);

/**
 * @swagger
 * /reports/stock-movements:
 *   get:
 *     summary: Stock movement report (JSON/CSV/Excel/PDF)
 *     tags: [Reports]
 *     parameters:
 *       - in: query
 *         name: warehouseId
 *         schema: { type: string }
 *       - in: query
 *         name: productId
 *         schema: { type: string }
 *       - in: query
 *         name: type
 *         schema: { type: string }
 *       - in: query
 *         name: from
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: to
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: format
 *         schema: { type: string, enum: [json, csv, excel, pdf] }
 *     responses:
 *       200:
 *         description: Report payload or file download
 */
reportRouter.get('/stock-movements', validate({ query: movementReportQuerySchema }), reportController.movements);

/**
 * @swagger
 * /reports/low-stock:
 *   get:
 *     summary: Low stock report
 *     tags: [Reports]
 *     responses:
 *       200:
 *         description: Low stock items
 */
reportRouter.get('/low-stock', reportController.lowStock);

/**
 * @swagger
 * /reports/warehouses:
 *   get:
 *     summary: Warehouse performance summary
 *     tags: [Reports]
 *     responses:
 *       200:
 *         description: Warehouse summary rows
 */
reportRouter.get('/warehouses', reportController.warehouses);

export default reportRouter;
