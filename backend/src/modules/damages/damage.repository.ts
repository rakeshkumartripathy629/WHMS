import type { FilterQuery } from 'mongoose';
import { BaseRepository } from '@core/interfaces';
import { DamageModel, type IDamage } from './damage.model';

export class DamageRepository extends BaseRepository<IDamage> {
  constructor() {
    super(DamageModel);
  }

  async findByDamageNumber(damageNumber: string): Promise<IDamage | null> {
    return DamageModel.findOne({
      damageNumber: damageNumber.toUpperCase(),
      deletedAt: null
    }) as unknown as Promise<IDamage | null>;
  }

  async findByIdActive(id: string): Promise<IDamage | null> {
    return DamageModel.findOne({ _id: id, deletedAt: null }) as unknown as Promise<IDamage | null>;
  }

  async softDelete(id: string): Promise<IDamage | null> {
    return this.updateById(id, { deletedAt: new Date(), isActive: false });
  }

  async countByFilter(filter: FilterQuery<IDamage>): Promise<number> {
    return DamageModel.countDocuments(filter);
  }
}

export const damageRepository = new DamageRepository();
