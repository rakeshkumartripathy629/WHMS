import type { Response } from 'express';
import { ApiResponse } from '@core/responses/ApiResponse';
import { asyncHandler } from '@shared/utils/asyncHandler';
import { stockMovementService } from '@modules/inventory/stock-movement.service';
import { toPaginationMeta } from '@shared/utils/pagination';
import type { PaginationRequest } from '@core/middlewares/paginate';
import type { MovementQuery } from '@modules/inventory/inventory.validation';

export const inventoryMovementController = {
  list: asyncHandler(async (req: PaginationRequest, res: Response) => {
    const query = (req.query as unknown) as MovementQuery;
    const page = req.pagination?.page ?? 1;
    const limit = req.pagination?.limit ?? 20;

    const { items, total } = await stockMovementService.list({
      page,
      limit,
      warehouseId: query.warehouseId,
      productId: query.productId,
      type: query.type,
      from: query.from,
      to: query.to
    });

    res
      .status(200)
      .json(
        ApiResponse.success(
          items,
          'Stock movements fetched successfully',
          200,
          toPaginationMeta(total, page, limit)
        )
      );
  })
};

export default inventoryMovementController;
