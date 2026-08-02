import type { FilterQuery } from 'mongoose';
import { BaseRepository } from '@core/interfaces';
import { ReservationModel, type IReservation } from './reservation.model';

export class ReservationRepository extends BaseRepository<IReservation> {
  constructor() {
    super(ReservationModel);
  }

  async findByReservationNumber(reservationNumber: string): Promise<IReservation | null> {
    return ReservationModel.findOne({
      reservationNumber: reservationNumber.toUpperCase(),
      deletedAt: null
    }) as unknown as Promise<IReservation | null>;
  }

  async findByIdActive(id: string): Promise<IReservation | null> {
    return ReservationModel.findOne({
      _id: id,
      deletedAt: null
    }) as unknown as Promise<IReservation | null>;
  }

  async findOverdueActive(now: Date): Promise<IReservation[]> {
    return ReservationModel.find({
      status: 'ACTIVE',
      expiresAt: { $ne: null, $lte: now },
      deletedAt: null
    }) as unknown as Promise<IReservation[]>;
  }

  async softDelete(id: string): Promise<IReservation | null> {
    return this.updateById(id, { deletedAt: new Date(), isActive: false });
  }

  async countByFilter(filter: FilterQuery<IReservation>): Promise<number> {
    return ReservationModel.countDocuments(filter);
  }
}

export const reservationRepository = new ReservationRepository();
