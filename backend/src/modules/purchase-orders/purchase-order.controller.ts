import type { Response } from 'express';
import { ApiResponse } from '@core/responses/ApiResponse';
import { asyncHandler } from '@shared/utils/asyncHandler';
import { purchaseOrderService } from '@modules/purchase-orders/purchase-order.service';
import type { AuthenticatedRequest } from '@core/interfaces/request.types';
import type { PaginationRequest } from '@core/middlewares/paginate';
import { toPaginationMeta } from '@shared/utils/pagination';

export const purchaseOrderController = {
  create: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const purchaseOrder = await purchaseOrderService.create(req.body, req.user, req);
    res.status(201).json(ApiResponse.success(purchaseOrder, 'Purchase order created successfully', 201));
  }),

  list: asyncHandler(async (req: PaginationRequest, res: Response) => {
    const result = await purchaseOrderService.list(req);
    res.status(200).json(
      ApiResponse.success(result.items, 'Purchase orders fetched successfully', 200, toPaginationMeta(result.total, result.page, result.limit))
    );
  }),

  getById: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const purchaseOrder = await purchaseOrderService.getById(req.params.purchaseOrderId);
    res.status(200).json(ApiResponse.success(purchaseOrder, 'Purchase order fetched successfully'));
  }),

  update: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const purchaseOrder = await purchaseOrderService.update(req.params.purchaseOrderId, req.body, req.user, req);
    res.status(200).json(ApiResponse.success(purchaseOrder, 'Purchase order updated successfully'));
  }),

  remove: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    await purchaseOrderService.remove(req.params.purchaseOrderId, req.user, req);
    res.status(200).json(ApiResponse.success(null, 'Purchase order deleted successfully'));
  })
};
