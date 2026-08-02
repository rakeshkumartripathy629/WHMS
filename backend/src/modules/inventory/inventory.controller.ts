import type { Response } from 'express';
import { ApiResponse } from '@core/responses/ApiResponse';
import { asyncHandler } from '@shared/utils/asyncHandler';
import { inventoryService } from '@modules/inventory/inventory.service';
import type { AuthenticatedRequest } from '@core/interfaces/request.types';
import type { PaginationRequest } from '@core/middlewares/paginate';
import { toPaginationMeta } from '@shared/utils/pagination';

export const inventoryController = {
  create: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const inventory = await inventoryService.create(req.body, req.user, req);
    res.status(201).json(ApiResponse.success(inventory, 'Inventory created successfully', 201));
  }),

  list: asyncHandler(async (req: PaginationRequest, res: Response) => {
    const result = await inventoryService.list(req);
    res.status(200).json(
      ApiResponse.success(result.items, 'Inventory fetched successfully', 200, toPaginationMeta(result.total, result.page, result.limit))
    );
  }),

  getById: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const inventory = await inventoryService.getById(req.params.inventoryId);
    res.status(200).json(ApiResponse.success(inventory, 'Inventory fetched successfully'));
  }),

  update: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const inventory = await inventoryService.update(req.params.inventoryId, req.body, req.user, req);
    res.status(200).json(ApiResponse.success(inventory, 'Inventory updated successfully'));
  }),

  remove: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    await inventoryService.remove(req.params.inventoryId, req.user, req);
    res.status(200).json(ApiResponse.success(null, 'Inventory deleted successfully'));
  })
};
