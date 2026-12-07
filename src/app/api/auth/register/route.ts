import { attachSessionCookie } from '@/adapters/http/authGuard';
import { fromDomainResult, parseJsonBody } from '@/adapters/http/respond';
import { getMarketplaceOperations, getPasswordHasher } from '@/adapters/sqlite/runtime';
import { registerInputSchema } from '@/adapters/zod/parsers';

export async function POST(request: Request) {
  const parsed = await parseJsonBody(request, registerInputSchema);
  if (!parsed.ok) return parsed.response;

  const ops = getMarketplaceOperations();
  const result = ops.registerAccount(parsed.data, getPasswordHasher());
  const response = fromDomainResult(result, 201);
  if (result.ok) {
    attachSessionCookie(response, result.value.id);
  }
  return response;
}
