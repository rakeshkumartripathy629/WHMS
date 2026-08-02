import { Router } from 'express';
import { notificationController } from './notification.controller';
import { authenticate } from '@core/middlewares/authenticate';
import { paginate } from '@core/middlewares/paginate';
import { validate } from '@core/middlewares/validate';
import { notificationIdParamsSchema, notificationQuerySchema } from './notification.validation';

export const notificationRouter: Router = Router();

notificationRouter.use(authenticate);

notificationRouter.get(
  '/',
  paginate,
  validate({ query: notificationQuerySchema }),
  notificationController.list
);
notificationRouter.post('/mark-all-read', notificationController.markAllAsRead);
notificationRouter.patch(
  '/:notificationId/read',
  validate({ params: notificationIdParamsSchema }),
  notificationController.markAsRead
);
notificationRouter.delete(
  '/:notificationId',
  validate({ params: notificationIdParamsSchema }),
  notificationController.delete
);

export default notificationRouter;
