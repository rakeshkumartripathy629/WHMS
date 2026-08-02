import type { Response } from 'express';
import { ApiResponse } from '@core/responses/ApiResponse';
import { asyncHandler } from '@shared/utils/asyncHandler';
import { salesOrderService } from './sales-order.service';
import type { AuthenticatedRequest } from '@core/interfaces/request.types';
import type { PaginationRequest } from '@core/middlewares/paginate';
import { toPaginationMeta } from '@shared/utils/pagination';
import type { SalesOrderQuery } from './sales-order.repository';

export const salesOrderController = {
  create: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const salesOrder = await salesOrderService.create(req.body, req.user, req);
    res.status(201).json(ApiResponse.success(salesOrder, 'Sales order created successfully', 201));
  }),

  list: asyncHandler(async (req: PaginationRequest, res: Response) => {
    const query = req.query as unknown as SalesOrderQuery;
    const result = await salesOrderService.list(
      query,
      req.pagination?.page ?? 1,
      req.pagination?.limit ?? 20
    );
    res
      .status(200)
      .json(
        ApiResponse.success(
          result.items,
          'Sales orders fetched successfully',
          200,
          toPaginationMeta(result.total, result.page, result.limit)
        )
      );
  }),

  getById: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const salesOrder = await salesOrderService.findById(req.params.salesOrderId);
    res.status(200).json(ApiResponse.success(salesOrder, 'Sales order fetched successfully'));
  }),

  update: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const salesOrder = await salesOrderService.update(
      req.params.salesOrderId,
      req.body,
      req.user,
      req
    );
    res.status(200).json(ApiResponse.success(salesOrder, 'Sales order updated successfully'));
  }),

  remove: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    await salesOrderService.remove(req.params.salesOrderId, req.user, req);
    res.status(200).json(ApiResponse.success(null, 'Sales order deleted successfully'));
  })
};
