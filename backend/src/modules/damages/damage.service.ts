import type { Request } from 'express';
import { Types } from 'mongoose';
import { damageRepository } from './damage.repository';
import type { IDamage, IDamageItem } from './damage.model';
import type { CreateDamageInput, UpdateDamageInput } from './damage.validation';
import { buildQueryOptions } from '@shared/utils/queryBuilder';
import { paginateResult } from '@shared/utils/pagination';
import { ConflictException, NotFoundException } from '@core/exceptions';
import { EventBus, DomainEvents } from '@core/events/eventBus';
import { auditService } from '@modules/audit-logs/audit-log.service';
import { AuditAction, EntityName } from '@shared/enums';
import type { AuthUser } from '@core/interfaces/request.types';
import type { PaginationRequest } from '@core/middlewares/paginate';

function normalizeDamageItems(
  items: CreateDamageInput['items'] | UpdateDamageInput['items']
): IDamageItem[] {
  return (items ?? []).map((item) => ({
    productId: new Types.ObjectId(item.productId),
    quantity: item.quantity,
    reason: item.reason === '' ? null : item.reason,
    notes: item.notes === '' ? null : item.notes
  }));
}

export const damageService = {
  async create(input: CreateDamageInput, actor?: AuthUser, req?: Request): Promise<IDamage> {
    const payload = {
      damageNumber: input.damageNumber.trim().toUpperCase(),
      warehouseId: new Types.ObjectId(input.warehouseId),
      items: normalizeDamageItems(input.items),
      notes: input.notes === '' ? null : input.notes,
      reportedAt: new Date(),
      isActive: true
    };

    if (await damageRepository.findByDamageNumber(payload.damageNumber)) {
      throw new ConflictException('A damage report with this number already exists');
    }

    const created = await damageRepository.create(payload as Partial<IDamage>);

    EventBus.emit(DomainEvents.STOCK_DAMAGED, {
      damageId: created._id.toString(),
      warehouseId: created.warehouseId.toString()
    });

    void auditService.log({
      user: actor,
      action: AuditAction.CREATE,
      entity: EntityName.DAMAGE,
      entityId: created._id.toString(),
      after: { damageNumber: created.damageNumber },
      req
    });

    return created;
  },

  async list(req: PaginationRequest) {
    const { filter, sort, skip, limit, page } = buildQueryOptions(req, {
      searchFields: ['damageNumber'],
      filterFields: { warehouseId: 'id' }
    });

    filter.deletedAt = null;

    const [items, total] = await Promise.all([
      damageRepository.find(filter, { sort, limit, skip }) as Promise<IDamage[]>,
      damageRepository.countByFilter(filter)
    ]);

    return paginateResult({ items, total, page, limit });
  },

  async getById(id: string): Promise<IDamage> {
    const damage = await damageRepository.findByIdActive(id);
    if (!damage) {
      throw new NotFoundException('Damage report');
    }
    return damage;
  },

  async update(
    id: string,
    input: UpdateDamageInput,
    actor?: AuthUser,
    req?: Request
  ): Promise<IDamage> {
    const existing = await damageRepository.findByIdActive(id);
    if (!existing) {
      throw new NotFoundException('Damage report');
    }

    if (input.damageNumber && input.damageNumber.toUpperCase() !== existing.damageNumber) {
      if (await damageRepository.findByDamageNumber(input.damageNumber)) {
        throw new ConflictException('A damage report with this number already exists');
      }
    }

    const updated = await damageRepository.updateById(id, {
      damageNumber: input.damageNumber?.trim().toUpperCase() ?? existing.damageNumber,
      warehouseId: input.warehouseId ? new Types.ObjectId(input.warehouseId) : existing.warehouseId,
      items: input.items ? normalizeDamageItems(input.items) : existing.items,
      notes: input.notes === '' ? null : (input.notes ?? existing.notes)
    });

    if (!updated) {
      throw new NotFoundException('Damage report');
    }

    void auditService.log({
      user: actor,
      action: AuditAction.UPDATE,
      entity: EntityName.DAMAGE,
      entityId: id,
      before: { damageNumber: existing.damageNumber },
      after: { damageNumber: updated.damageNumber },
      req
    });

    return updated;
  },

  async remove(id: string, actor?: AuthUser, req?: Request): Promise<void> {
    const existing = await damageRepository.findByIdActive(id);
    if (!existing) {
      throw new NotFoundException('Damage report');
    }

    await damageRepository.softDelete(id);

    void auditService.log({
      user: actor,
      action: AuditAction.DELETE,
      entity: EntityName.DAMAGE,
      entityId: id,
      before: { damageNumber: existing.damageNumber },
      req
    });
  }
};
