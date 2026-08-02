import type { Response } from 'express';
import { ApiResponse } from '@core/responses/ApiResponse';
import { asyncHandler } from '@shared/utils/asyncHandler';
import { auditService } from '@modules/audit-logs/audit-log.service';
import { AuditLogModel, type IAuditLog } from '@modules/audit-logs/audit-log.model';
import { NotFoundException } from '@core/exceptions';
import type { AuthenticatedRequest } from '@core/interfaces/request.types';
import type { PaginationRequest } from '@core/middlewares/paginate';
import { toPaginationMeta } from '@shared/utils/pagination';
import { escapeRegex } from '@shared/utils/queryBuilder';

export const auditLogController = {
  list: asyncHandler(async (req: PaginationRequest, res: Response) => {
    const query = req.query as Record<string, string | undefined>;
    const filter: Record<string, unknown> = {};

    if (query.action) filter.action = query.action;
    if (query.entity) filter.entity = query.entity;
    if (query.actorId) filter.actorId = query.actorId;
    if (query.actorEmail) filter.actorEmail = query.actorEmail;
    if (query.entityId) filter.entityId = query.entityId;
    if (query.from || query.to) {
      const range: Record<string, Date> = {};
      if (query.from) range.$gte = new Date(query.from);
      if (query.to) range.$lte = new Date(query.to);
      filter.createdAt = range;
    }
    if (query.search) {
      const regex = new RegExp(escapeRegex(query.search), 'i');
      filter.$or = [
        { actorEmail: regex },
        { action: regex },
        { entity: regex },
        { entityId: regex }
      ];
    }

    const page = req.pagination?.page ?? 1;
    const limit = req.pagination?.limit ?? 20;
    const sort = req.pagination?.sort ?? { createdAt: -1 };

    const { items, total } = await auditService.query(filter, {
      skip: (page - 1) * limit,
      limit,
      sort
    });

    res
      .status(200)
      .json(
        ApiResponse.success(
          items,
          'Audit logs fetched successfully',
          200,
          toPaginationMeta(total, page, limit)
        )
      );
  }),

  getById: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const log = await AuditLogModel.findById(req.params.auditLogId).lean();
    if (!log) {
      throw new NotFoundException('Audit log');
    }
    res.status(200).json(ApiResponse.success(log as unknown as IAuditLog, 'Audit log fetched successfully'));
  })
};

export default auditLogController;
