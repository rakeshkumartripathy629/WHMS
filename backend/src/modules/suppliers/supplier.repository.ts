import { BaseRepository } from '@core/interfaces';
import { SupplierModel, type ISupplier } from '@modules/suppliers/supplier.model';
import type { FilterQuery } from 'mongoose';

export class SupplierRepository extends BaseRepository<ISupplier> {
  constructor() {
    super(SupplierModel);
  }

  async findByEmail(email: string): Promise<ISupplier | null> {
    return SupplierModel.findOne({
      email: email.toLowerCase(),
      deletedAt: null
    }) as unknown as Promise<ISupplier | null>;
  }

  async findByIdActive(id: string): Promise<ISupplier | null> {
    return SupplierModel.findOne({
      _id: id,
      deletedAt: null
    }) as unknown as Promise<ISupplier | null>;
  }

  async softDelete(id: string): Promise<ISupplier | null> {
    return this.updateById(id, { deletedAt: new Date(), isActive: false });
  }

  async countByFilter(filter: FilterQuery<ISupplier>): Promise<number> {
    return SupplierModel.countDocuments(filter);
  }
}

export const supplierRepository = new SupplierRepository();
