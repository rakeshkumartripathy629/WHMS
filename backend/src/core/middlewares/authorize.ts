import type { NextFunction, Response } from 'express';
import { ForbiddenException } from '@core/exceptions/ForbiddenException';
import { UnauthorizedException } from '@core/exceptions/UnauthorizedException';
import type { AuthenticatedRequest } from '@core/interfaces/request.types';
import { ROLES } from '@shared/constants/roles';

export function authorize(...allowedRoles: string[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedException('Authentication required'));
      return;
    }

    if (allowedRoles.includes(ROLES.ADMIN) || allowedRoles.includes(req.user.role)) {
      next();
      return;
    }

    next(new ForbiddenException(`Role '${req.user.role}' is not authorized for this action`));
  };
}
