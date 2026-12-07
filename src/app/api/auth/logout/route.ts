import { NextResponse } from 'next/server';
import { clearSessionCookie } from '@/adapters/http/authGuard';

export async function POST() {
  return clearSessionCookie(NextResponse.json({ ok: true }));
}
