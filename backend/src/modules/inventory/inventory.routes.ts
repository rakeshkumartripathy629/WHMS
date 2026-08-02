import { Router } from 'express';
import { inventoryController } from '@modules/inventory/inventory.controller';
import { inventoryMovementController } from '@modules/inventory/inventory-movement.controller';
import { inventoryBatchController } from '@modules/inventory/inventory-batch.controller';
import { inventoryValuationController } from '@modules/inventory/inventory-valuation.controller';
import { authenticate } from '@core/middlewares/authenticate';
import { authorize } from '@core/middlewares/authorize';
import { paginate } from '@core/middlewares/paginate';
import { validate } from '@core/middlewares/validate';
import { ROLES } from '@shared/constants/roles';
import {
  createInventorySchema,
  updateInventorySchema,
  inventoryIdParamsSchema,
  inventoryQuerySchema,
  movementQuerySchema,
  batchQuerySchema,
  valuationQuerySchema
} from '@modules/inventory/inventory.validation';

export const inventoryRouter = Router();
inventoryRouter.use(authenticate);

inventoryRouter.get('/', paginate, validate({ query: inventoryQuerySchema }), inventoryController.list);
inventoryRouter.post(
  '/',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER),
  validate({ body: createInventorySchema }),
  inventoryController.create
);
inventoryRouter.get('/movements', paginate, validate({ query: movementQuerySchema }), inventoryMovementController.list);
inventoryRouter.get('/batches', validate({ query: batchQuerySchema }), inventoryBatchController.list);
inventoryRouter.get('/valuation', validate({ query: valuationQuerySchema }), inventoryValuationController.getValuation);
inventoryRouter.get('/:inventoryId', validate({ params: inventoryIdParamsSchema }), inventoryController.getById);
inventoryRouter.patch(
  '/:inventoryId',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER),
  validate({ params: inventoryIdParamsSchema, body: updateInventorySchema }),
  inventoryController.update
);
inventoryRouter.delete(
  '/:inventoryId',
  authorize(ROLES.ADMIN),
  validate({ params: inventoryIdParamsSchema }),
  inventoryController.remove
);

export default inventoryRouter;
