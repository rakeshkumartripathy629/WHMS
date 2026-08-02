import { Router } from 'express';
import { customerController } from '@modules/customers/customer.controller';
import { authenticate } from '@core/middlewares/authenticate';
import { authorize } from '@core/middlewares/authorize';
import { paginate } from '@core/middlewares/paginate';
import { validate } from '@core/middlewares/validate';
import { ROLES } from '@shared/constants/roles';
import {
  createCustomerSchema,
  updateCustomerSchema,
  customerIdParamsSchema,
  customerQuerySchema
} from '@modules/customers/customer.validation';

export const customerRouter = Router();
customerRouter.use(authenticate);

customerRouter.get(
  '/',
  paginate,
  validate({ query: customerQuerySchema }),
  customerController.list
);
customerRouter.post(
  '/',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER),
  validate({ body: createCustomerSchema }),
  customerController.create
);
customerRouter.get(
  '/:customerId',
  validate({ params: customerIdParamsSchema }),
  customerController.getById
);
customerRouter.patch(
  '/:customerId',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER),
  validate({ params: customerIdParamsSchema, body: updateCustomerSchema }),
  customerController.update
);
customerRouter.delete(
  '/:customerId',
  authorize(ROLES.ADMIN),
  validate({ params: customerIdParamsSchema }),
  customerController.remove
);

export default customerRouter;
