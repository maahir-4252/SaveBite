import { getSessionAccount } from '@/adapters/http/authGuard';
import { getMarketplaceOperations } from '@/adapters/sqlite/runtime';
import { SaveBiteApp } from '@/components/SaveBiteApp';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const account = await getSessionAccount();
  const initialSnapshot = account ? getMarketplaceOperations().getSnapshot(account) : null;
  return <SaveBiteApp initialSnapshot={initialSnapshot} />;
}
