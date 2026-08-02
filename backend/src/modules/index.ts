import { type Router, Router as createRouter } from 'express';
import { authRouter } from '@modules/auth/auth.routes';
import { warehouseRouter } from '@modules/warehouses/warehouse.routes';
import { categoryRouter } from '@modules/categories/category.routes';
import { healthRouter } from '@modules/health/health.routes';
import { userRouter } from '@modules/users/user.routes';
import { brandRouter } from '@modules/brands/brand.routes';
import { customerRouter } from '@modules/customers/customer.routes';
import { supplierRouter } from '@modules/suppliers/supplier.routes';
import { inventoryRouter } from '@modules/inventory/inventory.routes';
import { productRouter } from '@modules/products/product.routes';
import { purchaseOrderRouter } from '@modules/purchase-orders/purchase-order.routes';
import { salesOrderRouter } from '@modules/sales-orders/sales-order.routes';
import { returnRouter } from '@modules/returns/return.routes';
import { reservationRouter } from '@modules/reservations/reservation.routes';
import { damageRouter } from '@modules/damages/damage.routes';
import { transferRouter } from '@modules/transfers/transfer.routes';
import { notificationRouter } from '@modules/notifications/notification.routes';
import { adjustmentRouter } from '@modules/adjustments/adjustment.routes';
import { dashboardRouter } from '@modules/dashboard/dashboard.routes';
import { auditLogRouter } from '@modules/audit-logs/audit-log.routes';
import { barcodeRouter } from '@modules/barcode/barcode.routes';
import { reportRouter } from '@modules/reports/report.routes';
import { analyticsRouter } from '@modules/analytics/analytics.routes';
import { settingRouter } from '@modules/settings/setting.routes';
import { uploadRouter } from '@modules/uploads/upload.routes';

interface ModuleRoute {
  path: string;
  router: Router;
}

const moduleRoutes: ModuleRoute[] = [
  { path: '/health', router: healthRouter },
  { path: '/auth', router: authRouter },
  { path: '/users', router: userRouter },
  { path: '/warehouses', router: warehouseRouter },
  { path: '/brands', router: brandRouter },
  { path: '/categories', router: categoryRouter },
  { path: '/customers', router: customerRouter },
  { path: '/suppliers', router: supplierRouter },
  { path: '/inventory', router: inventoryRouter },
  { path: '/products', router: productRouter },
  { path: '/purchase-orders', router: purchaseOrderRouter },
  { path: '/sales-orders', router: salesOrderRouter },
  { path: '/returns', router: returnRouter },
  { path: '/reservations', router: reservationRouter },
  { path: '/damages', router: damageRouter },
  { path: '/transfers', router: transferRouter },
  { path: '/notifications', router: notificationRouter },
  { path: '/adjustments', router: adjustmentRouter },
  { path: '/dashboard', router: dashboardRouter },
  { path: '/audit-logs', router: auditLogRouter },
  { path: '/barcode', router: barcodeRouter },
  { path: '/reports', router: reportRouter },
  { path: '/analytics', router: analyticsRouter },
  { path: '/settings', router: settingRouter },
  { path: '/uploads', router: uploadRouter }
];

export function registerModuleRoutes(): Router {
  const router = createRouter();

  for (const route of moduleRoutes) {
    router.use(route.path, route.router);
  }

  return router;
}

export const registeredModulePaths = moduleRoutes.map((route) => route.path);
