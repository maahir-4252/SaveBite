import { NextResponse } from 'next/server';
import { requireAuthenticatedAccount } from '@/adapters/http/authGuard';
import { getMarketplaceOperations } from '@/adapters/sqlite/runtime';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireAuthenticatedAccount();
  if (!auth.ok) return auth.response;

  const ops = getMarketplaceOperations();
  return NextResponse.json(ops.getSnapshot(auth.account));
}
