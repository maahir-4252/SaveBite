import type { PasswordHasher } from '../../domain/ports';

export class PlainTestHasher implements PasswordHasher {
  hash(plain: string): string {
    return `test:${plain}`;
  }

  verify(plain: string, storedHash: string): boolean {
    return storedHash === `test:${plain}`;
  }
}
