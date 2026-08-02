import type { PaginationMeta, PaginatedResult } from '@core/interfaces/request.types';

export interface PaginateArgs<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export function buildPaginationMeta(total: number, page: number, limit: number): PaginationMeta {
  const totalPages = limit > 0 ? Math.ceil(total / limit) : 0;
  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1
  };
}

export function paginateResult<T>(args: PaginateArgs<T>): PaginatedResult<T> {
  const { items, total, page, limit } = args;
  const totalPages = Math.ceil(total / limit);
  return {
    items,
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1
  };
}

export function toPaginationMeta(total: number, page: number, limit: number): PaginationMeta {
  return buildPaginationMeta(total, page, limit);
}
