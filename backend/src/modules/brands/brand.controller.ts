import type { Response } from 'express';
import { ApiResponse } from '@core/responses/ApiResponse';
import { asyncHandler } from '@shared/utils/asyncHandler';
import { brandService } from '@modules/brands/brand.service';
import type { AuthenticatedRequest } from '@core/interfaces/request.types';
import type { PaginationRequest } from '@core/middlewares/paginate';
import { toPaginationMeta } from '@shared/utils/pagination';

export const brandController = {
  create: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const brand = await brandService.create(req.body, req.user, req);
    res.status(201).json(ApiResponse.success(brand, 'Brand created successfully', 201));
  }),

  list: asyncHandler(async (req: PaginationRequest, res: Response) => {
    const result = await brandService.list(req);
    res
      .status(200)
      .json(
        ApiResponse.success(
          result.items,
          'Brands fetched successfully',
          200,
          toPaginationMeta(result.total, result.page, result.limit)
        )
      );
  }),

  getById: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const brand = await brandService.getById(req.params.brandId);
    res.status(200).json(ApiResponse.success(brand, 'Brand fetched successfully'));
  }),

  update: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const brand = await brandService.update(req.params.brandId, req.body, req.user, req);
    res.status(200).json(ApiResponse.success(brand, 'Brand updated successfully'));
  }),

  remove: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    await brandService.remove(req.params.brandId, req.user, req);
    res.status(200).json(ApiResponse.success(null, 'Brand deleted successfully'));
  })
};
