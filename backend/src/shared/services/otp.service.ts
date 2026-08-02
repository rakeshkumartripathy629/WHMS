import { cacheService } from '@shared/services/redis.service';
import { generateOtp, hashToken } from '@shared/utils/generators';
import { env } from '@config/env';
import { BadRequestException } from '@core/exceptions/BadRequestException';

const OTP_PREFIX = 'otp:';
const TTL_SECONDS = env.security.otpExpiresInMin * 60;
const MAX_ATTEMPTS = 5;

function otpKey(purpose: string, identifier: string): string {
  return `${OTP_PREFIX}${purpose}:${hashToken(identifier.toLowerCase())}`;
}

export interface OtpResult {
  otp: string;
  expiresInSeconds: number;
}

export const otpService = {
  async generate(purpose: string, identifier: string, length = 6): Promise<OtpResult> {
    const otp = generateOtp(length);
    const key = otpKey(purpose, identifier);
    await cacheService.set(key, { otp: hashToken(otp), attempts: 0 }, TTL_SECONDS);
    return { otp, expiresInSeconds: TTL_SECONDS };
  },

  async verify(purpose: string, identifier: string, otp: string): Promise<boolean> {
    const key = otpKey(purpose, identifier);
    const record = await cacheService.get<{ otp: string; attempts: number }>(key);
    if (!record) {
      throw new BadRequestException('OTP has expired, please request a new one');
    }

    if (record.attempts >= MAX_ATTEMPTS) {
      await cacheService.del(key);
      throw new BadRequestException('Too many OTP attempts, please request a new OTP');
    }

    if (hashToken(otp) !== record.otp) {
      await cacheService.set(key, { ...record, attempts: record.attempts + 1 }, TTL_SECONDS);
      throw new BadRequestException('Invalid OTP');
    }

    await cacheService.del(key);
    return true;
  },

  async invalidate(purpose: string, identifier: string): Promise<void> {
    await cacheService.del(otpKey(purpose, identifier));
  }
};
