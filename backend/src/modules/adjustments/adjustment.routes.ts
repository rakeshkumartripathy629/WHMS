import { Router } from 'express';
import { adjustmentController } from './adjustment.controller';
import { authenticate } from '@core/middlewares/authenticate';
import { authorize } from '@core/middlewares/authorize';
import { paginate } from '@core/middlewares/paginate';
import { validate } from '@core/middlewares/validate';
import { ROLES } from '@shared/constants/roles';
import {
  createAdjustmentSchema,
  updateAdjustmentSchema,
  adjustmentIdParamsSchema,
  adjustmentQuerySchema
} from './adjustment.validation';

export const adjustmentRouter: Router = Router();

adjustmentRouter.use(authenticate);

adjustmentRouter.get(
  '/',
  paginate,
  validate({ query: adjustmentQuerySchema }),
  adjustmentController.list
);

adjustmentRouter.post(
  '/',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER),
  validate({ body: createAdjustmentSchema }),
  adjustmentController.create
);

adjustmentRouter.get(
  '/:adjustmentId',
  validate({ params: adjustmentIdParamsSchema }),
  adjustmentController.getById
);

adjustmentRouter.patch(
  '/:adjustmentId',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER),
  validate({ params: adjustmentIdParamsSchema, body: updateAdjustmentSchema }),
  adjustmentController.update
);

adjustmentRouter.delete(
  '/:adjustmentId',
  authorize(ROLES.ADMIN),
  validate({ params: adjustmentIdParamsSchema }),
  adjustmentController.remove
);

export default adjustmentRouter;
