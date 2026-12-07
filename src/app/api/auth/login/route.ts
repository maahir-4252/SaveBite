import { attachSessionCookie } from '@/adapters/http/authGuard';
import { fromDomainResult, parseJsonBody } from '@/adapters/http/respond';
import { getMarketplaceOperations, getPasswordHasher } from '@/adapters/sqlite/runtime';
import { loginInputSchema } from '@/adapters/zod/parsers';

export async function POST(request: Request) {
  const parsed = await parseJsonBody(request, loginInputSchema);
  if (!parsed.ok) return parsed.response;

  const ops = getMarketplaceOperations();
  const result = ops.authenticateAccount(
    parsed.data.email,
    parsed.data.password,
    getPasswordHasher(),
  );
  const response = fromDomainResult(result);
  if (result.ok) {
    attachSessionCookie(response, result.value.id);
  }
  return response;
}
