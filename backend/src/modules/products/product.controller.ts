import type { Response } from 'express';
import { ApiResponse } from '@core/responses/ApiResponse';
import { asyncHandler } from '@shared/utils/asyncHandler';
import { productService } from '@modules/products/product.service';
import type { AuthenticatedRequest } from '@core/interfaces/request.types';
import type { PaginationRequest } from '@core/middlewares/paginate';
import { toPaginationMeta } from '@shared/utils/pagination';

export const productController = {
  create: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const product = await productService.create(req.body, req.user, req);
    res.status(201).json(ApiResponse.success(product, 'Product created successfully', 201));
  }),

  list: asyncHandler(async (req: PaginationRequest, res: Response) => {
    const result = await productService.list(req);
    res
      .status(200)
      .json(
        ApiResponse.success(
          result.items,
          'Products fetched successfully',
          200,
          toPaginationMeta(result.total, result.page, result.limit)
        )
      );
  }),

  getById: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const product = await productService.getById(req.params.productId);
    res.status(200).json(ApiResponse.success(product, 'Product fetched successfully'));
  }),

  update: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const product = await productService.update(req.params.productId, req.body, req.user, req);
    res.status(200).json(ApiResponse.success(product, 'Product updated successfully'));
  }),

  remove: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    await productService.remove(req.params.productId, req.user, req);
    res.status(200).json(ApiResponse.success(null, 'Product deleted successfully'));
  })
};
