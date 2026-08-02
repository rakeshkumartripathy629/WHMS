import { Router } from 'express';
import { damageController } from './damage.controller';
import { authenticate } from '@core/middlewares/authenticate';
import { authorize } from '@core/middlewares/authorize';
import { paginate } from '@core/middlewares/paginate';
import { validate } from '@core/middlewares/validate';
import { ROLES } from '@shared/constants/roles';
import {
  createDamageSchema,
  updateDamageSchema,
  damageIdParamsSchema,
  damageQuerySchema
} from './damage.validation';

export const damageRouter: Router = Router();

damageRouter.use(authenticate);

damageRouter.get('/', paginate, validate({ query: damageQuerySchema }), damageController.list);

damageRouter.post(
  '/',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER),
  validate({ body: createDamageSchema }),
  damageController.create
);

damageRouter.get(
  '/:damageId',
  validate({ params: damageIdParamsSchema }),
  damageController.getById
);

damageRouter.patch(
  '/:damageId',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER),
  validate({ params: damageIdParamsSchema, body: updateDamageSchema }),
  damageController.update
);

damageRouter.delete(
  '/:damageId',
  authorize(ROLES.ADMIN),
  validate({ params: damageIdParamsSchema }),
  damageController.remove
);

export default damageRouter;
