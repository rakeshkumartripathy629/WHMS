import { type ObjectId } from 'mongoose';
import { SalesOrderModel, type ISalesOrder } from './sales-order.model';
import { type PaginatedResult } from '@core/interfaces';

export interface SalesOrderQuery {
  customerId?: ObjectId;
  warehouseId?: ObjectId;
  status?: string;
  orderNumber?: string;
}

export class SalesOrderRepository {
  async create(order: Partial<ISalesOrder>): Promise<ISalesOrder> {
    const created = await SalesOrderModel.create(order);
    return created.toObject();
  }

  async findById(id: string): Promise<ISalesOrder | null> {
    return SalesOrderModel.findById(id).where({ deletedAt: null }).lean();
  }

  async find(
    filter: Record<string, unknown>,
    options: { sort?: Record<string, 1 | -1>; limit?: number; skip?: number } = {}
  ): Promise<ISalesOrder[]> {
    return SalesOrderModel.find(filter)
      .sort(options.sort ?? { createdAt: -1 })
      .skip(options.skip ?? 0)
      .limit(options.limit ?? 20)
      .lean();
  }

  async findOneByOrderNumber(orderNumber: string): Promise<ISalesOrder | null> {
    return SalesOrderModel.findOne({ orderNumber, deletedAt: null }).lean();
  }

  async search(
    query: SalesOrderQuery,
    page = 1,
    limit = 20
  ): Promise<PaginatedResult<ISalesOrder>> {
    const filter: Record<string, unknown> = { deletedAt: null };

    if (query.customerId) filter.customerId = query.customerId;
    if (query.warehouseId) filter.warehouseId = query.warehouseId;
    if (query.status) filter.status = query.status;
    if (query.orderNumber) filter.orderNumber = new RegExp(`^${query.orderNumber}`, 'i');

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      SalesOrderModel.find(filter).sort({ placedAt: -1 }).skip(skip).limit(limit).lean(),
      SalesOrderModel.countDocuments(filter)
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1
    };
  }

  async update(id: string, payload: Partial<ISalesOrder>): Promise<ISalesOrder | null> {
    return SalesOrderModel.findByIdAndUpdate(id, payload, { new: true })
      .where({ deletedAt: null })
      .lean();
  }

  async softDelete(id: string): Promise<ISalesOrder | null> {
    return SalesOrderModel.findByIdAndUpdate(
      id,
      { deletedAt: new Date(), isActive: false },
      { new: true }
    ).lean();
  }
}
