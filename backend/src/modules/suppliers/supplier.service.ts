import type { Request } from 'express';
import { Types } from 'mongoose';
import { supplierRepository } from '@modules/suppliers/supplier.repository';
import { buildQueryOptions } from '@shared/utils/queryBuilder';
import { paginateResult } from '@shared/utils/pagination';
import { ConflictException, NotFoundException } from '@core/exceptions';
import { EventBus, DomainEvents } from '@core/events/eventBus';
import { auditService } from '@modules/audit-logs/audit-log.service';
import { AuditAction, EntityName } from '@shared/enums';
import type { AuthUser } from '@core/interfaces/request.types';
import type { PaginationRequest } from '@core/middlewares/paginate';
import type {
  CreateSupplierInput,
  UpdateSupplierInput
} from '@modules/suppliers/supplier.validation';

function normalizeSupplierPayload(input: CreateSupplierInput | UpdateSupplierInput) {
  return {
    companyName: typeof input.companyName === 'string' ? input.companyName.trim() : undefined,
    contactName: input.contactName === '' ? null : input.contactName,
    email: typeof input.email === 'string' ? input.email.toLowerCase().trim() : undefined,
    phone: input.phone === '' ? null : input.phone,
    address: input.address === '' ? null : input.address,
    city: input.city === '' ? null : input.city,
    state: input.state === '' ? null : input.state,
    country: input.country === '' ? null : input.country,
    postalCode: input.postalCode === '' ? null : input.postalCode,
    warehouseId: input.warehouseId ? new Types.ObjectId(input.warehouseId) : undefined,
    isActive: typeof input.isActive === 'boolean' ? input.isActive : undefined
  };
}

export const supplierService = {
  async create(input: CreateSupplierInput, actor?: AuthUser, req?: Request) {
    const payload = normalizeSupplierPayload(input);

    if (await supplierRepository.findByEmail(payload.email!)) {
      throw new ConflictException('A supplier with this email already exists');
    }

    const supplier = await supplierRepository.create({
      companyName: payload.companyName!,
      contactName: payload.contactName ?? null,
      email: payload.email!,
      phone: payload.phone ?? null,
      address: payload.address ?? null,
      city: payload.city ?? null,
      state: payload.state ?? null,
      country: payload.country ?? null,
      postalCode: payload.postalCode ?? null,
      warehouseId: payload.warehouseId,
      isActive: payload.isActive ?? true
    });

    EventBus.emit(DomainEvents.SUPPLIER_CREATED, { supplierId: supplier._id.toString() });

    void auditService.log({
      user: actor,
      action: AuditAction.CREATE,
      entity: EntityName.SUPPLIER,
      entityId: supplier._id.toString(),
      after: { email: supplier.email, companyName: supplier.companyName },
      req
    });

    return supplier;
  },

  async list(req: PaginationRequest) {
    const { filter, sort, skip, limit, page } = buildQueryOptions(req, {
      searchFields: ['companyName', 'contactName', 'email', 'phone'],
      filterFields: { warehouseId: 'id', isActive: 'boolean' }
    });

    filter.deletedAt = null;

    const [items, total] = await Promise.all([
      supplierRepository.find(filter, { sort, limit, skip }) as Promise<any>,
      supplierRepository.countByFilter(filter)
    ]);

    return paginateResult({ items: items as unknown as any[], total, page, limit });
  },

  async getById(id: string) {
    const supplier = await supplierRepository.findByIdActive(id);
    if (!supplier) throw new NotFoundException('Supplier');
    return supplier;
  },

  async update(id: string, input: UpdateSupplierInput, actor?: AuthUser, req?: Request) {
    const existing = await supplierRepository.findByIdActive(id);
    if (!existing) throw new NotFoundException('Supplier');

    if (input.email && input.email.toLowerCase() !== existing.email) {
      if (await supplierRepository.findByEmail(input.email.toLowerCase())) {
        throw new ConflictException('A supplier with this email already exists');
      }
    }

    const payload = normalizeSupplierPayload(input);

    const updated = await supplierRepository.updateById(id, {
      ...payload,
      warehouseId: input.warehouseId === '' ? null : payload.warehouseId
    });

    if (!updated) throw new NotFoundException('Supplier');

    void auditService.log({
      user: actor,
      action: AuditAction.UPDATE,
      entity: EntityName.SUPPLIER,
      entityId: id,
      before: {
        email: existing.email,
        companyName: existing.companyName,
        isActive: existing.isActive
      },
      after: { email: updated.email, companyName: updated.companyName, isActive: updated.isActive },
      req
    });

    return updated;
  },

  async remove(id: string, actor?: AuthUser, req?: Request) {
    const existing = await supplierRepository.findByIdActive(id);
    if (!existing) throw new NotFoundException('Supplier');

    await supplierRepository.softDelete(id);

    void auditService.log({
      user: actor,
      action: AuditAction.DELETE,
      entity: EntityName.SUPPLIER,
      entityId: id,
      before: { email: existing.email, companyName: existing.companyName },
      req
    });
  }
};
