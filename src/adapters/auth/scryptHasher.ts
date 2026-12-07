import crypto from 'node:crypto';
import type { PasswordHasher } from '../../domain/ports';

export class ScryptPasswordHasher implements PasswordHasher {
  hash(plain: string): string {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(plain, salt, 32).toString('hex');
    return `${salt}:${derived}`;
  }

  verify(plain: string, storedHash: string): boolean {
    const parts = storedHash.split(':');
    const salt = parts[0];
    const expectedHex = parts[1];
    if (!salt || !expectedHex) {
      return false;
    }
    const actual = crypto.scryptSync(plain, salt, 32);
    const expected = Buffer.from(expectedHex, 'hex');
    if (actual.length !== expected.length) {
      return false;
    }
    return crypto.timingSafeEqual(actual, expected);
  }
}
