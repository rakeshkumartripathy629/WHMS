import type { Response } from 'express';
import { ApiResponse } from '@core/responses/ApiResponse';
import type { AuthenticatedRequest } from '@core/interfaces/request.types';
import { asyncHandler } from '@shared/utils/asyncHandler';
import { warehouseService } from '@modules/warehouses/warehouse.service';
import type { PaginationRequest } from '@core/middlewares/paginate';
import type {
  CreateWarehouseInput,
  UpdateWarehouseInput,
  WarehouseIdParams
} from '@modules/warehouses/warehouse.validation';

export const warehouseController = {
  create: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const warehouse = await warehouseService.create(
      req.body as CreateWarehouseInput,
      req.user,
      req
    );
    res.status(201).json(ApiResponse.success(warehouse, 'Warehouse created successfully', 201));
  }),

  list: asyncHandler(async (req: PaginationRequest, res: Response) => {
    const result = await warehouseService.list(req);
    res
      .status(200)
      .json(
        ApiResponse.success(
          result.items,
          'Warehouses fetched successfully',
          200,
          {
            page: result.page,
            limit: result.limit,
            total: result.total,
            totalPages: result.totalPages,
            hasNextPage: result.hasNextPage,
            hasPreviousPage: result.hasPreviousPage
          }
        )
      );
  }),

  getById: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { warehouseId } = req.params as WarehouseIdParams;
    const warehouse = await warehouseService.getById(warehouseId);
    res.status(200).json(ApiResponse.success(warehouse, 'Warehouse fetched successfully'));
  }),

  update: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { warehouseId } = req.params as WarehouseIdParams;
    const warehouse = await warehouseService.update(
      warehouseId,
      req.body as UpdateWarehouseInput,
      req.user,
      req
    );
    res.status(200).json(ApiResponse.success(warehouse, 'Warehouse updated successfully'));
  }),

  remove: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { warehouseId } = req.params as WarehouseIdParams;
    await warehouseService.remove(warehouseId, req.user, req);
    res.status(200).json(ApiResponse.success(null, 'Warehouse deleted successfully'));
  }),

  setDefault: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { warehouseId } = req.params as WarehouseIdParams;
    const warehouse = await warehouseService.setDefault(warehouseId, req.user, req);
    res.status(200).json(ApiResponse.success(warehouse, 'Warehouse set as default successfully'));
  })
};

export default warehouseController;
