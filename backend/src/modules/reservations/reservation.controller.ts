import type { Response } from 'express';
import { ApiResponse } from '@core/responses/ApiResponse';
import { asyncHandler } from '@shared/utils/asyncHandler';
import { reservationService } from './reservation.service';
import type { AuthenticatedRequest } from '@core/interfaces/request.types';
import type { PaginationRequest } from '@core/middlewares/paginate';
import { toPaginationMeta } from '@shared/utils/pagination';

export const reservationController = {
  create: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const reservation = await reservationService.create(req.body, req.user, req);
    res.status(201).json(ApiResponse.success(reservation, 'Reservation created successfully', 201));
  }),

  list: asyncHandler(async (req: PaginationRequest, res: Response) => {
    const result = await reservationService.list(req);
    res
      .status(200)
      .json(
        ApiResponse.success(
          result.items,
          'Reservations fetched successfully',
          200,
          toPaginationMeta(result.total, result.page, result.limit)
        )
      );
  }),

  getById: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const reservation = await reservationService.getById(req.params.reservationId);
    res.status(200).json(ApiResponse.success(reservation, 'Reservation fetched successfully'));
  }),

  update: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const reservation = await reservationService.update(
      req.params.reservationId,
      req.body,
      req.user,
      req
    );
    res.status(200).json(ApiResponse.success(reservation, 'Reservation updated successfully'));
  }),

  remove: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    await reservationService.remove(req.params.reservationId, req.user, req);
    res.status(200).json(ApiResponse.success(null, 'Reservation deleted successfully'));
  }),

  release: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const reservation = await reservationService.release(
      req.params.reservationId,
      req.user,
      req
    );
    res.status(200).json(ApiResponse.success(reservation, 'Reservation released successfully'));
  }),

  expireOverdue: asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
    const count = await reservationService.expireOverdue();
    res.status(200).json(
      ApiResponse.success({ expired: count }, `${count} overdue reservation(s) expired`)
    );
  })
};
