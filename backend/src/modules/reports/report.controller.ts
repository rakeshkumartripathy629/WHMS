import type { Response } from 'express';
import { asyncHandler } from '@shared/utils/asyncHandler';
import { reportService, renderReport } from '@modules/reports/report.service';
import { auditService } from '@modules/audit-logs/audit-log.service';
import { AuditAction, EntityName } from '@shared/enums';
import type { AuthenticatedRequest } from '@core/interfaces/request.types';
import type {
  InventoryReportQuery,
  MovementReportQuery,
  PurchaseReportQuery,
  SalesReportQuery
} from '@modules/reports/report.validation';

async function respond(
  req: AuthenticatedRequest,
  res: Response,
  result: Awaited<ReturnType<typeof reportService.inventory>>,
  filename: string
): Promise<void> {
  const { buffer, contentType, extension } = await renderReport(req, result);

  if (result.meta.format === 'json') {
    res.status(200).setHeader('Content-Type', 'application/json').send(buffer);
    return;
  }

  void auditService.log({
    user: req.user,
    action: AuditAction.EXPORT,
    entity: EntityName.INVENTORY,
    metadata: { report: result.meta.title, format: result.meta.format },
    req
  });

  res
    .status(200)
    .setHeader('Content-Type', contentType)
    .setHeader('Content-Disposition', `attachment; filename="${filename}${extension}"`)
    .send(buffer);
}

export const reportController = {
  inventory: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const result = await reportService.inventory(req.query as unknown as InventoryReportQuery);
    await respond(req, res, result, 'inventory-valuation-report');
  }),

  sales: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const result = await reportService.sales(req.query as unknown as SalesReportQuery);
    await respond(req, res, result, 'sales-report');
  }),

  purchases: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const result = await reportService.purchases(req.query as unknown as PurchaseReportQuery);
    await respond(req, res, result, 'purchase-report');
  }),

  movements: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const result = await reportService.movements(req.query as unknown as MovementReportQuery);
    await respond(req, res, result, 'stock-movement-report');
  }),

  lowStock: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const result = await reportService.lowStock();
    await respond(req, res, result, 'low-stock-report');
  }),

  warehouses: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const result = await reportService.warehouseSummary();
    await respond(req, res, result, 'warehouse-performance-report');
  })
};

export default reportController;
