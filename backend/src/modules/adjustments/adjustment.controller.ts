import type { Response } from 'express';
import { ApiResponse } from '@core/responses/ApiResponse';
import { asyncHandler } from '@shared/utils/asyncHandler';
import { adjustmentService } from './adjustment.service';
import type { AuthenticatedRequest } from '@core/interfaces/request.types';
import { toPaginationMeta } from '@shared/utils/pagination';

export const adjustmentController = {
  create: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const adjustment = await adjustmentService.create(req.body, req.user, req);
    res.status(201).json(ApiResponse.success(adjustment, 'Adjustment created successfully', 201));
  }),

  list: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const result = await adjustmentService.list(req);
    res
      .status(200)
      .json(
        ApiResponse.success(
          result.items,
          'Adjustments fetched successfully',
          200,
          toPaginationMeta(result.total, result.page, result.limit)
        )
      );
  }),

  getById: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const adjustment = await adjustmentService.getById(req.params.adjustmentId);
    res.status(200).json(ApiResponse.success(adjustment, 'Adjustment fetched successfully'));
  }),

  update: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const adjustment = await adjustmentService.update(
      req.params.adjustmentId,
      req.body,
      req.user,
      req
    );
    res.status(200).json(ApiResponse.success(adjustment, 'Adjustment updated successfully'));
  }),

  remove: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    await adjustmentService.remove(req.params.adjustmentId, req.user, req);
    res.status(200).json(ApiResponse.success(null, 'Adjustment deleted successfully'));
  })
};

export default adjustmentController;
