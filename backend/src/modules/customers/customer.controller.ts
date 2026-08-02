import type { Response } from 'express';
import { ApiResponse } from '@core/responses/ApiResponse';
import { asyncHandler } from '@shared/utils/asyncHandler';
import { customerService } from '@modules/customers/customer.service';
import type { AuthenticatedRequest } from '@core/interfaces/request.types';
import type { PaginationRequest } from '@core/middlewares/paginate';
import { toPaginationMeta } from '@shared/utils/pagination';

export const customerController = {
  create: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const customer = await customerService.create(req.body, req.user, req);
    res.status(201).json(ApiResponse.success(customer, 'Customer created successfully', 201));
  }),

  list: asyncHandler(async (req: PaginationRequest, res: Response) => {
    const result = await customerService.list(req);
    res
      .status(200)
      .json(
        ApiResponse.success(
          result.items,
          'Customers fetched successfully',
          200,
          toPaginationMeta(result.total, result.page, result.limit)
        )
      );
  }),

  getById: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const customer = await customerService.getById(req.params.customerId);
    res.status(200).json(ApiResponse.success(customer, 'Customer fetched successfully'));
  }),

  update: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const customer = await customerService.update(req.params.customerId, req.body, req.user, req);
    res.status(200).json(ApiResponse.success(customer, 'Customer updated successfully'));
  }),

  remove: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    await customerService.remove(req.params.customerId, req.user, req);
    res.status(200).json(ApiResponse.success(null, 'Customer deleted successfully'));
  })
};
