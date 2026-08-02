import type { FilterQuery } from 'mongoose';
import { BaseRepository } from '@core/interfaces';
import { TransferModel, type ITransfer } from './transfer.model';

export class TransferRepository extends BaseRepository<ITransfer> {
  constructor() {
    super(TransferModel);
  }

  async findByTransferNumber(transferNumber: string): Promise<ITransfer | null> {
    return TransferModel.findOne({
      transferNumber: transferNumber.toUpperCase(),
      deletedAt: null
    }) as unknown as Promise<ITransfer | null>;
  }

  async findByIdActive(id: string): Promise<ITransfer | null> {
    return TransferModel.findOne({
      _id: id,
      deletedAt: null
    }) as unknown as Promise<ITransfer | null>;
  }

  async softDelete(id: string): Promise<ITransfer | null> {
    return this.updateById(id, { deletedAt: new Date(), isActive: false });
  }

  async countByFilter(filter: FilterQuery<ITransfer>): Promise<number> {
    return TransferModel.countDocuments(filter);
  }
}

export const transferRepository = new TransferRepository();
