import type { Request } from 'express';
import { Types } from 'mongoose';
import { inventoryRepository } from '@modules/inventory/inventory.repository';
import { stockMovementService } from '@modules/inventory/stock-movement.service';
import { buildQueryOptions } from '@shared/utils/queryBuilder';
import { paginateResult } from '@shared/utils/pagination';
import { ConflictException, NotFoundException } from '@core/exceptions';
import { EventBus, DomainEvents } from '@core/events/eventBus';
import { auditService } from '@modules/audit-logs/audit-log.service';
import { AuditAction, EntityName, InventoryMovementType } from '@shared/enums';
import type { AuthUser } from '@core/interfaces/request.types';
import type { PaginationRequest } from '@core/middlewares/paginate';
import type { CreateInventoryInput, UpdateInventoryInput } from '@modules/inventory/inventory.validation';

function normalizeInventoryPayload(input: CreateInventoryInput | UpdateInventoryInput) {
  return {
    productId: input.productId ? new Types.ObjectId(input.productId) : undefined,
    warehouseId: input.warehouseId ? new Types.ObjectId(input.warehouseId) : undefined,
    quantity: typeof input.quantity === 'number' ? input.quantity : undefined,
    reservedQuantity: typeof input.reservedQuantity === 'number' ? input.reservedQuantity : undefined,
    damagedQuantity: typeof input.damagedQuantity === 'number' ? input.damagedQuantity : undefined,
    minStock: typeof input.minStock === 'number' ? input.minStock : undefined,
    maxStock: typeof input.maxStock === 'number' ? input.maxStock : undefined,
    reorderPoint: typeof input.reorderPoint === 'number' ? input.reorderPoint : undefined,
    batchNumber: input.batchNumber === '' ? null : (input.batchNumber ?? undefined),
    lotNumber: input.lotNumber === '' ? null : (input.lotNumber ?? undefined),
    expiryDate: input.expiryDate ? new Date(input.expiryDate) : undefined,
    unitCost: typeof input.unitCost === 'number' ? input.unitCost : undefined,
    isActive: typeof input.isActive === 'boolean' ? input.isActive : undefined
  };
}

export const inventoryService = {
  async create(input: CreateInventoryInput, actor?: AuthUser, req?: Request) {
    const payload = normalizeInventoryPayload(input);

    if (await inventoryRepository.findByProductWarehouse(input.productId, input.warehouseId)) {
      throw new ConflictException('Inventory record already exists for this product and warehouse');
    }

    const inventory = await inventoryRepository.create({
      productId: payload.productId!,
      warehouseId: payload.warehouseId!,
      quantity: payload.quantity ?? 0,
      reservedQuantity: payload.reservedQuantity ?? 0,
      damagedQuantity: payload.damagedQuantity ?? 0,
      minStock: payload.minStock ?? 0,
      maxStock: payload.maxStock ?? 0,
      reorderPoint: payload.reorderPoint ?? 0,
      batchNumber: payload.batchNumber ?? null,
      lotNumber: payload.lotNumber ?? null,
      expiryDate: payload.expiryDate ?? null,
      unitCost: payload.unitCost ?? 0,
      isActive: payload.isActive ?? true
    });

    EventBus.emit(DomainEvents.STOCK_IN, { inventoryId: inventory._id.toString() });

    if (inventory.quantity > 0) {
      await stockMovementService.record({
        productId: inventory.productId,
        warehouseId: inventory.warehouseId,
        type: InventoryMovementType.ADJUSTMENT_INCREASE,
        quantity: inventory.quantity,
        unitCost: inventory.unitCost ?? 0,
        batchNumber: inventory.batchNumber ?? null,
        balanceAfter: inventory.quantity,
        reservedAfter: inventory.reservedQuantity,
        note: 'Initial stock on hand',
        createdBy: actor?.id
      });
    }

    void auditService.log({
      user: actor,
      action: AuditAction.CREATE,
      entity: EntityName.INVENTORY,
      entityId: inventory._id.toString(),
      after: { productId: inventory.productId.toString(), warehouseId: inventory.warehouseId.toString() },
      req
    });

    return inventory;
  },

  async list(req: PaginationRequest) {
    const { filter, sort, skip, limit, page } = buildQueryOptions(req, {
      searchFields: [],
      filterFields: { productId: 'id', warehouseId: 'id', isActive: 'boolean' }
    });

    filter.deletedAt = null;

    const [items, total] = await Promise.all([
      inventoryRepository.find(filter, { sort, limit, skip }) as Promise<any>,
      inventoryRepository.countByFilter(filter)
    ]);

    return paginateResult({ items: items as unknown as any[], total, page, limit });
  },

  async getById(id: string) {
    const inventory = await inventoryRepository.findByIdActive(id);
    if (!inventory) throw new NotFoundException('Inventory');
    return inventory;
  },

  async update(id: string, input: UpdateInventoryInput, actor?: AuthUser, req?: Request) {
    const existing = await inventoryRepository.findByIdActive(id);
    if (!existing) throw new NotFoundException('Inventory');

    if (input.productId || input.warehouseId) {
      const checkProductId = input.productId ?? existing.productId.toString();
      const checkWarehouseId = input.warehouseId ?? existing.warehouseId.toString();
      const duplicate = await inventoryRepository.findByProductWarehouse(checkProductId, checkWarehouseId);
      if (duplicate && duplicate._id.toString() !== id) {
        throw new ConflictException('Inventory record already exists for this product and warehouse');
      }
    }

    const payload = normalizeInventoryPayload(input);

    const updated = await inventoryRepository.updateById(id, {
      ...payload,
      productId: payload.productId ?? existing.productId,
      warehouseId: payload.warehouseId ?? existing.warehouseId,
      quantity: payload.quantity ?? existing.quantity,
      reservedQuantity: payload.reservedQuantity ?? existing.reservedQuantity,
      damagedQuantity: payload.damagedQuantity ?? existing.damagedQuantity,
      minStock: payload.minStock ?? existing.minStock,
      maxStock: payload.maxStock ?? existing.maxStock,
      reorderPoint: payload.reorderPoint ?? existing.reorderPoint,
      batchNumber: payload.batchNumber ?? existing.batchNumber ?? null,
      lotNumber: payload.lotNumber ?? existing.lotNumber ?? null,
      expiryDate: payload.expiryDate ?? existing.expiryDate ?? null,
      unitCost: payload.unitCost ?? existing.unitCost ?? 0,
      isActive: payload.isActive ?? existing.isActive
    });

    if (!updated) throw new NotFoundException('Inventory');

    const quantityDelta = updated.quantity - existing.quantity;
    if (quantityDelta !== 0) {
      await stockMovementService.record({
        productId: updated.productId,
        warehouseId: updated.warehouseId,
        type:
          quantityDelta > 0
            ? InventoryMovementType.ADJUSTMENT_INCREASE
            : InventoryMovementType.ADJUSTMENT_DECREASE,
        quantity: Math.abs(quantityDelta),
        unitCost: updated.unitCost ?? 0,
        batchNumber: updated.batchNumber ?? null,
        balanceAfter: updated.quantity,
        reservedAfter: updated.reservedQuantity,
        note: 'Manual stock adjustment',
        createdBy: actor?.id
      });
    }

    EventBus.emit(DomainEvents.STOCK_ADJUSTED, { inventoryId: updated._id.toString() });

    void auditService.log({
      user: actor,
      action: AuditAction.UPDATE,
      entity: EntityName.INVENTORY,
      entityId: id,
      before: { quantity: existing.quantity, reservedQuantity: existing.reservedQuantity, damagedQuantity: existing.damagedQuantity },
      after: { quantity: updated.quantity, reservedQuantity: updated.reservedQuantity, damagedQuantity: updated.damagedQuantity },
      req
    });

    return updated;
  },

  async remove(id: string, actor?: AuthUser, req?: Request) {
    const existing = await inventoryRepository.findByIdActive(id);
    if (!existing) throw new NotFoundException('Inventory');

    await inventoryRepository.softDelete(id);

    void auditService.log({
      user: actor,
      action: AuditAction.DELETE,
      entity: EntityName.INVENTORY,
      entityId: id,
      before: { productId: existing.productId.toString(), warehouseId: existing.warehouseId.toString() },
      req
    });
  }
};
