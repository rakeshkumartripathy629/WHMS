import type { Response } from 'express';
import { ApiResponse } from '@core/responses/ApiResponse';
import { asyncHandler } from '@shared/utils/asyncHandler';
import { analyticsService } from '@modules/analytics/analytics.service';
import type { AuthenticatedRequest } from '@core/interfaces/request.types';
import type { AnalyticsQuery } from '@modules/analytics/analytics.validation';

function toQuery(req: AuthenticatedRequest): AnalyticsQuery {
  return req.query as unknown as AnalyticsQuery;
}

export const analyticsController = {
  overview: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = await analyticsService.overview(toQuery(req));
    res.status(200).json(ApiResponse.success(data, 'Analytics overview fetched successfully'));
  }),

  salesTrend: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = await analyticsService.salesTrend(toQuery(req));
    res.status(200).json(ApiResponse.success(data, 'Sales trend fetched successfully'));
  }),

  topProducts: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = await analyticsService.topProducts(toQuery(req));
    res.status(200).json(ApiResponse.success(data, 'Top products fetched successfully'));
  }),

  orderStatus: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = await analyticsService.orderStatusBreakdown(toQuery(req));
    res.status(200).json(ApiResponse.success(data, 'Order status breakdown fetched successfully'));
  }),

  warehousePerformance: asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
    const data = await analyticsService.warehousePerformance();
    res.status(200).json(ApiResponse.success(data, 'Warehouse performance fetched successfully'));
  }),

  inventoryValuation: asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
    const data = await analyticsService.inventoryValuationByWarehouse();
    res.status(200).json(ApiResponse.success(data, 'Inventory valuation fetched successfully'));
  }),

  deadStock: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const days = Number(req.query.days) || 90;
    const warehouseId = (req.query.warehouseId as string | undefined) ?? undefined;
    const data = await analyticsService.deadStock(days, warehouseId);
    res.status(200).json(ApiResponse.success(data, 'Dead stock report fetched successfully'));
  })
};

export default analyticsController;
