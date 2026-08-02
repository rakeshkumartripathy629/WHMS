import type { Response } from 'express';
import { ApiResponse } from '@core/responses/ApiResponse';
import type { AuthenticatedRequest } from '@core/interfaces/request.types';
import { asyncHandler } from '@shared/utils/asyncHandler';
import { dashboardService } from './dashboard.service';

export const dashboardController = {
  overview: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = await dashboardService.getOverview(req.user?.warehouseId ?? null);
    res.status(200).json(ApiResponse.success(data, 'Dashboard overview fetched successfully'));
  })
};

export default dashboardController;
