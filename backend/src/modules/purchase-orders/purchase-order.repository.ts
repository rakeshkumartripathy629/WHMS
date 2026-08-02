import { BaseRepository } from '@core/interfaces';
import { PurchaseOrderModel, type IPurchaseOrder } from '@modules/purchase-orders/purchase-order.model';
import type { FilterQuery } from 'mongoose';

export class PurchaseOrderRepository extends BaseRepository<IPurchaseOrder> {
  constructor() {
    super(PurchaseOrderModel);
  }

  async findByOrderNumber(orderNumber: string): Promise<IPurchaseOrder | null> {
    return PurchaseOrderModel.findOne({ orderNumber: orderNumber.toUpperCase(), deletedAt: null }) as unknown as Promise<IPurchaseOrder | null>;
  }

  async findByIdActive(id: string): Promise<IPurchaseOrder | null> {
    return PurchaseOrderModel.findOne({ _id: id, deletedAt: null }) as unknown as Promise<IPurchaseOrder | null>;
  }

  async softDelete(id: string): Promise<IPurchaseOrder | null> {
    return this.updateById(id, { deletedAt: new Date(), isActive: false });
  }

  async countByFilter(filter: FilterQuery<IPurchaseOrder>): Promise<number> {
    return PurchaseOrderModel.countDocuments(filter);
  }
}

export const purchaseOrderRepository = new PurchaseOrderRepository();
