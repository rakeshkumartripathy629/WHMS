import type { Response } from 'express';
import { ApiResponse } from '@core/responses/ApiResponse';
import { asyncHandler } from '@shared/utils/asyncHandler';
import { transferService } from './transfer.service';
import type { AuthenticatedRequest } from '@core/interfaces/request.types';
import type { PaginationRequest } from '@core/middlewares/paginate';
import { toPaginationMeta } from '@shared/utils/pagination';

export const transferController = {
  create: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const transfer = await transferService.create(req.body, req.user, req);
    res.status(201).json(ApiResponse.success(transfer, 'Transfer created successfully', 201));
  }),

  list: asyncHandler(async (req: PaginationRequest, res: Response) => {
    const result = await transferService.list(req);
    res
      .status(200)
      .json(
        ApiResponse.success(
          result.items,
          'Transfers fetched successfully',
          200,
          toPaginationMeta(result.total, result.page, result.limit)
        )
      );
  }),

  getById: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const transfer = await transferService.getById(req.params.transferId);
    res.status(200).json(ApiResponse.success(transfer, 'Transfer fetched successfully'));
  }),

  update: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const transfer = await transferService.update(req.params.transferId, req.body, req.user, req);
    res.status(200).json(ApiResponse.success(transfer, 'Transfer updated successfully'));
  }),

  remove: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    await transferService.remove(req.params.transferId, req.user, req);
    res.status(200).json(ApiResponse.success(null, 'Transfer deleted successfully'));
  })
};

export default transferController;
