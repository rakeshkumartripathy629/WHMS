import type { Response } from 'express';
import { ApiResponse } from '@core/responses/ApiResponse';
import { asyncHandler } from '@shared/utils/asyncHandler';
import { damageService } from './damage.service';
import type { AuthenticatedRequest } from '@core/interfaces/request.types';
import type { PaginationRequest } from '@core/middlewares/paginate';
import { toPaginationMeta } from '@shared/utils/pagination';

export const damageController = {
  create: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const damage = await damageService.create(req.body, req.user, req);
    res.status(201).json(ApiResponse.success(damage, 'Damage report created successfully', 201));
  }),

  list: asyncHandler(async (req: PaginationRequest, res: Response) => {
    const result = await damageService.list(req);
    res
      .status(200)
      .json(
        ApiResponse.success(
          result.items,
          'Damage reports fetched successfully',
          200,
          toPaginationMeta(result.total, result.page, result.limit)
        )
      );
  }),

  getById: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const damage = await damageService.getById(req.params.damageId);
    res.status(200).json(ApiResponse.success(damage, 'Damage report fetched successfully'));
  }),

  update: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const damage = await damageService.update(req.params.damageId, req.body, req.user, req);
    res.status(200).json(ApiResponse.success(damage, 'Damage report updated successfully'));
  }),

  remove: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    await damageService.remove(req.params.damageId, req.user, req);
    res.status(200).json(ApiResponse.success(null, 'Damage report deleted successfully'));
  })
};

export default damageController;
