import os from 'node:os';
import path from 'node:path';
import { MarketplaceOperations } from '../../application/marketplaceService';
import type { MarketplaceStore, PasswordHasher } from '../../domain/ports';
import { ScryptPasswordHasher } from '../auth/scryptHasher';
import { SystemClock } from '../memory/FixedClock';
import { InMemoryMarketplaceStore } from '../memory/InMemoryMarketplaceStore';
import { SqliteMarketplaceStore } from './SqliteMarketplaceStore';
import { seedMarketplaceStore } from './seedData';

let cachedOps: MarketplaceOperations | null = null;
const cachedHasher = new ScryptPasswordHasher();

function createStore(): MarketplaceStore {
  const dbPath = process.env.VERCEL
    ? path.join(os.tmpdir(), 'savebite.sqlite')
    : path.join(process.cwd(), 'data', 'savebite.sqlite');

  try {
    return new SqliteMarketplaceStore(dbPath);
  } catch {
    return new InMemoryMarketplaceStore();
  }
}

export function getPasswordHasher(): PasswordHasher {
  return cachedHasher;
}

export function getMarketplaceOperations(): MarketplaceOperations {
  if (!cachedOps) {
    const store = createStore();
    const clock = new SystemClock();
    seedMarketplaceStore(store, clock.now(), cachedHasher);
    cachedOps = new MarketplaceOperations(store, clock);
  }
  return cachedOps;
}
