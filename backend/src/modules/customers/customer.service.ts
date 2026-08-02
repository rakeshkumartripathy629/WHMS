import type { Request } from 'express';
import { Types } from 'mongoose';
import { customerRepository } from '@modules/customers/customer.repository';
import { buildQueryOptions } from '@shared/utils/queryBuilder';
import { paginateResult } from '@shared/utils/pagination';
import { ConflictException, NotFoundException } from '@core/exceptions';
import { EventBus, DomainEvents } from '@core/events/eventBus';
import { auditService } from '@modules/audit-logs/audit-log.service';
import { AuditAction, EntityName } from '@shared/enums';
import type { AuthUser } from '@core/interfaces/request.types';
import type { PaginationRequest } from '@core/middlewares/paginate';
import type {
  CreateCustomerInput,
  UpdateCustomerInput
} from '@modules/customers/customer.validation';

function normalizeCustomerPayload(input: CreateCustomerInput | UpdateCustomerInput) {
  return {
    name: typeof input.name === 'string' ? input.name.trim() : undefined,
    email: typeof input.email === 'string' ? input.email.toLowerCase().trim() : undefined,
    company: input.company === '' ? null : input.company,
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

export const customerService = {
  async create(input: CreateCustomerInput, actor?: AuthUser, req?: Request) {
    const payload = normalizeCustomerPayload(input);

    if (await customerRepository.findByEmail(payload.email!)) {
      throw new ConflictException('A customer with this email already exists');
    }

    const customer = await customerRepository.create({
      name: payload.name!,
      email: payload.email!,
      company: payload.company ?? null,
      phone: payload.phone ?? null,
      address: payload.address ?? null,
      city: payload.city ?? null,
      state: payload.state ?? null,
      country: payload.country ?? null,
      postalCode: payload.postalCode ?? null,
      warehouseId: payload.warehouseId,
      isActive: payload.isActive ?? true
    });

    EventBus.emit(DomainEvents.CUSTOMER_CREATED, { customerId: customer._id.toString() });

    void auditService.log({
      user: actor,
      action: AuditAction.CREATE,
      entity: EntityName.CUSTOMER,
      entityId: customer._id.toString(),
      after: { email: customer.email, company: customer.company },
      req
    });

    return customer;
  },

  async list(req: PaginationRequest) {
    const { filter, sort, skip, limit, page } = buildQueryOptions(req, {
      searchFields: ['name', 'email', 'company', 'phone'],
      filterFields: { warehouseId: 'id', isActive: 'boolean' }
    });

    filter.deletedAt = null;

    const [items, total] = await Promise.all([
      customerRepository.find(filter, { sort, limit, skip }) as Promise<any>,
      customerRepository.countByFilter(filter)
    ]);

    return paginateResult({ items: items as unknown as any[], total, page, limit });
  },

  async getById(id: string) {
    const customer = await customerRepository.findByIdActive(id);
    if (!customer) throw new NotFoundException('Customer');
    return customer;
  },

  async update(id: string, input: UpdateCustomerInput, actor?: AuthUser, req?: Request) {
    const existing = await customerRepository.findByIdActive(id);
    if (!existing) throw new NotFoundException('Customer');

    if (input.email && input.email.toLowerCase() !== existing.email) {
      if (await customerRepository.findByEmail(input.email.toLowerCase())) {
        throw new ConflictException('A customer with this email already exists');
      }
    }

    const payload = normalizeCustomerPayload(input);

    const updated = await customerRepository.updateById(id, {
      ...payload,
      warehouseId: input.warehouseId === '' ? null : payload.warehouseId
    });

    if (!updated) throw new NotFoundException('Customer');

    void auditService.log({
      user: actor,
      action: AuditAction.UPDATE,
      entity: EntityName.CUSTOMER,
      entityId: id,
      before: { email: existing.email, company: existing.company, isActive: existing.isActive },
      after: { email: updated.email, company: updated.company, isActive: updated.isActive },
      req
    });

    return updated;
  },

  async remove(id: string, actor?: AuthUser, req?: Request) {
    const existing = await customerRepository.findByIdActive(id);
    if (!existing) throw new NotFoundException('Customer');

    await customerRepository.softDelete(id);

    void auditService.log({
      user: actor,
      action: AuditAction.DELETE,
      entity: EntityName.CUSTOMER,
      entityId: id,
      before: { email: existing.email, company: existing.company },
      req
    });
  }
};
