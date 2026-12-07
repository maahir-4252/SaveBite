import { describe, expect, it } from 'vitest';
import { ScryptPasswordHasher } from '@/adapters/auth/scryptHasher';
import { createSessionToken, verifySessionToken } from '@/adapters/auth/sessionToken';
import { FixedClock } from '@/adapters/memory/FixedClock';
import { InMemoryMarketplaceStore } from '@/adapters/memory/InMemoryMarketplaceStore';
import { PlainTestHasher } from '@/adapters/memory/PlainTestHasher';
import { seedMarketplaceStore } from '@/adapters/sqlite/seedData';
import { SqliteMarketplaceStore } from '@/adapters/sqlite/SqliteMarketplaceStore';
import { MarketplaceOperations } from '@/application/marketplaceService';
import { buildExpiryAlert, evaluateSellVsDonate } from '@/domain/pricingAndForecast';

describe('Rule 3: Dynamic Pricing, Sell-vs-Donate & Expiry Alerts', () => {
  it('recommends DonateToPartner and emits Urgent alert when <= 1.25h remain with high stock', () => {
    const clock = new FixedClock('2026-12-06T18:00:00.000Z');
    const store = new InMemoryMarketplaceStore();
    seedMarketplaceStore(store, clock.now(), new PlainTestHasher());

    clock.advanceMinutes(10);
    const lot = store.getLot('lot_sourdough');
    if (!lot) throw new Error('Expected seeded lot_sourdough');

    const advice = evaluateSellVsDonate(lot, clock.now(), 2.0, store.listSalesHistory(lot.vendorId));
    const alert = buildExpiryAlert(lot, clock.now(), 2.0);

    expect(advice.action).toBe('DonateToPartner');
    expect(advice.recommendedDiscountPercent).toBeGreaterThanOrEqual(60);
    expect(alert).not.toBeNull();
    expect(alert?.severity).toBe('Urgent');
  });

  it('recommends FlashMarkdown and emits Warning alert when ~2.4h remain', () => {
    const clock = new FixedClock('2026-12-06T18:00:00.000Z');
    const store = new InMemoryMarketplaceStore();
    seedMarketplaceStore(store, clock.now(), new PlainTestHasher());

    const lot = store.getLot('lot_biryani');
    if (!lot) throw new Error('Expected seeded lot_biryani');

    const advice = evaluateSellVsDonate(lot, clock.now(), 2.0, store.listSalesHistory(lot.vendorId));
    const alert = buildExpiryAlert(lot, clock.now(), 2.0);

    expect(advice.action).toBe('FlashMarkdown');
    expect(alert?.severity).toBe('Warning');
  });
});

describe('User Accounts, Role-Based Access Control & End-to-End Flows', () => {
  it('registers Customer & Business accounts, rejects duplicate emails, and verifies credentials', () => {
    const clock = new FixedClock('2026-12-06T18:00:00.000Z');
    const store = new InMemoryMarketplaceStore();
    const hasher = new PlainTestHasher();
    const ops = new MarketplaceOperations(store, clock);

    const cust = ops.registerAccount(
      {
        role: 'Customer',
        name: 'Diya Verma',
        email: 'diya@example.com',
        password: 'password123',
        preferredCategories: ['Meals'],
      },
      hasher,
    );
    const dup = ops.registerAccount(
      {
        role: 'Customer',
        name: 'Diya Again',
        email: 'DIYA@example.com',
        password: 'password123',
        preferredCategories: ['Meals'],
      },
      hasher,
    );
    const authOk = ops.authenticateAccount('diya@example.com', 'password123', hasher);
    const authBad = ops.authenticateAccount('diya@example.com', 'wrongpass', hasher);

    expect(cust.ok).toBe(true);
    expect(dup.ok).toBe(false);
    if (!dup.ok) expect(dup.error.code).toBe('EMAIL_TAKEN');
    expect(authOk.ok).toBe(true);
    expect(authBad.ok).toBe(false);
    if (!authBad.ok) expect(authBad.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('blocks a Business account from modifying or verifying another vendor lot', () => {
    const clock = new FixedClock('2026-12-06T18:00:00.000Z');
    const store = new InMemoryMarketplaceStore();
    const hasher = new PlainTestHasher();
    seedMarketplaceStore(store, clock.now(), hasher);
    const ops = new MarketplaceOperations(store, clock);

    const saffronAuth = ops.authenticateAccount('saffron@savebite.local', 'savebite123', hasher);
    if (!saffronAuth.ok) throw new Error('Expected saffron login');

    // lot_sourdough belongs to vnd_hearth, not vnd_saffron
    const repriceOther = ops.applyRecommendedPrice(saffronAuth.value, 'lot_sourdough');
    const donateOther = ops.donateLot(saffronAuth.value, 'lot_sourdough', 'City Pantry');
    const verifyOther = ops.verifyPickupByCode(saffronAuth.value, 'SB-7492');
    const reserveAsBiz = ops.reserveLot(saffronAuth.value, { lotId: 'lot_biryani', units: 1 });

    expect(repriceOther.ok).toBe(false);
    expect(donateOther.ok).toBe(false);
    expect(verifyOther.ok).toBe(false);
    expect(reserveAsBiz.ok).toBe(false);
    if (!repriceOther.ok) expect(repriceOther.error.code).toBe('FORBIDDEN');
    if (!verifyOther.ok) expect(verifyOther.error.code).toBe('FORBIDDEN');
    if (!reserveAsBiz.ok) expect(reserveAsBiz.error.code).toBe('FORBIDDEN');
  });

  it('completes Customer reserve -> Business QR verify -> Loyalty & Feedback persistence', () => {
    const clock = new FixedClock('2026-12-06T18:00:00.000Z');
    const store = new InMemoryMarketplaceStore();
    const hasher = new PlainTestHasher();
    seedMarketplaceStore(store, clock.now(), hasher);
    const ops = new MarketplaceOperations(store, clock);

    const custAuth = ops.authenticateAccount('maya@savebite.local', 'savebite123', hasher);
    const bizAuth = ops.authenticateAccount('hearth@savebite.local', 'savebite123', hasher);
    if (!custAuth.ok || !bizAuth.ok) throw new Error('Expected demo logins');

    const verified = ops.verifyPickupByCode(bizAuth.value, 'SB-7492');
    const fb = ops.submitFeedback(custAuth.value, 5, 'Fast pickup at counter.');
    const custSnap = ops.getSnapshot(custAuth.value);

    expect(verified.ok).toBe(true);
    expect(fb.ok).toBe(true);
    expect(custSnap.customer?.mealsRescued).toBe(4);
    expect(custSnap.customer?.pointsBalance).toBe(300); // 185 seeded + 9*10 + 25 = 300
    expect(custSnap.feedback.some(f => f.comment === 'Fast pickup at counter.')).toBe(true);
  });

  it('persists and reloads full domain entities via SqliteMarketplaceStore (:memory:) & crypto auth', () => {
    const clock = new FixedClock('2026-12-06T18:00:00.000Z');
    const sqliteStore = new SqliteMarketplaceStore(':memory:');
    const scrypt = new ScryptPasswordHasher();
    seedMarketplaceStore(sqliteStore, clock.now(), scrypt);
    const ops = new MarketplaceOperations(sqliteStore, clock);

    const custAuth = ops.authenticateAccount('maya@savebite.local', 'savebite123', scrypt);
    expect(custAuth.ok).toBe(true);
    if (!custAuth.ok) return;

    const token = createSessionToken(custAuth.value.id, clock.now().getTime());
    expect(verifySessionToken(token, clock.now().getTime())).toBe(custAuth.value.id);
    expect(verifySessionToken(`${token}tampered`, clock.now().getTime())).toBeNull();

    const reserved = ops.reserveLot(custAuth.value, {
      lotId: 'lot_espresso_sandwiches',
      units: 2,
    });
    expect(reserved.ok).toBe(true);
    if (!reserved.ok) return;

    const reloadedRes = sqliteStore.getReservation(reserved.value.id);
    const reloadedLot = sqliteStore.getLot('lot_espresso_sandwiches');
    expect(reloadedRes?.totalPaidCents).toBe(1440);
    expect(reloadedRes?.state.kind).toBe('PendingPickup');
    expect(reloadedLot?.state).toEqual({ kind: 'Available', remainingUnits: 3 });
  });
});
