import type { Request, Response, NextFunction } from 'express';
import type { FilterQuery, QueryOptions, UpdateQuery, PopulateOptions } from 'mongoose';

export interface PaginationOptions {
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
  search?: string;
  filters: Record<string, unknown>;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface AuthUser {
  id: string;
  email: string;
  role: string;
  warehouseId?: string | null;
  name?: string;
  sessionId?: string;
  jti?: string;
  exp?: number;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
  requestId?: string;
}

export type AsyncRequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<unknown>;

export interface IRepository<T> {
  create(data: Partial<T>): Promise<T>;
  createMany(data: Array<Partial<T>>): Promise<T[]>;
  findById(id: string, populate?: PopulateOptions[]): Promise<T | null>;
  findOne(filter: FilterQuery<T>, populate?: PopulateOptions[]): Promise<T | null>;
  find(
    filter: FilterQuery<T>,
    options?: { sort?: Record<string, 1 | -1>; limit?: number; skip?: number }
  ): Promise<T[]>;
  updateById(id: string, data: UpdateQuery<T>, options?: QueryOptions): Promise<T | null>;
  updateOne(
    filter: FilterQuery<T>,
    data: UpdateQuery<T>,
    options?: QueryOptions
  ): Promise<T | null>;
  deleteById(id: string): Promise<boolean>;
  deleteMany(filter: FilterQuery<T>): Promise<number>;
  count(filter: FilterQuery<T>): Promise<number>;
  exists(filter: FilterQuery<T>): Promise<boolean>;
  findOneAndUpdate(
    filter: FilterQuery<T>,
    data: UpdateQuery<T>,
    options?: QueryOptions
  ): Promise<T | null>;
}
