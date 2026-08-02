import type { Model, FilterQuery, PopulateOptions, QueryOptions, UpdateQuery } from 'mongoose';
import type { IRepository } from '@core/interfaces/request.types';

export abstract class BaseRepository<T> implements IRepository<T> {
  protected constructor(protected readonly model: Model<T>) {}

  async create(data: Partial<T>): Promise<T> {
    const doc = new this.model(data);
    return (await doc.save()) as T;
  }

  async createMany(data: Array<Partial<T>>): Promise<T[]> {
    const docs = await this.model.insertMany(data);
    return docs as unknown as T[];
  }

  async findById(id: string, populate?: PopulateOptions[]): Promise<T | null> {
    let query = this.model.findById(id);
    if (populate?.length) query = query.populate(populate);
    return query.exec() as Promise<T | null>;
  }

  async findOne(filter: FilterQuery<T>, populate?: PopulateOptions[]): Promise<T | null> {
    let query = this.model.findOne(filter);
    if (populate?.length) query = query.populate(populate);
    return query.exec() as Promise<T | null>;
  }

  async find(
    filter: FilterQuery<T>,
    options?: { sort?: Record<string, 1 | -1>; limit?: number; skip?: number }
  ): Promise<T[]> {
    let query = this.model.find(filter);
    if (options?.sort) query = query.sort(options.sort);
    if (options?.skip) query = query.skip(options.skip);
    if (options?.limit) query = query.limit(options.limit);
    return query.exec() as Promise<T[]>;
  }

  async updateById(
    id: string,
    data: UpdateQuery<T>,
    options: QueryOptions = {}
  ): Promise<T | null> {
    return this.model.findByIdAndUpdate(id, data, {
      new: true,
      runValidators: true,
      ...options
    }) as Promise<T | null>;
  }

  async updateOne(
    filter: FilterQuery<T>,
    data: UpdateQuery<T>,
    options: QueryOptions = {}
  ): Promise<T | null> {
    return this.model.findOneAndUpdate(filter, data, {
      new: true,
      runValidators: true,
      ...options
    }) as Promise<T | null>;
  }

  async deleteById(id: string): Promise<boolean> {
    const result = await this.model.findByIdAndDelete(id);
    return result !== null;
  }

  async deleteMany(filter: FilterQuery<T>): Promise<number> {
    const result = await this.model.deleteMany(filter);
    return result.deletedCount ?? 0;
  }

  async count(filter: FilterQuery<T> = {}): Promise<number> {
    return this.model.countDocuments(filter);
  }

  async exists(filter: FilterQuery<T>): Promise<boolean> {
    const result = await this.model.exists(filter);
    return result !== null;
  }

  async findOneAndUpdate(
    filter: FilterQuery<T>,
    data: UpdateQuery<T>,
    options: QueryOptions = {}
  ): Promise<T | null> {
    return this.model.findOneAndUpdate(filter, data, {
      new: true,
      runValidators: true,
      ...options
    }) as Promise<T | null>;
  }
}
