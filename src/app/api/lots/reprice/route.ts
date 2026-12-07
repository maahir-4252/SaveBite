import { requireAuthenticatedAccount } from '@/adapters/http/authGuard';
import { fromDomainResult, parseJsonBody } from '@/adapters/http/respond';
import { getMarketplaceOperations } from '@/adapters/sqlite/runtime';
import { lotIdInputSchema } from '@/adapters/zod/parsers';

export async function POST(request: Request) {
  const auth = await requireAuthenticatedAccount();
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request, lotIdInputSchema);
  if (!parsed.ok) return parsed.response;

  const ops = getMarketplaceOperations();
  return fromDomainResult(ops.applyRecommendedPrice(auth.account, parsed.data.lotId));
}
