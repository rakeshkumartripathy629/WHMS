import type { Response } from 'express';
import { ApiResponse } from '@core/responses/ApiResponse';
import { asyncHandler } from '@shared/utils/asyncHandler';
import { returnService } from './return.service';
import type { AuthenticatedRequest } from '@core/interfaces/request.types';
import type { PaginationRequest } from '@core/middlewares/paginate';
import { toPaginationMeta } from '@shared/utils/pagination';

export const returnController = {
  create: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const ret = await returnService.create(req.body, req.user, req);
    res.status(201).json(ApiResponse.success(ret, 'Return request created successfully', 201));
  }),

  list: asyncHandler(async (req: PaginationRequest, res: Response) => {
    const result = await returnService.list(req);
    res
      .status(200)
      .json(
        ApiResponse.success(
          result.items,
          'Returns fetched successfully',
          200,
          toPaginationMeta(result.total, result.page, result.limit)
        )
      );
  }),

  getById: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const ret = await returnService.getById(req.params.returnId);
    res.status(200).json(ApiResponse.success(ret, 'Return fetched successfully'));
  }),

  update: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const ret = await returnService.update(req.params.returnId, req.body, req.user, req);
    res.status(200).json(ApiResponse.success(ret, 'Return updated successfully'));
  }),

  remove: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    await returnService.remove(req.params.returnId, req.user, req);
    res.status(200).json(ApiResponse.success(null, 'Return deleted successfully'));
  })
};
