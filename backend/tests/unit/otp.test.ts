import { otpService } from '@shared/services/otp.service';
import { cacheService } from '@shared/services/redis.service';
import { BadRequestException } from '@core/exceptions/BadRequestException';

jest.mock('@shared/services/redis.service', () => {
  const store = new Map<string, { value: string; ttl: number }>();
  return {
    cacheService: {
      __store: store,
      async get<T>(key: string): Promise<T | null> {
        const entry = store.get(key);
        if (!entry) return null;
        if (Date.now() > entry.ttl) {
          store.delete(key);
          return null;
        }
        return JSON.parse(entry.value) as T;
      },
      async set(key: string, value: unknown, ttl: number): Promise<void> {
        store.set(key, { value: JSON.stringify(value), ttl: Date.now() + ttl * 1000 });
      },
      async del(...keys: string[]): Promise<number> {
        let count = 0;
        keys.forEach((k) => {
          if (store.delete(k)) count += 1;
        });
        return count;
      }
    }
  };
});

const store = (
  cacheService as unknown as { __store: Map<string, { value: string; ttl: number }> }
).__store;

describe('otpService', () => {
  beforeEach(() => {
    store.clear();
  });

  it('verifies a generated OTP', async () => {
    const { otp } = await otpService.generate('LOGIN', 'user@example.com');
    await expect(otpService.verify('LOGIN', 'user@example.com', otp)).resolves.toBe(true);
  });

  it('rejects an invalid OTP', async () => {
    await otpService.generate('LOGIN', 'user@example.com');
    await expect(otpService.verify('LOGIN', 'user@example.com', '000000')).rejects.toThrow(
      BadRequestException
    );
  });

  it('rejects an expired OTP', async () => {
    const { otp } = await otpService.generate('LOGIN', 'user@example.com');
    store.clear();
    await expect(otpService.verify('LOGIN', 'user@example.com', otp)).rejects.toThrow(
      BadRequestException
    );
  });

  it('locks after too many failed attempts', async () => {
    const { otp } = await otpService.generate('LOGIN', 'user@example.com');
    for (let i = 0; i < 5; i += 1) {
      await expect(otpService.verify('LOGIN', 'user@example.com', '000000')).rejects.toThrow();
    }
    await expect(otpService.verify('LOGIN', 'user@example.com', otp)).rejects.toThrow(
      BadRequestException
    );
  });
});
