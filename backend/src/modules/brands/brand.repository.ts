import { BaseRepository } from '@core/interfaces';
import { BrandModel, type IBrand } from '@modules/brands/brand.model';
import type { FilterQuery } from 'mongoose';

export class BrandRepository extends BaseRepository<IBrand> {
  constructor() {
    super(BrandModel);
  }

  async findByCode(code: string): Promise<IBrand | null> {
    return BrandModel.findOne({ code: code.toUpperCase(), deletedAt: null }) as unknown as Promise<IBrand | null>;
  }

  async findByName(name: string): Promise<IBrand | null> {
    return BrandModel.findOne({ name, deletedAt: null }) as unknown as Promise<IBrand | null>;
  }

  async findByIdActive(id: string): Promise<IBrand | null> {
    return BrandModel.findOne({ _id: id, deletedAt: null }) as unknown as Promise<IBrand | null>;
  }

  async softDelete(id: string): Promise<IBrand | null> {
    return this.updateById(id, { deletedAt: new Date(), isActive: false });
  }

  async countByFilter(filter: FilterQuery<IBrand>): Promise<number> {
    return BrandModel.countDocuments(filter);
  }
}

export const brandRepository = new BrandRepository();