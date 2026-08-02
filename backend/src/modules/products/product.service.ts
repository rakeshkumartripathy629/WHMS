import type { Request } from 'express';
import { Types } from 'mongoose';
import { productRepository } from '@modules/products/product.repository';
import { buildQueryOptions } from '@shared/utils/queryBuilder';
import { paginateResult } from '@shared/utils/pagination';
import { ConflictException, NotFoundException } from '@core/exceptions';
import { EventBus, DomainEvents } from '@core/events/eventBus';
import { auditService } from '@modules/audit-logs/audit-log.service';
import { AuditAction, EntityName } from '@shared/enums';
import type { AuthUser } from '@core/interfaces/request.types';
import type { PaginationRequest } from '@core/middlewares/paginate';
import type { CreateProductInput, UpdateProductInput } from '@modules/products/product.validation';
import type { IProduct } from '@modules/products/product.model';

function normalizeProductPayload(input: CreateProductInput | UpdateProductInput) {
  return {
    name: typeof input.name === 'string' ? input.name.trim() : undefined,
    sku: typeof input.sku === 'string' ? input.sku.toUpperCase().trim() : undefined,
    barcode: input.barcode === '' ? null : input.barcode,
    description: input.description === '' ? null : input.description,
    categoryId: input.categoryId ? new Types.ObjectId(input.categoryId) : undefined,
    brandId: input.brandId ? new Types.ObjectId(input.brandId) : undefined,
    supplierId: input.supplierId ? new Types.ObjectId(input.supplierId) : undefined,
    warehouseId: input.warehouseId ? new Types.ObjectId(input.warehouseId) : undefined,
    unitType: input.unitType,
    price: typeof input.price === 'number' ? input.price : undefined,
    cost: typeof input.cost === 'number' ? input.cost : undefined,
    isActive: typeof input.isActive === 'boolean' ? input.isActive : undefined
  };
}

export const productService = {
  async create(input: CreateProductInput, actor?: AuthUser, req?: Request): Promise<IProduct> {
    const payload = normalizeProductPayload(input);

    if (await productRepository.findBySku(payload.sku!)) {
      throw new ConflictException('A product with this SKU already exists');
    }

    if (payload.barcode && (await productRepository.findByBarcode(payload.barcode))) {
      throw new ConflictException('A product with this barcode already exists');
    }

    const product = await productRepository.create({
      name: payload.name!,
      sku: payload.sku!,
      barcode: payload.barcode ?? null,
      description: payload.description ?? null,
      categoryId: payload.categoryId,
      brandId: payload.brandId,
      supplierId: payload.supplierId,
      warehouseId: payload.warehouseId,
      unitType: payload.unitType ?? undefined,
      price: payload.price ?? null,
      cost: payload.cost ?? null,
      isActive: payload.isActive ?? true
    });

    EventBus.emit(DomainEvents.PRODUCT_CREATED, { productId: product._id.toString() });

    void auditService.log({
      user: actor,
      action: AuditAction.CREATE,
      entity: EntityName.PRODUCT,
      entityId: product._id.toString(),
      after: { sku: product.sku, name: product.name },
      req
    });

    return product;
  },

  async list(req: PaginationRequest) {
    const { filter, sort, skip, limit, page } = buildQueryOptions(req, {
      searchFields: ['name', 'sku', 'barcode'],
      filterFields: {
        categoryId: 'id',
        brandId: 'id',
        supplierId: 'id',
        warehouseId: 'id',
        isActive: 'boolean'
      }
    });

    filter.deletedAt = null;

    const [items, total] = await Promise.all([
      productRepository.find(filter, { sort, limit, skip }) as Promise<IProduct[]>,
      productRepository.countByFilter(filter)
    ]);

    return paginateResult({ items, total, page, limit });
  },

  async getById(id: string): Promise<IProduct> {
    const product = await productRepository.findByIdActive(id);
    if (!product) {
      throw new NotFoundException('Product');
    }
    return product;
  },

  async update(
    id: string,
    input: UpdateProductInput,
    actor?: AuthUser,
    req?: Request
  ): Promise<IProduct> {
    const existing = await productRepository.findByIdActive(id);
    if (!existing) {
      throw new NotFoundException('Product');
    }

    if (input.sku && input.sku.toUpperCase() !== existing.sku) {
      if (await productRepository.findBySku(input.sku)) {
        throw new ConflictException('A product with this SKU already exists');
      }
    }

    if (input.barcode && input.barcode !== existing.barcode) {
      if (await productRepository.findByBarcode(input.barcode)) {
        throw new ConflictException('A product with this barcode already exists');
      }
    }

    const payload = normalizeProductPayload(input);

    const updated = await productRepository.updateById(id, {
      ...payload,
      name: payload.name ?? existing.name,
      sku: payload.sku ?? existing.sku,
      barcode: payload.barcode === '' ? null : (payload.barcode ?? existing.barcode),
      description:
        payload.description === '' ? null : (payload.description ?? existing.description),
      categoryId: payload.categoryId ?? existing.categoryId,
      brandId: payload.brandId ?? existing.brandId,
      supplierId: payload.supplierId ?? existing.supplierId,
      warehouseId: payload.warehouseId ?? existing.warehouseId,
      unitType: payload.unitType ?? existing.unitType,
      price: payload.price ?? existing.price,
      cost: payload.cost ?? existing.cost,
      isActive: payload.isActive ?? existing.isActive
    });

    if (!updated) {
      throw new NotFoundException('Product');
    }

    EventBus.emit(DomainEvents.PRODUCT_UPDATED, { productId: updated._id.toString() });

    void auditService.log({
      user: actor,
      action: AuditAction.UPDATE,
      entity: EntityName.PRODUCT,
      entityId: id,
      before: { sku: existing.sku, name: existing.name, isActive: existing.isActive },
      after: { sku: updated.sku, name: updated.name, isActive: updated.isActive },
      req
    });

    return updated;
  },

  async remove(id: string, actor?: AuthUser, req?: Request): Promise<void> {
    const existing = await productRepository.findByIdActive(id);
    if (!existing) {
      throw new NotFoundException('Product');
    }

    await productRepository.softDelete(id);

    void auditService.log({
      user: actor,
      action: AuditAction.DELETE,
      entity: EntityName.PRODUCT,
      entityId: id,
      before: { sku: existing.sku, name: existing.name },
      req
    });
  }
};
