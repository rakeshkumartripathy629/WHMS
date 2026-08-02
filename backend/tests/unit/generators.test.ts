import { generateReference, generateOtp, generateUniqueToken, hashToken, generatePassword } from '@shared/utils/generators';

describe('generators', () => {
  it('generates a reference with the given prefix', () => {
    const ref = generateReference('PO');
    expect(ref).toMatch(/^PO-[A-Z2-9]{10}$/);
  });

  it('generates unique references', () => {
    const a = generateReference('SO');
    const b = generateReference('SO');
    expect(a).not.toBe(b);
  });

  it('generates a numeric OTP of expected length', () => {
    const otp = generateOtp(6);
    expect(otp).toMatch(/^\d{6}$/);
  });

  it('generates a unique hex token', () => {
    const token = generateUniqueToken(32);
    expect(token).toHaveLength(64);
    expect(hashToken(token)).toHaveLength(64);
  });

  it('generates a password meeting strength rules', () => {
    const password = generatePassword();
    expect(password).toHaveLength(12);
    expect(/[a-zA-Z]/.test(password)).toBe(true);
    expect(/\d/.test(password)).toBe(true);
  });
});
