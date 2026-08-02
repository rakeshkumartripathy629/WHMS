import { Router } from 'express';
import { dashboardController } from './dashboard.controller';
import { authenticate } from '@core/middlewares/authenticate';
import { authorize } from '@core/middlewares/authorize';
import { ROLES } from '@shared/constants/roles';

export const dashboardRouter: Router = Router();
dashboardRouter.use(authenticate);

dashboardRouter.get(
  '/overview',
  authorize(ROLES.ADMIN, ROLES.WAREHOUSE_MANAGER, ROLES.INVENTORY_MANAGER, ROLES.AUDITOR),
  dashboardController.overview
);

export default dashboardRouter;
