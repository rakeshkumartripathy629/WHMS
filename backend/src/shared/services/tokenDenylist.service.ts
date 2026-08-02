import { cacheService } from '@shared/services/redis.service';

const PREFIX = 'jwt-denylist:';

export const tokenDenylist = {
  async add(jti: string, ttlSeconds: number): Promise<void> {
    await cacheService.set(`${PREFIX}${jti}`, { revokedAt: Date.now() }, ttlSeconds);
  },

  async isDenylisted(jti: string): Promise<boolean> {
    if (!jti) return false;
    const record = await cacheService.get<{ revokedAt: number }>(`${PREFIX}${jti}`);
    return record !== null;
  }
};
