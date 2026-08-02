import type { Response } from 'express';
import { ApiResponse } from '@core/responses/ApiResponse';
import { asyncHandler } from '@shared/utils/asyncHandler';
import { userService } from '@modules/users/user.service';
import type { AuthenticatedRequest } from '@core/interfaces/request.types';
import type { PaginationRequest } from '@core/middlewares/paginate';
import { toPaginationMeta } from '@shared/utils/pagination';

export const userController = {
  create: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const user = await userService.create(req.body, req.user, req);
    res.status(201).json(ApiResponse.success(user, 'User created successfully', 201));
  }),

  list: asyncHandler(async (req: PaginationRequest, res: Response) => {
    const result = await userService.list(req);
    res
      .status(200)
      .json(
        ApiResponse.success(
          result.items,
          'Users fetched successfully',
          200,
          toPaginationMeta(result.total, result.page, result.limit)
        )
      );
  }),

  getById: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const user = await userService.getById(req.params.userId);
    res.status(200).json(ApiResponse.success(user, 'User fetched successfully'));
  }),

  update: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const user = await userService.update(req.params.userId, req.body, req.user, req);
    res.status(200).json(ApiResponse.success(user, 'User updated successfully'));
  }),

  remove: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    await userService.remove(req.params.userId, req.user, req);
    res.status(200).json(ApiResponse.success(null, 'User deleted successfully'));
  })
};
