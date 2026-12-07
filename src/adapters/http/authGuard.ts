import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import type { PublicAccount } from '../../domain/types';
import { SESSION_COOKIE_NAME, createSessionToken, verifySessionToken } from '../auth/sessionToken';
import { getMarketplaceOperations } from '../sqlite/runtime';

export async function getSessionAccount(): Promise<PublicAccount | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const accountId = verifySessionToken(token);
  if (!accountId) {
    return null;
  }
  return getMarketplaceOperations().getAccountById(accountId) ?? null;
}

export async function requireAuthenticatedAccount(): Promise<
  { ok: true; account: PublicAccount } | { ok: false; response: NextResponse }
> {
  const account = await getSessionAccount();
  if (!account) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Authentication required.' }, { status: 401 }),
    };
  }
  return { ok: true, account };
}

export function attachSessionCookie(response: NextResponse, accountId: string): NextResponse {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: createSessionToken(accountId),
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.VERCEL === '1',
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  });
  return response;
}

export function clearSessionCookie(response: NextResponse): NextResponse {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return response;
}
