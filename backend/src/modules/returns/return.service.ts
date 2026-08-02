import type { Request } from 'express';
import { Types } from 'mongoose';
import { returnRepository } from './return.repository';
import { type IReturn, type IReturnItem } from './return.model';
import { type CreateReturnInput, type UpdateReturnInput } from './return.validation';
import { buildQueryOptions } from '@shared/utils/queryBuilder';
import { paginateResult } from '@shared/utils/pagination';
import { ConflictException, NotFoundException } from '@core/exceptions';
import { EventBus, DomainEvents } from '@core/events/eventBus';
import { auditService } from '@modules/audit-logs/audit-log.service';
import { AuditAction, EntityName } from '@shared/enums';
import type { AuthUser } from '@core/interfaces/request.types';

function normalizeReturnItems(
  items: CreateReturnInput['items'] | UpdateReturnInput['items']
): IReturnItem[] {
  return (items ?? []).map((item) => ({
    productId: new Types.ObjectId(item.productId),
    quantity: item.quantity,
    reason: item.reason,
    notes: item.notes === '' ? null : item.notes
  }));
}

export const returnService = {
  async create(input: CreateReturnInput, actor?: AuthUser, req?: Request): Promise<IReturn> {
    const payload = {
      returnNumber: input.returnNumber.trim().toUpperCase(),
      salesOrderId: new Types.ObjectId(input.salesOrderId),
      customerId: new Types.ObjectId(input.customerId),
      warehouseId: new Types.ObjectId(input.warehouseId),
      items: normalizeReturnItems(input.items),
      status: input.status ?? undefined,
      notes: input.notes === '' ? null : input.notes,
      requestedAt: new Date(),
      isActive: true
    };

    if (await returnRepository.findByReturnNumber(payload.returnNumber)) {
      throw new ConflictException('A return with this number already exists');
    }

    const created = await returnRepository.create(payload as Partial<IReturn>);

    EventBus.emit(DomainEvents.RETURN_CREATED, { returnId: created._id.toString() });

    void auditService.log({
      user: actor,
      action: AuditAction.CREATE,
      entity: EntityName.RETURN,
      entityId: created._id.toString(),
      after: { returnNumber: created.returnNumber, status: created.status },
      req
    });

    return created;
  },

  async list(req: Request) {
    const { filter, sort, skip, limit, page } = buildQueryOptions(req, {
      searchFields: ['returnNumber'],
      filterFields: { salesOrderId: 'id', customerId: 'id', warehouseId: 'id', status: 'string' }
    });

    filter.deletedAt = null;

    const [items, total] = await Promise.all([
      returnRepository.find(filter, { sort, limit, skip }) as Promise<IReturn[]>,
      returnRepository.countByFilter(filter)
    ]);

    return paginateResult({ items, total, page, limit });
  },

  async getById(id: string): Promise<IReturn> {
    const ret = await returnRepository.findByIdActive(id);
    if (!ret) {
      throw new NotFoundException('Return');
    }
    return ret;
  },

  async update(
    id: string,
    input: UpdateReturnInput,
    actor?: AuthUser,
    req?: Request
  ): Promise<IReturn> {
    const existing = await returnRepository.findByIdActive(id);
    if (!existing) {
      throw new NotFoundException('Return');
    }

    if (input.returnNumber && input.returnNumber.toUpperCase() !== existing.returnNumber) {
      if (await returnRepository.findByReturnNumber(input.returnNumber)) {
        throw new ConflictException('A return with this number already exists');
      }
    }

    const updated = await returnRepository.updateById(id, {
      returnNumber: input.returnNumber?.trim().toUpperCase() ?? existing.returnNumber,
      salesOrderId: input.salesOrderId
        ? new Types.ObjectId(input.salesOrderId)
        : existing.salesOrderId,
      customerId: input.customerId ? new Types.ObjectId(input.customerId) : existing.customerId,
      warehouseId: input.warehouseId ? new Types.ObjectId(input.warehouseId) : existing.warehouseId,
      items: input.items ? normalizeReturnItems(input.items) : existing.items,
      status: input.status ?? existing.status,
      notes: input.notes === '' ? null : (input.notes ?? existing.notes)
    });

    if (!updated) {
      throw new NotFoundException('Return');
    }

    void auditService.log({
      user: actor,
      action: AuditAction.UPDATE,
      entity: EntityName.RETURN,
      entityId: id,
      before: { returnNumber: existing.returnNumber, status: existing.status },
      after: { returnNumber: updated.returnNumber, status: updated.status },
      req
    });

    return updated;
  },

  async remove(id: string, actor?: AuthUser, req?: Request): Promise<void> {
    const existing = await returnRepository.findByIdActive(id);
    if (!existing) {
      throw new NotFoundException('Return');
    }

    await returnRepository.softDelete(id);

    void auditService.log({
      user: actor,
      action: AuditAction.DELETE,
      entity: EntityName.RETURN,
      entityId: id,
      before: { returnNumber: existing.returnNumber, status: existing.status },
      req
    });
  }
};
