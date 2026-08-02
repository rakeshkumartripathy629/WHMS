import type { FilterQuery } from 'mongoose';
import { BaseRepository } from '@core/interfaces';
import { AdjustmentModel, type IAdjustment } from './adjustment.model';

export class AdjustmentRepository extends BaseRepository<IAdjustment> {
  constructor() {
    super(AdjustmentModel);
  }

  async findByAdjustmentNumber(adjustmentNumber: string): Promise<IAdjustment | null> {
    return AdjustmentModel.findOne({
      adjustmentNumber: adjustmentNumber.toUpperCase(),
      deletedAt: null
    }) as unknown as Promise<IAdjustment | null>;
  }

  async findByIdActive(id: string): Promise<IAdjustment | null> {
    return AdjustmentModel.findOne({
      _id: id,
      deletedAt: null
    }) as unknown as Promise<IAdjustment | null>;
  }

  async softDelete(id: string): Promise<IAdjustment | null> {
    return this.updateById(id, { deletedAt: new Date(), isActive: false });
  }

  async countByFilter(filter: FilterQuery<IAdjustment>): Promise<number> {
    return AdjustmentModel.countDocuments(filter);
  }
}

export const adjustmentRepository = new AdjustmentRepository();
