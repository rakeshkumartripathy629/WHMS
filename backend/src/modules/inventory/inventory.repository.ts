import { BaseRepository } from '@core/interfaces';
import { InventoryModel, type IInventory } from '@modules/inventory/inventory.model';
import type { FilterQuery } from 'mongoose';

export class InventoryRepository extends BaseRepository<IInventory> {
  constructor() {
    super(InventoryModel);
  }

  async findByProductWarehouse(productId: string, warehouseId: string): Promise<IInventory | null> {
    return InventoryModel.findOne({ productId, warehouseId, deletedAt: null }) as unknown as Promise<IInventory | null>;
  }

  async findByIdActive(id: string): Promise<IInventory | null> {
    return InventoryModel.findOne({ _id: id, deletedAt: null }) as unknown as Promise<IInventory | null>;
  }

  async incrementReserved(
    productId: string,
    warehouseId: string,
    delta: number
  ): Promise<IInventory | null> {
    return InventoryModel.findOneAndUpdate(
      { productId, warehouseId, deletedAt: null },
      { $inc: { reservedQuantity: delta } },
      { new: true }
    ) as unknown as Promise<IInventory | null>;
  }

  async softDelete(id: string): Promise<IInventory | null> {
    return this.updateById(id, { deletedAt: new Date(), isActive: false });
  }

  async countByFilter(filter: FilterQuery<IInventory>): Promise<number> {
    return InventoryModel.countDocuments(filter);
  }
}

export const inventoryRepository = new InventoryRepository();
