import type { NextFunction, Request, Response } from 'express';

const MAX_LIMIT = 100;
const DEFAULT_LIMIT = 20;

export interface PaginationRequest extends Request {
  pagination?: {
    page: number;
    limit: number;
    sort: Record<string, 1 | -1>;
    skip: number;
  };
}

export function paginate(req: PaginationRequest, _res: Response, next: NextFunction): void {
  const rawPage = Number(req.query.page);
  const rawLimit = Number(req.query.limit);
  const sortBy = (req.query.sortBy as string) ?? 'createdAt';
  const sortOrder = (req.query.sortOrder as string) === 'asc' ? 1 : -1;

  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit =
    Number.isInteger(rawLimit) && rawLimit > 0
      ? Math.min(rawLimit, MAX_LIMIT)
      : DEFAULT_LIMIT;

  req.pagination = {
    page,
    limit,
    sort: { [sortBy]: sortOrder },
    skip: (page - 1) * limit
  };

  next();
}
