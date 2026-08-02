import type { Request } from 'express';
import { Types } from 'mongoose';
import { SalesOrderRepository, type SalesOrderQuery } from './sales-order.repository';
import { type ISalesOrder, type ISalesOrderItem } from './sales-order.model';
import { SalesOrderStatus } from '@shared/enums';
import { auditService } from '@modules/audit-logs/audit-log.service';
import { EventBus, DomainEvents } from '@core/events/eventBus';
import { AuditAction, EntityName } from '@shared/enums';
import type { AuthUser } from '@core/interfaces/request.types';
import type { CreateSalesOrderInput, UpdateSalesOrderInput } from './sales-order.validation';

type SalesOrderItemInput = {
  productId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
};

type SalesOrderPayloadInput = Partial<
  Pick<
    CreateSalesOrderInput,
    'orderNumber' | 'customerId' | 'warehouseId' | 'items' | 'status' | 'expectedDelivery' | 'notes'
  > &
    Partial<Pick<UpdateSalesOrderInput, 'shippedAt' | 'deliveredAt'>>
>;

const salesOrderRepository = new SalesOrderRepository();

function normalizeOrderItems(items: SalesOrderItemInput[]): ISalesOrderItem[] {
  return items.map((item) => ({
    productId: new Types.ObjectId(item.productId),
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    totalPrice: item.totalPrice
  }));
}

function normalizeSalesOrderPayload(input: SalesOrderPayloadInput) {
  return {
    orderNumber:
      typeof input.orderNumber === 'string' ? input.orderNumber.trim().toUpperCase() : undefined,
    customerId: input.customerId ? new Types.ObjectId(input.customerId) : undefined,
    warehouseId: input.warehouseId ? new Types.ObjectId(input.warehouseId) : undefined,
    items: input.items ? normalizeOrderItems(input.items) : undefined,
    status: input.status,
    expectedDelivery: input.expectedDelivery ? new Date(input.expectedDelivery) : undefined,
    shippedAt: input.shippedAt ? new Date(input.shippedAt) : undefined,
    deliveredAt: input.deliveredAt ? new Date(input.deliveredAt) : undefined,
    notes: input.notes === '' ? null : input.notes
  };
}

export class SalesOrderService {
  async create(
    input: CreateSalesOrderInput,
    actor?: AuthUser,
    req?: Request
  ): Promise<ISalesOrder> {
    const payload = normalizeSalesOrderPayload(input);

    const salesOrder = await salesOrderRepository.create({
      orderNumber: payload.orderNumber!,
      customerId: payload.customerId!,
      warehouseId: payload.warehouseId!,
      items: payload.items!,
      status: payload.status ?? SalesOrderStatus.PENDING,
      expectedDelivery: payload.expectedDelivery ?? null,
      placedAt: new Date(),
      shippedAt: payload.shippedAt ?? null,
      deliveredAt: payload.deliveredAt ?? null,
      notes: payload.notes ?? null,
      isActive: true
    });

    EventBus.emit(DomainEvents.SALES_ORDER_CREATED, { salesOrderId: salesOrder._id.toString() });

    void auditService.log({
      user: actor,
      action: AuditAction.CREATE,
      entity: EntityName.SALES_ORDER,
      entityId: salesOrder._id.toString(),
      after: { orderNumber: salesOrder.orderNumber, status: salesOrder.status },
      req
    });

    return salesOrder;
  }

  async findById(id: string): Promise<ISalesOrder | null> {
    return salesOrderRepository.findById(id);
  }

  async list(query: SalesOrderQuery, page = 1, limit = 20) {
    return salesOrderRepository.search(query, page, limit);
  }

  async update(
    id: string,
    input: UpdateSalesOrderInput,
    actor?: AuthUser,
    req?: Request
  ): Promise<ISalesOrder | null> {
    const existing = await salesOrderRepository.findById(id);
    if (!existing) {
      return null;
    }

    const payload = normalizeSalesOrderPayload(input);

    const updated = await salesOrderRepository.update(id, {
      ...payload,
      orderNumber: payload.orderNumber ?? existing.orderNumber,
      customerId: payload.customerId ?? existing.customerId,
      warehouseId: payload.warehouseId ?? existing.warehouseId,
      items: payload.items ?? existing.items,
      status: payload.status ?? existing.status,
      expectedDelivery: payload.expectedDelivery ?? existing.expectedDelivery,
      shippedAt: payload.shippedAt ?? existing.shippedAt ?? null,
      deliveredAt: payload.deliveredAt ?? existing.deliveredAt ?? null,
      notes: payload.notes === '' ? null : (payload.notes ?? existing.notes)
    });

    if (!updated) {
      return null;
    }

    EventBus.emit(DomainEvents.SALES_ORDER_STATUS_CHANGED, {
      salesOrderId: updated._id.toString(),
      status: updated.status
    });

    void auditService.log({
      user: actor,
      action: AuditAction.UPDATE,
      entity: EntityName.SALES_ORDER,
      entityId: id,
      before: { orderNumber: existing.orderNumber, status: existing.status },
      after: { orderNumber: updated.orderNumber, status: updated.status },
      req
    });

    return updated;
  }

  async remove(id: string, actor?: AuthUser, req?: Request): Promise<ISalesOrder | null> {
    const deleted = await salesOrderRepository.softDelete(id);
    if (deleted) {
      void auditService.log({
        user: actor,
        action: AuditAction.DELETE,
        entity: EntityName.SALES_ORDER,
        entityId: id,
        before: { orderNumber: deleted.orderNumber, status: deleted.status },
        req
      });
    }
    return deleted;
  }
}

export const salesOrderService = new SalesOrderService();
