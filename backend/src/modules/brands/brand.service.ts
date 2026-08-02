import type { Request } from 'express';
import { BrandModel, type IBrand } from '@modules/brands/brand.model';
import { brandRepository } from '@modules/brands/brand.repository';
import { buildQueryOptions } from '@shared/utils/queryBuilder';
import { paginateResult } from '@shared/utils/pagination';
import { ConflictException, NotFoundException } from '@core/exceptions';
import { EventBus, DomainEvents } from '@core/events/eventBus';
import { auditService } from '@modules/audit-logs/audit-log.service';
import { AuditAction, EntityName } from '@shared/enums';
import type { AuthUser } from '@core/interfaces/request.types';
import type { PaginationRequest } from '@core/middlewares/paginate';
import type { CreateBrandInput, UpdateBrandInput } from '@modules/brands/brand.validation';

export const brandService = {
  async create(input: CreateBrandInput, actor?: AuthUser, req?: Request): Promise<IBrand> {
    const name = input.name.trim();
    const code = input.code.toUpperCase();

    if (await brandRepository.findByName(name)) {
      throw new ConflictException('A brand with this name already exists');
    }

    if (await brandRepository.findByCode(code)) {
      throw new ConflictException('A brand with this code already exists');
    }

    const brand = await brandRepository.create({
      name,
      code,
      description: input.description || undefined,
      logoUrl: input.logoUrl || undefined,
      website: input.website || undefined,
      isActive: input.isActive ?? true
    });

    EventBus.emit(DomainEvents.BRAND_CREATED, { brandId: brand._id.toString() });

    void auditService.log({
      user: actor,
      action: AuditAction.CREATE,
      entity: EntityName.BRAND,
      entityId: brand._id.toString(),
      after: { name: brand.name, code: brand.code },
      req
    });

    return brand;
  },

  async list(req: PaginationRequest) {
    const { filter, sort, skip, limit, page } = buildQueryOptions(req, {
      searchFields: ['name', 'code'],
      filterFields: { isActive: 'boolean' }
    });
    filter.deletedAt = null;

    const [items, total] = await Promise.all([
      BrandModel.find(filter).sort(sort).skip(skip).limit(limit).lean(),
      BrandModel.countDocuments(filter)
    ]);

    return paginateResult({ items: items as unknown as IBrand[], total, page, limit });
  },

  async getById(id: string): Promise<IBrand> {
    const brand = await brandRepository.findByIdActive(id);
    if (!brand) {
      throw new NotFoundException('Brand');
    }
    return brand;
  },

  async update(
    id: string,
    input: UpdateBrandInput,
    actor?: AuthUser,
    req?: Request
  ): Promise<IBrand> {
    const existing = await brandRepository.findByIdActive(id);
    if (!existing) {
      throw new NotFoundException('Brand');
    }

    if (input.name) {
      const byName = await brandRepository.findByName(input.name.trim());
      if (byName && byName._id.toString() !== id) {
        throw new ConflictException('A brand with this name already exists');
      }
    }

    if (input.code) {
      const byCode = await brandRepository.findByCode(input.code.toUpperCase());
      if (byCode && byCode._id.toString() !== id) {
        throw new ConflictException('A brand with this code already exists');
      }
    }

    const before = { name: existing.name, code: existing.code, isActive: existing.isActive };
    const updated = await brandRepository.updateById(id, {
      ...input,
      name: input.name?.trim() ?? existing.name,
      code: input.code?.toUpperCase() ?? existing.code,
      description: input.description ?? existing.description,
      logoUrl: input.logoUrl === '' ? null : (input.logoUrl ?? existing.logoUrl),
      website: input.website === '' ? null : (input.website ?? existing.website),
      isActive: input.isActive ?? existing.isActive
    });

    if (!updated) {
      throw new NotFoundException('Brand');
    }

    EventBus.emit(DomainEvents.BRAND_UPDATED, { brandId: updated._id.toString() });

    void auditService.log({
      user: actor,
      action: AuditAction.UPDATE,
      entity: EntityName.BRAND,
      entityId: id,
      before,
      after: { name: updated.name, code: updated.code, isActive: updated.isActive },
      req
    });

    return updated;
  },

  async remove(id: string, actor?: AuthUser, req?: Request): Promise<void> {
    const existing = await brandRepository.findByIdActive(id);
    if (!existing) {
      throw new NotFoundException('Brand');
    }

    await brandRepository.softDelete(id);

    void auditService.log({
      user: actor,
      action: AuditAction.DELETE,
      entity: EntityName.BRAND,
      entityId: id,
      before: { name: existing.name, code: existing.code },
      req
    });
  }
};
