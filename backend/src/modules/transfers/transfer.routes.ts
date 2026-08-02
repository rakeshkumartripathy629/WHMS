import { Router } from 'express';
import { transferController } from './transfer.controller';
import { authenticate } from '@core/middlewares/authenticate';
import { authorize } from '@core/middlewares/authorize';
import { paginate } from '@core/middlewares/paginate';
import { validate } from '@core/middlewares/validate';
import { ROLES } from '@shared/constants/roles';
import {
  createTransferSchema,
  updateTransferSchema,
  transferIdParamsSchema,
  transferQuerySchema
} from './transfer.validation';

export const transferRouter: Router = Router();

transferRouter.use(authenticate);

transferRouter.get(
  '/',
  paginate,
  validate({ query: transferQuerySchema }),
  transferController.list
);

transferRouter.post(
  '/',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER),
  validate({ body: createTransferSchema }),
  transferController.create
);

transferRouter.get(
  '/:transferId',
  validate({ params: transferIdParamsSchema }),
  transferController.getById
);

transferRouter.patch(
  '/:transferId',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER),
  validate({ params: transferIdParamsSchema, body: updateTransferSchema }),
  transferController.update
);

transferRouter.delete(
  '/:transferId',
  authorize(ROLES.ADMIN),
  validate({ params: transferIdParamsSchema }),
  transferController.remove
);

export default transferRouter;
