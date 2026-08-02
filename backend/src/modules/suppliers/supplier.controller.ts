import type { Response } from 'express';
import { ApiResponse } from '@core/responses/ApiResponse';
import { asyncHandler } from '@shared/utils/asyncHandler';
import { supplierService } from '@modules/suppliers/supplier.service';
import type { AuthenticatedRequest } from '@core/interfaces/request.types';
import type { PaginationRequest } from '@core/middlewares/paginate';
import { toPaginationMeta } from '@shared/utils/pagination';

export const supplierController = {
  create: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const supplier = await supplierService.create(req.body, req.user, req);
    res.status(201).json(ApiResponse.success(supplier, 'Supplier created successfully', 201));
  }),

  list: asyncHandler(async (req: PaginationRequest, res: Response) => {
    const result = await supplierService.list(req);
    res
      .status(200)
      .json(
        ApiResponse.success(
          result.items,
          'Suppliers fetched successfully',
          200,
          toPaginationMeta(result.total, result.page, result.limit)
        )
      );
  }),

  getById: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const supplier = await supplierService.getById(req.params.supplierId);
    res.status(200).json(ApiResponse.success(supplier, 'Supplier fetched successfully'));
  }),

  update: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const supplier = await supplierService.update(req.params.supplierId, req.body, req.user, req);
    res.status(200).json(ApiResponse.success(supplier, 'Supplier updated successfully'));
  }),

  remove: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    await supplierService.remove(req.params.supplierId, req.user, req);
    res.status(200).json(ApiResponse.success(null, 'Supplier deleted successfully'));
  })
};
