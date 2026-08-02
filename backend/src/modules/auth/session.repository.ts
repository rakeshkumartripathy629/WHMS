import { BaseRepository } from '@core/interfaces';
import { SessionModel, type ISession } from '@modules/auth/session.model';
import type { Types, FilterQuery } from 'mongoose';

export class SessionRepository extends BaseRepository<ISession> {
  constructor() {
    super(SessionModel);
  }

  async findActiveByTokenHash(tokenHash: string): Promise<ISession | null> {
    const filter: FilterQuery<ISession> = {
      $or: [{ tokenHash }, { previousTokenHash: tokenHash }],
      revokedAt: null,
      expiresAt: { $gt: new Date() }
    };
    return (await SessionModel.findOne(filter).exec()) as unknown as ISession | null;
  }

  async findByTokenHash(tokenHash: string): Promise<ISession | null> {
    return (await SessionModel.findOne({ tokenHash }).exec()) as unknown as ISession | null;
  }

  async listActiveByUser(userId: string): Promise<ISession[]> {
    return (await SessionModel.find({
      userId,
      revokedAt: null,
      expiresAt: { $gt: new Date() }
    })
      .sort({ createdAt: -1 })
      .lean()
      .exec()) as unknown as ISession[];
  }

  async revokeByTokenHash(tokenHash: string): Promise<boolean> {
    const result = await SessionModel.updateOne(
      { tokenHash },
      { $set: { revokedAt: new Date() } }
    );
    return result.modifiedCount > 0;
  }

  async revokeAllByUser(userId: Types.ObjectId | string): Promise<number> {
    const result = await SessionModel.updateMany(
      { userId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    return result.modifiedCount;
  }

  async revokeById(userId: Types.ObjectId | string, sessionId: string): Promise<boolean> {
    const result = await SessionModel.updateOne(
      { _id: sessionId, userId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    return result.modifiedCount > 0;
  }
}

export const sessionRepository = new SessionRepository();
