import bcrypt from 'bcryptjs';
import { env } from '@config/env';

export const passwordService = {
  async hash(password: string): Promise<string> {
    return bcrypt.hash(password, env.security.bcryptRounds);
  },

  async compare(plainPassword: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(plainPassword, hashedPassword);
  },

  validateStrength(password: string): { valid: boolean; message?: string } {
    if (password.length < env.security.passwordMinLength) {
      return {
        valid: false,
        message: `Password must be at least ${env.security.passwordMinLength} characters`
      };
    }
    if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
      return { valid: false, message: 'Password must contain letters and numbers' };
    }
    return { valid: true };
  }
};
