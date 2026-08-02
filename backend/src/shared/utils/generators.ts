import { customAlphabet } from 'nanoid';
import crypto from 'node:crypto';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const defaultNanoId = customAlphabet(ALPHABET, 10);

export function generateReference(prefix: string): string {
  return `${prefix}-${defaultNanoId()}`;
}

export function generateSku(): string {
  return `SKU-${customAlphabet('ABCDEFGHJKLMNPQRSTUVWXYZ0123456789', 12)()}`;
}

export function generateBarcode(): string {
  return `SWMS${customAlphabet('0123456789', 12)()}`;
}

export function generateUniqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

export function generateOtp(length = 6): string {
  const digits = crypto.randomInt(0, Math.pow(10, length));
  return digits.toString().padStart(length, '0');
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generatePassword(): string {
  const letters = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
  const digits = '23456789';
  const symbols = '!@#$%';
  const all = letters + digits + symbols;

  const bytes = crypto.randomBytes(12);
  const parts: string[] = [
    letters[bytes[0]! % letters.length]!,
    digits[bytes[1]! % digits.length]!
  ];
  for (let i = 2; i < 12; i += 1) {
    parts.push(all[bytes[i]! % all.length]!);
  }

  for (let i = parts.length - 1; i > 0; i -= 1) {
    const j = bytes[(12 + i) % bytes.length]! % (i + 1);
    [parts[i], parts[j]] = [parts[j]!, parts[i]!];
  }

  return parts.join('');
}
