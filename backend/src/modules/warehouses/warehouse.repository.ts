import { BaseRepository } from '@core/interfaces';
import { WarehouseModel, type IWarehouse } from '@modules/warehouses/warehouse.model';
import type { FilterQuery } from 'mongoose';

export class WarehouseRepository extends BaseRepository<IWarehouse> {
  constructor() {
    super(WarehouseModel);
  }

  async findByCode(code: string): Promise<IWarehouse | null> {
    return WarehouseModel.findOne({ code: code.toUpperCase(), deletedAt: null }) as unknown as Promise<IWarehouse | null>;
  }

  async findByName(name: string): Promise<IWarehouse | null> {
    return WarehouseModel.findOne({ name, deletedAt: null }) as unknown as Promise<IWarehouse | null>;
  }

  async findByIdActive(id: string): Promise<IWarehouse | null> {
    return WarehouseModel.findOne({ _id: id, deletedAt: null }) as unknown as Promise<IWarehouse | null>;
  }

  async softDelete(id: string): Promise<IWarehouse | null> {
    return this.updateById(id, { deletedAt: new Date() });
  }

  async clearDefaultFlag(exceptId?: string): Promise<void> {
    const filter: FilterQuery<IWarehouse> = { isDefault: true, deletedAt: null };
    if (exceptId) filter._id = { $ne: exceptId };
    await WarehouseModel.updateMany(filter, { isDefault: false });
  }

  async countByFilter(filter: FilterQuery<IWarehouse>): Promise<number> {
    return WarehouseModel.countDocuments(filter);
  }
}

export const warehouseRepository = new WarehouseRepository();
