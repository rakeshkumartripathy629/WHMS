import { passwordService } from '@shared/services/password.service';

describe('passwordService', () => {
  it('hashes and verifies a password', async () => {
    const hash = await passwordService.hash('StrongPass123');
    expect(hash).not.toBe('StrongPass123');
    expect(await passwordService.compare('StrongPass123', hash)).toBe(true);
  });

  it('rejects an incorrect password', async () => {
    const hash = await passwordService.hash('StrongPass123');
    expect(await passwordService.compare('WrongPass123', hash)).toBe(false);
  });

  it('generates distinct hashes for the same password', async () => {
    const a = await passwordService.hash('StrongPass123');
    const b = await passwordService.hash('StrongPass123');
    expect(a).not.toBe(b);
  });

  it('rejects weak passwords', () => {
    expect(passwordService.validateStrength('short').valid).toBe(false);
    expect(passwordService.validateStrength('noDigitsHere').valid).toBe(false);
    expect(passwordService.validateStrength('NoLetters').valid).toBe(false);
    expect(passwordService.validateStrength('12345678').valid).toBe(false);
  });

  it('accepts a strong password', () => {
    const result = passwordService.validateStrength('StrongPass123');
    expect(result.valid).toBe(true);
  });
});
