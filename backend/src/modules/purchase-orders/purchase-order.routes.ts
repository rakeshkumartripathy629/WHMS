import { Router } from 'express';
import { purchaseOrderController } from '@modules/purchase-orders/purchase-order.controller';
import { authenticate } from '@core/middlewares/authenticate';
import { authorize } from '@core/middlewares/authorize';
import { paginate } from '@core/middlewares/paginate';
import { validate } from '@core/middlewares/validate';
import { ROLES } from '@shared/constants/roles';
import {
  createPurchaseOrderSchema,
  updatePurchaseOrderSchema,
  purchaseOrderIdParamsSchema,
  purchaseOrderQuerySchema
} from '@modules/purchase-orders/purchase-order.validation';

export const purchaseOrderRouter = Router();
purchaseOrderRouter.use(authenticate);

purchaseOrderRouter.get(
  '/',
  paginate,
  validate({ query: purchaseOrderQuerySchema }),
  purchaseOrderController.list
);
purchaseOrderRouter.post(
  '/',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER),
  validate({ body: createPurchaseOrderSchema }),
  purchaseOrderController.create
);
purchaseOrderRouter.get(
  '/:purchaseOrderId',
  validate({ params: purchaseOrderIdParamsSchema }),
  purchaseOrderController.getById
);
purchaseOrderRouter.patch(
  '/:purchaseOrderId',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER),
  validate({ params: purchaseOrderIdParamsSchema, body: updatePurchaseOrderSchema }),
  purchaseOrderController.update
);
purchaseOrderRouter.delete(
  '/:purchaseOrderId',
  authorize(ROLES.ADMIN),
  validate({ params: purchaseOrderIdParamsSchema }),
  purchaseOrderController.remove
);

export default purchaseOrderRouter;
