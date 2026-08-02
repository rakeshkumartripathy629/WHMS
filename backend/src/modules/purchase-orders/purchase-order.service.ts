import type { Request } from 'express';
import { Types } from 'mongoose';
import { purchaseOrderRepository } from '@modules/purchase-orders/purchase-order.repository';
import { buildQueryOptions } from '@shared/utils/queryBuilder';
import { paginateResult } from '@shared/utils/pagination';
import { ConflictException, NotFoundException } from '@core/exceptions';
import { EventBus, DomainEvents } from '@core/events/eventBus';
import { auditService } from '@modules/audit-logs/audit-log.service';
import { AuditAction, EntityName } from '@shared/enums';
import type { AuthUser } from '@core/interfaces/request.types';
import type { PaginationRequest } from '@core/middlewares/paginate';
import type { CreatePurchaseOrderInput, UpdatePurchaseOrderInput } from '@modules/purchase-orders/purchase-order.validation';
import type { IPurchaseOrder } from '@modules/purchase-orders/purchase-order.model';

function normalizePurchaseOrderItems(items: CreatePurchaseOrderInput['items']) {
  return items.map((item) => ({
    productId: new Types.ObjectId(item.productId),
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    totalPrice: item.quantity * item.unitPrice
  }));
}

function normalizePurchaseOrderPayload(input: CreatePurchaseOrderInput | UpdatePurchaseOrderInput) {
  return {
    orderNumber: typeof input.orderNumber === 'string' ? input.orderNumber.trim().toUpperCase() : undefined,
    supplierId: input.supplierId ? new Types.ObjectId(input.supplierId) : undefined,
    warehouseId: input.warehouseId ? new Types.ObjectId(input.warehouseId) : undefined,
    items: input.items ? normalizePurchaseOrderItems(input.items) : undefined,
    status: input.status,
    expectedArrival: input.expectedArrival ? new Date(input.expectedArrival) : undefined,
    notes: input.notes === '' ? null : input.notes
  };
}

export const purchaseOrderService = {
  async create(input: CreatePurchaseOrderInput, actor?: AuthUser, req?: Request): Promise<IPurchaseOrder> {
    const payload = normalizePurchaseOrderPayload(input);

    if (await purchaseOrderRepository.findByOrderNumber(payload.orderNumber!)) {
      throw new ConflictException('A purchase order with this number already exists');
    }

    const purchaseOrder = await purchaseOrderRepository.create({
      orderNumber: payload.orderNumber!,
      supplierId: payload.supplierId!,
      warehouseId: payload.warehouseId!,
      items: payload.items!,
      status: payload.status ?? undefined,
      expectedArrival: payload.expectedArrival ?? null,
      notes: payload.notes ?? null
    });

    EventBus.emit(DomainEvents.PURCHASE_ORDER_CREATED, { purchaseOrderId: purchaseOrder._id.toString() });

    void auditService.log({
      user: actor,
      action: AuditAction.CREATE,
      entity: EntityName.PURCHASE_ORDER,
      entityId: purchaseOrder._id.toString(),
      after: { orderNumber: purchaseOrder.orderNumber, supplierId: purchaseOrder.supplierId.toString() },
      req
    });

    return purchaseOrder;
  },

  async list(req: PaginationRequest) {
    const { filter, sort, skip, limit, page } = buildQueryOptions(req, {
      searchFields: ['orderNumber'],
      filterFields: { supplierId: 'id', warehouseId: 'id', status: 'string' }
    });

    filter.deletedAt = null;

    const [items, total] = await Promise.all([
      purchaseOrderRepository.find(filter, { sort, limit, skip }) as Promise<IPurchaseOrder[]>,
      purchaseOrderRepository.countByFilter(filter)
    ]);

    return paginateResult({ items, total, page, limit });
  },

  async getById(id: string) {
    const purchaseOrder = await purchaseOrderRepository.findByIdActive(id);
    if (!purchaseOrder) {
      throw new NotFoundException('Purchase order');
    }
    return purchaseOrder;
  },

  async update(id: string, input: UpdatePurchaseOrderInput, actor?: AuthUser, req?: Request): Promise<IPurchaseOrder> {
    const existing = await purchaseOrderRepository.findByIdActive(id);
    if (!existing) {
      throw new NotFoundException('Purchase order');
    }

    if (input.orderNumber && input.orderNumber.toUpperCase() !== existing.orderNumber) {
      if (await purchaseOrderRepository.findByOrderNumber(input.orderNumber)) {
        throw new ConflictException('A purchase order with this number already exists');
      }
    }

    const payload = normalizePurchaseOrderPayload(input);

    const updated = await purchaseOrderRepository.updateById(id, {
      ...payload,
      orderNumber: payload.orderNumber ?? existing.orderNumber,
      supplierId: payload.supplierId ?? existing.supplierId,
      warehouseId: payload.warehouseId ?? existing.warehouseId,
      items: payload.items ?? existing.items,
      status: payload.status ?? existing.status,
      expectedArrival: payload.expectedArrival ?? existing.expectedArrival,
      notes: payload.notes === '' ? null : payload.notes ?? existing.notes
    });

    if (!updated) {
      throw new NotFoundException('Purchase order');
    }

    void auditService.log({
      user: actor,
      action: AuditAction.UPDATE,
      entity: EntityName.PURCHASE_ORDER,
      entityId: id,
      before: { orderNumber: existing.orderNumber, status: existing.status },
      after: { orderNumber: updated.orderNumber, status: updated.status },
      req
    });

    return updated;
  },

  async remove(id: string, actor?: AuthUser, req?: Request): Promise<void> {
    const existing = await purchaseOrderRepository.findByIdActive(id);
    if (!existing) {
      throw new NotFoundException('Purchase order');
    }

    await purchaseOrderRepository.softDelete(id);

    void auditService.log({
      user: actor,
      action: AuditAction.DELETE,
      entity: EntityName.PURCHASE_ORDER,
      entityId: id,
      before: { orderNumber: existing.orderNumber, status: existing.status },
      req
    });
  }
};
