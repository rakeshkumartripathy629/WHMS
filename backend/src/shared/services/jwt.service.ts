import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { env } from '@config/env';
import { UnauthorizedException } from '@core/exceptions/UnauthorizedException';

export interface AccessTokenClaims {
  sub: string;
  email: string;
  role: string;
  name?: string;
  warehouseId?: string | null;
  sessionId: string;
  jti: string;
  type: 'access';
}

export interface RefreshTokenClaims {
  sub: string;
  sessionId: string;
  type: 'refresh';
}

const baseOptions: jwt.SignOptions = {
  issuer: env.jwt.issuer,
  audience: env.jwt.audience
};

export const jwtService = {
  signAccessToken(claims: Omit<AccessTokenClaims, 'type' | 'jti'>): string {
    return jwt.sign(
      { ...claims, type: 'access', jti: randomUUID() },
      env.jwt.accessSecret,
      {
        ...baseOptions,
        expiresIn: env.jwt.accessExpiresIn as jwt.SignOptions['expiresIn']
      }
    );
  },

  signRefreshToken(claims: Omit<RefreshTokenClaims, 'type'>): string {
    return jwt.sign({ ...claims, type: 'refresh' }, env.jwt.refreshSecret, {
      ...baseOptions,
      expiresIn: env.jwt.refreshExpiresIn as jwt.SignOptions['expiresIn']
    });
  },

  verifyAccessToken(token: string): AccessTokenClaims {
    try {
      const payload = jwt.verify(token, env.jwt.accessSecret, {
        issuer: env.jwt.issuer,
        audience: env.jwt.audience
      }) as AccessTokenClaims;
      if (payload.type !== 'access') {
        throw new UnauthorizedException('Invalid token type');
      }
      return payload;
    } catch {
      throw new UnauthorizedException('Invalid or expired access token', 'INVALID_TOKEN');
    }
  },

  verifyRefreshToken(token: string): RefreshTokenClaims {
    try {
      const payload = jwt.verify(token, env.jwt.refreshSecret, {
        issuer: env.jwt.issuer,
        audience: env.jwt.audience
      }) as RefreshTokenClaims;
      if (payload.type !== 'refresh') {
        throw new UnauthorizedException('Invalid token type');
      }
      return payload;
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token', 'INVALID_REFRESH_TOKEN');
    }
  }
};
