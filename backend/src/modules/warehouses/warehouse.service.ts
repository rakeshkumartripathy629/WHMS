import type { Request } from 'express';
import { Types } from 'mongoose';
import { WarehouseModel, type IWarehouse, type IWarehouseCapacity } from '@modules/warehouses/warehouse.model';
import { warehouseRepository } from '@modules/warehouses/warehouse.repository';
import { generateReference } from '@shared/utils/generators';
import { APP_CONSTANTS } from '@shared/constants/app.constants';
import { buildQueryOptions } from '@shared/utils/queryBuilder';
import { paginateResult } from '@shared/utils/pagination';
import { ConflictException, NotFoundException } from '@core/exceptions';
import { EventBus, DomainEvents } from '@core/events/eventBus';
import { auditService } from '@modules/audit-logs/audit-log.service';
import { AuditAction, EntityName, WarehouseStatus, WarehouseType } from '@shared/enums';
import type { AuthUser } from '@core/interfaces/request.types';
import type { PaginationRequest } from '@core/middlewares/paginate';
import type { CreateWarehouseInput, UpdateWarehouseInput } from '@modules/warehouses/warehouse.validation';

const DEFAULT_CAPACITY: IWarehouseCapacity = { total: 0, used: 0, unit: 'SQM' };

function mergeCapacity(capacity?: Partial<IWarehouseCapacity>): IWarehouseCapacity {
  return { ...DEFAULT_CAPACITY, ...capacity };
}

function toObjectId(value: string | undefined): Types.ObjectId | null {
  return value && Types.ObjectId.isValid(value) ? new Types.ObjectId(value) : null;
}

export const warehouseService = {
  async create(input: CreateWarehouseInput, actor?: AuthUser, req?: Request): Promise<IWarehouse> {
    const name = input.name.trim();

    const byName = await warehouseRepository.findByName(name);
    if (byName) {
      throw new ConflictException('A warehouse with this name already exists');
    }

    const count = await warehouseRepository.countByFilter({ deletedAt: null });
    const isDefault = input.isDefault ?? count === 0;

    if (isDefault) {
      await warehouseRepository.clearDefaultFlag();
    }

    const warehouse = await warehouseRepository.create({
      code: generateReference(APP_CONSTANTS.REFERENCE_PREFIX.WAREHOUSE),
      name,
      type: input.type ?? WarehouseType.STORAGE,
      status: input.status ?? WarehouseStatus.ACTIVE,
      description: input.description,
      address: input.address ?? undefined,
      phone: input.phone || undefined,
      email: input.email || undefined,
      managerId: toObjectId(input.managerId),
      capacity: mergeCapacity(input.capacity),
      totalBins: input.totalBins ?? 0,
      isDefault
    });

    EventBus.emit(DomainEvents.WAREHOUSE_CREATED, { warehouseId: warehouse._id.toString() });

    void auditService.log({
      user: actor,
      action: AuditAction.CREATE,
      entity: EntityName.WAREHOUSE,
      entityId: warehouse._id.toString(),
      after: { code: warehouse.code, name: warehouse.name },
      req
    });

    return warehouse;
  },

  async list(req: PaginationRequest) {
    const { filter, sort, skip, limit, page } = buildQueryOptions(req, {
      searchFields: ['name', 'code'],
      filterFields: { type: 'string', status: 'string', isDefault: 'boolean' }
    });
    filter.deletedAt = null;

    const [items, total] = await Promise.all([
      WarehouseModel.find(filter).sort(sort).skip(skip).limit(limit).lean(),
      WarehouseModel.countDocuments(filter)
    ]);

    return paginateResult({ items: items as unknown as IWarehouse[], total, page, limit });
  },

  async getById(id: string): Promise<IWarehouse> {
    const warehouse = await warehouseRepository.findByIdActive(id);
    if (!warehouse) {
      throw new NotFoundException('Warehouse');
    }
    return warehouse;
  },

  async update(
    id: string,
    input: UpdateWarehouseInput,
    actor?: AuthUser,
    req?: Request
  ): Promise<IWarehouse> {
    const existing = await warehouseRepository.findByIdActive(id);
    if (!existing) {
      throw new NotFoundException('Warehouse');
    }

    if (input.name) {
      const byName = await warehouseRepository.findByName(input.name.trim());
      if (byName && byName._id.toString() !== id) {
        throw new ConflictException('A warehouse with this name already exists');
      }
    }

    if (input.isDefault === true && !existing.isDefault) {
      await warehouseRepository.clearDefaultFlag(id);
    }

    const before = { name: existing.name, status: existing.status, type: existing.type };

    const updated = await warehouseRepository.updateById(id, {
      ...input,
      name: input.name?.trim(),
      phone: input.phone === '' ? null : input.phone,
      email: input.email === '' ? null : input.email,
      managerId: input.managerId !== undefined ? toObjectId(input.managerId) : existing.managerId,
      capacity: input.capacity ? mergeCapacity(input.capacity) : existing.capacity
    });
    if (!updated) {
      throw new NotFoundException('Warehouse');
    }

    EventBus.emit(DomainEvents.WAREHOUSE_UPDATED, { warehouseId: updated._id.toString() });

    void auditService.log({
      user: actor,
      action: AuditAction.UPDATE,
      entity: EntityName.WAREHOUSE,
      entityId: id,
      before,
      after: { name: updated.name, status: updated.status, type: updated.type },
      req
    });

    return updated;
  },

  async remove(id: string, actor?: AuthUser, req?: Request): Promise<void> {
    const existing = await warehouseRepository.findByIdActive(id);
    if (!existing) {
      throw new NotFoundException('Warehouse');
    }
    if (existing.isDefault) {
      throw new ConflictException('The default warehouse cannot be deleted. Set another warehouse as default first.');
    }

    await warehouseRepository.softDelete(id);

    void auditService.log({
      user: actor,
      action: AuditAction.DELETE,
      entity: EntityName.WAREHOUSE,
      entityId: id,
      before: { name: existing.name, code: existing.code },
      req
    });
  },

  async setDefault(id: string, actor?: AuthUser, req?: Request): Promise<IWarehouse> {
    const existing = await warehouseRepository.findByIdActive(id);
    if (!existing) {
      throw new NotFoundException('Warehouse');
    }

    await warehouseRepository.clearDefaultFlag(id);
    const updated = await warehouseRepository.updateById(id, { isDefault: true });
    if (!updated) {
      throw new NotFoundException('Warehouse');
    }

    void auditService.log({
      user: actor,
      action: AuditAction.UPDATE,
      entity: EntityName.WAREHOUSE,
      entityId: id,
      metadata: { isDefault: true },
      req
    });

    return updated;
  }
};
