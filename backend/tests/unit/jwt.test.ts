import { jwtService } from '@shared/services/jwt.service';
import { UnauthorizedException } from '@core/exceptions/UnauthorizedException';

describe('jwtService', () => {
  const user = {
    sub: '507f1f77bcf86cd799439011',
    email: 'user@example.com',
    role: 'OPERATOR',
    name: 'Test User',
    warehouseId: null,
    sessionId: 'sess-1'
  };

  it('signs an access token containing expected claims', () => {
    const token = jwtService.signAccessToken(user);
    const payload = jwtService.verifyAccessToken(token);
    expect(payload.sub).toBe(user.sub);
    expect(payload.role).toBe('OPERATOR');
    expect(payload.type).toBe('access');
    expect(payload.jti).toBeDefined();
    expect(payload.sessionId).toBe('sess-1');
  });

  it('signs a refresh token and verifies it', () => {
    const token = jwtService.signRefreshToken({ sub: user.sub, sessionId: user.sessionId });
    const payload = jwtService.verifyRefreshToken(token);
    expect(payload.type).toBe('refresh');
    expect(payload.sub).toBe(user.sub);
  });

  it('rejects an access token used as a refresh token', () => {
    const access = jwtService.signAccessToken(user);
    expect(() => jwtService.verifyRefreshToken(access)).toThrow(UnauthorizedException);
  });

  it('rejects a tampered access token', () => {
    const token = jwtService.signAccessToken(user);
    const [header, payload, signature] = token.split('.');
    const tampered = [header, payload, Buffer.from('evil').toString('base64url')].join('.');
    expect(() => jwtService.verifyAccessToken(tampered)).toThrow(UnauthorizedException);
    void signature;
  });

  it('produces unique jti for each access token', () => {
    const a = jwtService.verifyAccessToken(jwtService.signAccessToken(user));
    const b = jwtService.verifyAccessToken(jwtService.signAccessToken(user));
    expect(a.jti).not.toBe(b.jti);
  });
});
