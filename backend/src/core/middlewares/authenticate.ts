import type { NextFunction, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '@config/env';
import { Logger } from '@config/logger';
import { UnauthorizedException } from '@core/exceptions/UnauthorizedException';
import { tokenDenylist } from '@shared/services/tokenDenylist.service';
import type { AuthUser, AuthenticatedRequest } from '@core/interfaces/request.types';

interface AccessTokenPayload {
  sub: string;
  email: string;
  role: string;
  warehouseId?: string | null;
  name?: string;
  sessionId: string;
  jti: string;
  type: 'access';
  iat: number;
  exp: number;
}

export async function authenticate(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw new UnauthorizedException('Access token is required');
    }

    const token = header.slice(7);
    const payload = jwt.verify(token, env.jwt.accessSecret, {
      issuer: env.jwt.issuer,
      audience: env.jwt.audience
    }) as AccessTokenPayload;

    if (payload.type !== 'access') {
      throw new UnauthorizedException('Invalid token type');
    }

    if (payload.jti) {
      try {
        const denylisted = await tokenDenylist.isDenylisted(payload.jti);
        if (denylisted) {
          throw new UnauthorizedException('Token has been revoked', 'TOKEN_REVOKED');
        }
      } catch (error) {
        if (error instanceof UnauthorizedException) throw error;
        Logger.warn('Token denylist check failed, allowing request', error);
      }
    }

    const user: AuthUser = {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
      warehouseId: payload.warehouseId ?? null,
      name: payload.name,
      sessionId: payload.sessionId,
      jti: payload.jti,
      exp: payload.exp
    };

    req.user = user;
    next();
  } catch (error) {
    if (error instanceof UnauthorizedException) {
      next(error);
      return;
    }
    next(new UnauthorizedException('Invalid or expired access token', 'INVALID_TOKEN'));
  }
}
