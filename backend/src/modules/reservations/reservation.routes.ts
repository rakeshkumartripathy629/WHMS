import { Router } from 'express';
import { reservationController } from './reservation.controller';
import { authenticate } from '@core/middlewares/authenticate';
import { authorize } from '@core/middlewares/authorize';
import { paginate } from '@core/middlewares/paginate';
import { validate } from '@core/middlewares/validate';
import { ROLES } from '@shared/constants/roles';
import {
  createReservationSchema,
  updateReservationSchema,
  reservationIdParamsSchema,
  reservationQuerySchema
} from './reservation.validation';

export const reservationRouter: Router = Router();

reservationRouter.use(authenticate);

reservationRouter.get(
  '/',
  paginate,
  validate({ query: reservationQuerySchema }),
  reservationController.list
);

reservationRouter.post(
  '/',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER),
  validate({ body: createReservationSchema }),
  reservationController.create
);

reservationRouter.post(
  '/expire-overdue',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER),
  reservationController.expireOverdue
);

reservationRouter.post(
  '/:reservationId/release',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER),
  validate({ params: reservationIdParamsSchema }),
  reservationController.release
);

reservationRouter.get(
  '/:reservationId',
  validate({ params: reservationIdParamsSchema }),
  reservationController.getById
);

reservationRouter.patch(
  '/:reservationId',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER),
  validate({ params: reservationIdParamsSchema, body: updateReservationSchema }),
  reservationController.update
);

reservationRouter.delete(
  '/:reservationId',
  authorize(ROLES.ADMIN),
  validate({ params: reservationIdParamsSchema }),
  reservationController.remove
);

export default reservationRouter;
