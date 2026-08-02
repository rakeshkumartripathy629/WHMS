import type { Request } from 'express';
import { Types } from 'mongoose';
import { adjustmentRepository } from './adjustment.repository';
import type { IAdjustment } from './adjustment.model';
import type { CreateAdjustmentInput, UpdateAdjustmentInput } from './adjustment.validation';
import { buildQueryOptions } from '@shared/utils/queryBuilder';
import { paginateResult } from '@shared/utils/pagination';
import { ConflictException, NotFoundException } from '@core/exceptions';
import { EventBus, DomainEvents } from '@core/events/eventBus';
import { auditService } from '@modules/audit-logs/audit-log.service';
import { AdjustmentStatus, AuditAction, EntityName } from '@shared/enums';
import type { AuthUser } from '@core/interfaces/request.types';
import type { PaginationRequest } from '@core/middlewares/paginate';

export const adjustmentService = {
  async create(
    input: CreateAdjustmentInput,
    actor?: AuthUser,
    req?: Request
  ): Promise<IAdjustment> {
    const payload = {
      adjustmentNumber: input.adjustmentNumber.trim().toUpperCase(),
      warehouseId: new Types.ObjectId(input.warehouseId),
      productId: new Types.ObjectId(input.productId),
      quantity: input.quantity,
      type: input.type,
      status: input.status ?? AdjustmentStatus.PENDING,
      reason: input.reason === '' ? null : input.reason,
      notes: input.notes === '' ? null : input.notes,
      adjustedAt: new Date(),
      approvedAt: input.approvedAt ?? null,
      isActive: true
    };

    if (await adjustmentRepository.findByAdjustmentNumber(payload.adjustmentNumber)) {
      throw new ConflictException('An adjustment with this number already exists');
    }

    const created = await adjustmentRepository.create(payload as Partial<IAdjustment>);

    EventBus.emit(DomainEvents.STOCK_ADJUSTED, { adjustmentId: created._id.toString() });

    void auditService.log({
      user: actor,
      action: AuditAction.CREATE,
      entity: EntityName.ADJUSTMENT,
      entityId: created._id.toString(),
      after: { adjustmentNumber: created.adjustmentNumber, status: created.status },
      req
    });

    return created;
  },

  async list(req: PaginationRequest) {
    const { filter, sort, skip, limit, page } = buildQueryOptions(req, {
      searchFields: ['adjustmentNumber'],
      filterFields: { warehouseId: 'id', productId: 'id', status: 'string', type: 'string' }
    });

    filter.deletedAt = null;

    const [items, total] = await Promise.all([
      adjustmentRepository.find(filter, { sort, limit, skip }) as Promise<IAdjustment[]>,
      adjustmentRepository.countByFilter(filter)
    ]);

    return paginateResult({ items, total, page, limit });
  },

  async getById(id: string): Promise<IAdjustment> {
    const adjustment = await adjustmentRepository.findByIdActive(id);
    if (!adjustment) {
      throw new NotFoundException('Adjustment');
    }
    return adjustment;
  },

  async update(
    id: string,
    input: UpdateAdjustmentInput,
    actor?: AuthUser,
    req?: Request
  ): Promise<IAdjustment> {
    const existing = await adjustmentRepository.findByIdActive(id);
    if (!existing) {
      throw new NotFoundException('Adjustment');
    }

    if (
      input.adjustmentNumber &&
      input.adjustmentNumber.toUpperCase() !== existing.adjustmentNumber
    ) {
      if (await adjustmentRepository.findByAdjustmentNumber(input.adjustmentNumber)) {
        throw new ConflictException('An adjustment with this number already exists');
      }
    }

    const updated = await adjustmentRepository.updateById(id, {
      adjustmentNumber: input.adjustmentNumber?.trim().toUpperCase() ?? existing.adjustmentNumber,
      warehouseId: input.warehouseId ? new Types.ObjectId(input.warehouseId) : existing.warehouseId,
      productId: input.productId ? new Types.ObjectId(input.productId) : existing.productId,
      quantity: input.quantity ?? existing.quantity,
      type: input.type ?? existing.type,
      status: input.status ?? existing.status,
      reason: input.reason === '' ? null : (input.reason ?? existing.reason),
      notes: input.notes === '' ? null : (input.notes ?? existing.notes),
      approvedAt: input.approvedAt === undefined ? existing.approvedAt : input.approvedAt
    });

    if (!updated) {
      throw new NotFoundException('Adjustment');
    }

    void auditService.log({
      user: actor,
      action: AuditAction.UPDATE,
      entity: EntityName.ADJUSTMENT,
      entityId: id,
      before: { adjustmentNumber: existing.adjustmentNumber, status: existing.status },
      after: { adjustmentNumber: updated.adjustmentNumber, status: updated.status },
      req
    });

    return updated;
  },

  async remove(id: string, actor?: AuthUser, req?: Request): Promise<void> {
    const existing = await adjustmentRepository.findByIdActive(id);
    if (!existing) {
      throw new NotFoundException('Adjustment');
    }

    await adjustmentRepository.softDelete(id);

    void auditService.log({
      user: actor,
      action: AuditAction.DELETE,
      entity: EntityName.ADJUSTMENT,
      entityId: id,
      before: { adjustmentNumber: existing.adjustmentNumber, status: existing.status },
      req
    });
  }
};
