import { Router } from 'express';
import { userController } from '@modules/users/user.controller';
import { authenticate } from '@core/middlewares/authenticate';
import { authorize } from '@core/middlewares/authorize';
import { paginate } from '@core/middlewares/paginate';
import { validate } from '@core/middlewares/validate';
import { ROLES } from '@shared/constants/roles';
import {
  createUserSchema,
  updateUserSchema,
  userIdParamsSchema,
  userQuerySchema
} from '@modules/users/user.validation';

export const userRouter = Router();
userRouter.use(authenticate);

userRouter.get('/', paginate, validate({ query: userQuerySchema }), userController.list);
userRouter.post(
  '/',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER),
  validate({ body: createUserSchema }),
  userController.create
);
userRouter.get('/:userId', validate({ params: userIdParamsSchema }), userController.getById);
userRouter.patch(
  '/:userId',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER),
  validate({ params: userIdParamsSchema, body: updateUserSchema }),
  userController.update
);
userRouter.delete(
  '/:userId',
  authorize(ROLES.ADMIN),
  validate({ params: userIdParamsSchema }),
  userController.remove
);

export default userRouter;
