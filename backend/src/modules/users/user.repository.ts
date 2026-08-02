import { BaseRepository } from '@core/interfaces';
import { UserModel, type IUser } from '@modules/users/user.model';
import type { FilterQuery } from 'mongoose';

export class UserRepository extends BaseRepository<IUser> {
  constructor() {
    super(UserModel);
  }

  async findByEmail(email: string, includePassword = false): Promise<IUser | null> {
    const filter: FilterQuery<IUser> = { email: email.toLowerCase(), deletedAt: null };
    const query = UserModel.findOne(filter);
    if (includePassword) query.select('+password');
    return (await query.exec()) as unknown as IUser | null;
  }

  async findByIdActive(id: string, includePassword = false): Promise<IUser | null> {
    const filter: FilterQuery<IUser> = { _id: id, deletedAt: null };
    const query = UserModel.findOne(filter);
    if (includePassword) query.select('+password');
    return (await query.exec()) as unknown as IUser | null;
  }

  async findByVerificationToken(tokenHash: string): Promise<IUser | null> {
    const query = UserModel.findOne({
      emailVerificationToken: tokenHash,
      emailVerificationExpiresAt: { $gt: new Date() },
      deletedAt: null
    }).select('+emailVerificationToken');
    return (await query.exec()) as unknown as IUser | null;
  }

  async findByResetToken(tokenHash: string): Promise<IUser | null> {
    const query = UserModel.findOne({
      resetPasswordToken: tokenHash,
      resetPasswordExpiresAt: { $gt: new Date() },
      deletedAt: null
    }).select('+resetPasswordToken +password');
    return (await query.exec()) as unknown as IUser | null;
  }

  async softDelete(id: string): Promise<IUser | null> {
    return this.updateById(id, { deletedAt: new Date(), isActive: false });
  }

  async countByFilter(filter: FilterQuery<IUser>): Promise<number> {
    return UserModel.countDocuments(filter);
  }

  async findActiveIdsByRole(role: string): Promise<string[]> {
    const users = await UserModel.find({ role, isActive: true, deletedAt: null })
      .select('_id')
      .lean();
    return users.map((user) => user._id.toString());
  }
}

export const userRepository = new UserRepository();
