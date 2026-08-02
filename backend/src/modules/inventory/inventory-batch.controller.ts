import type { Response } from 'express';
import { ApiResponse } from '@core/responses/ApiResponse';
import { asyncHandler } from '@shared/utils/asyncHandler';
import { inventoryBatchService } from '@modules/inventory/inventory-batch.service';
import { toPaginationMeta } from '@shared/utils/pagination';
import type { AuthenticatedRequest } from '@core/interfaces/request.types';
import type { BatchQuery } from '@modules/inventory/inventory.validation';

export const inventoryBatchController = {
  list: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const query = (req.query as unknown) as BatchQuery;
    const result = await inventoryBatchService.list(query);
    res.status(200).json(
      ApiResponse.success(
        result.items,
        'Batches fetched successfully',
        200,
        toPaginationMeta(result.total, 1, Math.max(1, result.total))
      )
    );
  })
};

export default inventoryBatchController;
