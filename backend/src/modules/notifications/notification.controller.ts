import type { Response } from 'express';
import { ApiResponse } from '@core/responses/ApiResponse';
import { asyncHandler } from '@shared/utils/asyncHandler';
import { notificationService } from './notification.service';
import type { AuthenticatedRequest } from '@core/interfaces/request.types';
import { toPaginationMeta } from '@shared/utils/pagination';

export const notificationController = {
  list: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 20);
    const unreadOnly = req.query.unreadOnly === 'true';

    const result = await notificationService.listForUser(req.user!.id, { page, limit, unreadOnly });
    res
      .status(200)
      .json(
        ApiResponse.success(
          result.items,
          'Notifications fetched successfully',
          200,
          toPaginationMeta(result.total, page, limit)
        )
      );
  }),

  markAsRead: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { notificationId } = req.params;
    const success = await notificationService.markAsRead(req.user!.id, notificationId);
    res
      .status(200)
      .json(ApiResponse.success({ success }, 'Notification marked as read successfully'));
  }),

  markAllAsRead: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const count = await notificationService.markAllAsRead(req.user!.id);
    res
      .status(200)
      .json(ApiResponse.success({ count }, 'All notifications marked as read successfully'));
  }),

  delete: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { notificationId } = req.params;
    const success = await notificationService.delete(req.user!.id, notificationId);
    res.status(200).json(ApiResponse.success({ success }, 'Notification deleted successfully'));
  })
};

export default notificationController;
