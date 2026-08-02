import type { Response } from 'express';
import { ApiResponse } from '@core/responses/ApiResponse';
import { asyncHandler } from '@shared/utils/asyncHandler';
import { inventoryValuationService } from '@modules/inventory/inventory-valuation.service';
import { ValuationMethod } from '@shared/enums';
import type { AuthenticatedRequest } from '@core/interfaces/request.types';
import type { ValuationQuery } from '@modules/inventory/inventory.validation';

export const inventoryValuationController = {
  getValuation: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const query = (req.query as unknown) as ValuationQuery;
    const method = (query.method ?? ValuationMethod.AVERAGE) as ValuationMethod;
    const result = await inventoryValuationService.valuate(method, {
      productId: query.productId,
      warehouseId: query.warehouseId
    });
    res.status(200).json(ApiResponse.success(result, 'Inventory valuation computed successfully'));
  })
};

export default inventoryValuationController;
