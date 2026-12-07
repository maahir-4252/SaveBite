import crypto from 'node:crypto';

export const SESSION_COOKIE_NAME = 'savebite_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function getSecret(): string {
  return process.env.SESSION_SECRET || 'savebite-dev-session-secret-change-in-prod';
}

function signPayload(encodedPayload: string): string {
  return crypto
    .createHmac('sha256', getSecret())
    .update(encodedPayload)
    .digest('base64url');
}

export function createSessionToken(accountId: string, nowMs = Date.now()): string {
  const payload = JSON.stringify({ accountId, exp: nowMs + SESSION_TTL_MS });
  const encoded = Buffer.from(payload, 'utf8').toString('base64url');
  return `${encoded}.${signPayload(encoded)}`;
}

export function verifySessionToken(token: string | undefined, nowMs = Date.now()): string | null {
  if (!token) return null;
  const parts = token.split('.');
  const encoded = parts[0];
  const sig = parts[1];
  if (!encoded || !sig) return null;

  const expectedSig = signPayload(encoded);
  const actualBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      accountId?: unknown;
      exp?: unknown;
    };
    if (
      typeof parsed.accountId !== 'string' ||
      typeof parsed.exp !== 'number' ||
      nowMs > parsed.exp
    ) {
      return null;
    }
    return parsed.accountId;
  } catch {
    return null;
  }
}
