import { Router } from 'express';
import { returnController } from './return.controller';
import { authenticate } from '@core/middlewares/authenticate';
import { authorize } from '@core/middlewares/authorize';
import { paginate } from '@core/middlewares/paginate';
import { validate } from '@core/middlewares/validate';
import { ROLES } from '@shared/constants/roles';
import {
  createReturnSchema,
  updateReturnSchema,
  returnIdParamsSchema,
  returnQuerySchema
} from './return.validation';

export const returnRouter: Router = Router();

returnRouter.use(authenticate);

returnRouter.get('/', paginate, validate({ query: returnQuerySchema }), returnController.list);

returnRouter.post(
  '/',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER),
  validate({ body: createReturnSchema }),
  returnController.create
);

returnRouter.get(
  '/:returnId',
  validate({ params: returnIdParamsSchema }),
  returnController.getById
);

returnRouter.patch(
  '/:returnId',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER),
  validate({ params: returnIdParamsSchema, body: updateReturnSchema }),
  returnController.update
);

returnRouter.delete(
  '/:returnId',
  authorize(ROLES.ADMIN),
  validate({ params: returnIdParamsSchema }),
  returnController.remove
);

export default returnRouter;
