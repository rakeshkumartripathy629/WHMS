import { Router } from 'express';
import { productController } from '@modules/products/product.controller';
import { authenticate } from '@core/middlewares/authenticate';
import { authorize } from '@core/middlewares/authorize';
import { paginate } from '@core/middlewares/paginate';
import { validate } from '@core/middlewares/validate';
import { ROLES } from '@shared/constants/roles';
import {
  createProductSchema,
  updateProductSchema,
  productIdParamsSchema,
  productQuerySchema
} from '@modules/products/product.validation';

export const productRouter = Router();
productRouter.use(authenticate);

productRouter.get('/', paginate, validate({ query: productQuerySchema }), productController.list);
productRouter.post(
  '/',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER),
  validate({ body: createProductSchema }),
  productController.create
);
productRouter.get(
  '/:productId',
  validate({ params: productIdParamsSchema }),
  productController.getById
);
productRouter.patch(
  '/:productId',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER),
  validate({ params: productIdParamsSchema, body: updateProductSchema }),
  productController.update
);
productRouter.delete(
  '/:productId',
  authorize(ROLES.ADMIN),
  validate({ params: productIdParamsSchema }),
  productController.remove
);

export default productRouter;
