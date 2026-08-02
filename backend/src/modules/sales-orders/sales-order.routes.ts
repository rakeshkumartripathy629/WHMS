import { Router } from 'express';
import { salesOrderController } from './sales-order.controller';
import { authenticate } from '@core/middlewares/authenticate';
import { authorize } from '@core/middlewares/authorize';
import { paginate } from '@core/middlewares/paginate';
import { validate } from '@core/middlewares/validate';
import { ROLES } from '@shared/constants/roles';
import {
  createSalesOrderSchema,
  updateSalesOrderSchema,
  salesOrderIdParamsSchema,
  salesOrderQuerySchema
} from './sales-order.validation';

export const salesOrderRouter: Router = Router();

salesOrderRouter.use(authenticate);

salesOrderRouter.get(
  '/',
  paginate,
  validate({ query: salesOrderQuerySchema }),
  salesOrderController.list
);

salesOrderRouter.post(
  '/',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER),
  validate({ body: createSalesOrderSchema }),
  salesOrderController.create
);

salesOrderRouter.get(
  '/:salesOrderId',
  validate({ params: salesOrderIdParamsSchema }),
  salesOrderController.getById
);

salesOrderRouter.patch(
  '/:salesOrderId',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER),
  validate({ params: salesOrderIdParamsSchema, body: updateSalesOrderSchema }),
  salesOrderController.update
);

salesOrderRouter.delete(
  '/:salesOrderId',
  authorize(ROLES.ADMIN),
  validate({ params: salesOrderIdParamsSchema }),
  salesOrderController.remove
);

export default salesOrderRouter;
