import type { FilterQuery } from 'mongoose';
import { BaseRepository } from '@core/interfaces';
import { ReturnModel, type IReturn } from './return.model';

export class ReturnRepository extends BaseRepository<IReturn> {
  constructor() {
    super(ReturnModel);
  }

  async findByReturnNumber(returnNumber: string): Promise<IReturn | null> {
    return ReturnModel.findOne({
      returnNumber: returnNumber.toUpperCase(),
      deletedAt: null
    }) as unknown as Promise<IReturn | null>;
  }

  async findByIdActive(id: string): Promise<IReturn | null> {
    return ReturnModel.findOne({ _id: id, deletedAt: null }) as unknown as Promise<IReturn | null>;
  }

  async softDelete(id: string): Promise<IReturn | null> {
    return this.updateById(id, { deletedAt: new Date(), isActive: false });
  }

  async countByFilter(filter: FilterQuery<IReturn>): Promise<number> {
    return ReturnModel.countDocuments(filter);
  }
}

export const returnRepository = new ReturnRepository();
