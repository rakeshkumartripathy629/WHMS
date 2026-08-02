import type { PaginationRequest } from '@core/middlewares/paginate';
import type { PaginationOptions } from '@core/interfaces/request.types';

export interface QueryContext {
  searchFields?: string[];
  filterFields?: Record<string, 'string' | 'number' | 'boolean' | 'date' | 'id'>;
  defaultSort?: Record<string, 1 | -1>;
  defaultSearch?: string;
}

const SEARCH_REGEX_ESCAPE = /[.*+?^${}()|[\]\\]/g;

export function escapeRegex(value: string): string {
  return value.replace(SEARCH_REGEX_ESCAPE, '\\$&');
}

export function buildQueryOptions(req: PaginationRequest, context: QueryContext = {}) {
  const pagination = req.pagination ?? { page: 1, limit: 20, sort: { createdAt: -1 }, skip: 0 };

  const filter: Record<string, unknown> = {};

  const query = req.query as Record<string, string | undefined>;
  const filterFields = context.filterFields ?? {};
  const searchable = context.searchFields ?? [];
  const searchTerm = query.search ?? context.defaultSearch;

  for (const [field, type] of Object.entries(filterFields)) {
    const value = query[field];
    if (value === undefined || value === '') continue;

    switch (type) {
      case 'number': {
        const numeric = Number(value);
        if (Number.isFinite(numeric)) filter[field] = numeric;
        break;
      }
      case 'boolean':
        filter[field] = value === 'true';
        break;
      case 'id':
        if (/^[a-f\d]{24}$/i.test(value)) filter[field] = value;
        break;
      case 'date': {
        const date = new Date(value);
        if (!Number.isNaN(date.getTime())) {
          const start = date;
          const end = new Date(date.getTime() + 86400000);
          filter[field] = { $gte: start, $lt: end };
        }
        break;
      }
      default:
        filter[field] = value;
    }
  }

  if (searchTerm && searchable.length > 0) {
    const regex = new RegExp(escapeRegex(searchTerm), 'i');
    filter.$or = searchable.map((field) => ({ [field]: regex }));
  }

  const sort = pagination.sort ?? context.defaultSort ?? { createdAt: -1 };

  const options: PaginationOptions = {
    page: pagination.page,
    limit: pagination.limit,
    sortBy: Object.keys(sort)[0] ?? 'createdAt',
    sortOrder: sort[Object.keys(sort)[0] ?? 'createdAt'] === 1 ? 'asc' : 'desc',
    search: searchTerm,
    filters: filter
  };

  return {
    filter,
    sort,
    skip: pagination.skip,
    limit: pagination.limit,
    page: pagination.page,
    options
  };
}
