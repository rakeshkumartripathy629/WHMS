import { Router } from 'express';
import { supplierController } from '@modules/suppliers/supplier.controller';
import { authenticate } from '@core/middlewares/authenticate';
import { authorize } from '@core/middlewares/authorize';
import { paginate } from '@core/middlewares/paginate';
import { validate } from '@core/middlewares/validate';
import { ROLES } from '@shared/constants/roles';
import {
  createSupplierSchema,
  updateSupplierSchema,
  supplierIdParamsSchema,
  supplierQuerySchema
} from '@modules/suppliers/supplier.validation';

export const supplierRouter = Router();
supplierRouter.use(authenticate);

supplierRouter.get(
  '/',
  paginate,
  validate({ query: supplierQuerySchema }),
  supplierController.list
);
supplierRouter.post(
  '/',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER),
  validate({ body: createSupplierSchema }),
  supplierController.create
);
supplierRouter.get(
  '/:supplierId',
  validate({ params: supplierIdParamsSchema }),
  supplierController.getById
);
supplierRouter.patch(
  '/:supplierId',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER),
  validate({ params: supplierIdParamsSchema, body: updateSupplierSchema }),
  supplierController.update
);
supplierRouter.delete(
  '/:supplierId',
  authorize(ROLES.ADMIN),
  validate({ params: supplierIdParamsSchema }),
  supplierController.remove
);

export default supplierRouter;
