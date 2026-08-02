import { Router } from 'express';
import { brandController } from '@modules/brands/brand.controller';
import { authenticate } from '@core/middlewares/authenticate';
import { authorize } from '@core/middlewares/authorize';
import { paginate } from '@core/middlewares/paginate';
import { validate } from '@core/middlewares/validate';
import { ROLES } from '@shared/constants/roles';
import {
  brandIdParamsSchema,
  brandQuerySchema,
  createBrandSchema,
  updateBrandSchema
} from '@modules/brands/brand.validation';

export const brandRouter = Router();
brandRouter.use(authenticate);

brandRouter.get('/', paginate, validate({ query: brandQuerySchema }), brandController.list);
brandRouter.post(
  '/',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER),
  validate({ body: createBrandSchema }),
  brandController.create
);
brandRouter.get('/:brandId', validate({ params: brandIdParamsSchema }), brandController.getById);
brandRouter.patch(
  '/:brandId',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER),
  validate({ params: brandIdParamsSchema, body: updateBrandSchema }),
  brandController.update
);
brandRouter.delete(
  '/:brandId',
  authorize(ROLES.ADMIN),
  validate({ params: brandIdParamsSchema }),
  brandController.remove
);

export default brandRouter;
