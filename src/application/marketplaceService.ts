import {
  CO2_KG_PER_KG_FOOD_SAVED,
  assertCanManageVendor,
  cancelReservationAndRestoreLot,
  createSurplusLot,
  donateLotToPartner,
  reserveFromLot,
  syncLotExpiry,
  verifyPickupReservation,
} from '../domain/marketplaceRules';
import type { Clock, MarketplaceStore, PasswordHasher } from '../domain/ports';
import {
  buildExpiryAlert,
  estimateHourlyDemandRate,
  evaluateSellVsDonate,
  scorePersonalizedLot,
} from '../domain/pricingAndForecast';
import {
  fail,
  ok,
  toPublicAccount,
  type CustomerProfile,
  type DomainResult,
  type ExpiryAlert,
  type FeedbackNote,
  type FoodCategory,
  type ForecastAdvice,
  type PickupWindow,
  type PlatformMetrics,
  type PublicAccount,
  type Reservation,
  type SurplusLot,
  type UserAccount,
  type Vendor,
  type VendorCategory,
} from '../domain/types';

export interface EnrichedSurplusLot extends SurplusLot {
  readonly forecast: ForecastAdvice;
  readonly personalScore: number;
}

export interface MarketplaceSnapshot {
  readonly serverTimeIso: string;
  readonly currentAccount: PublicAccount;
  readonly vendors: readonly Vendor[];
  readonly lots: readonly EnrichedSurplusLot[];
  readonly reservations: readonly Reservation[];
  readonly customer: CustomerProfile | null;
  readonly alerts: readonly ExpiryAlert[];
  readonly metrics: PlatformMetrics;
  readonly accounts: readonly PublicAccount[];
  readonly feedback: readonly FeedbackNote[];
}

export type RegisterAccountInput =
  | {
      readonly role: 'Customer';
      readonly name: string;
      readonly email: string;
      readonly password: string;
      readonly preferredCategories: readonly FoodCategory[];
    }
  | {
      readonly role: 'Business';
      readonly name: string;
      readonly email: string;
      readonly password: string;
      readonly vendorName: string;
      readonly vendorCategory: VendorCategory;
      readonly neighborhood: string;
    };

export class MarketplaceOperations {
  constructor(
    private readonly store: MarketplaceStore,
    private readonly clock: Clock,
  ) {}

  registerAccount(
    input: RegisterAccountInput,
    hasher: PasswordHasher,
  ): DomainResult<PublicAccount> {
    const email = input.email.trim().toLowerCase();
    if (this.store.getAccountByEmail(email)) {
      return fail('EMAIL_TAKEN', 'An account with this email already exists.');
    }

    const nowIso = this.clock.now().toISOString();
    const suffix = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const accountId = `acc_${suffix}`;
    const passwordHash = hasher.hash(input.password);

    if (input.role === 'Customer') {
      const customerId = `cust_${suffix}`;
      const profile: CustomerProfile = {
        id: customerId,
        name: input.name.trim(),
        preferredCategories:
          input.preferredCategories.length > 0 ? input.preferredCategories : ['Pastries', 'Meals'],
        maxDistanceKm: 5,
        pointsBalance: 0,
        mealsRescued: 0,
        co2SavedKg: 0,
        ledger: [],
      };
      this.store.saveCustomer(profile);

      const account: UserAccount = {
        id: accountId,
        name: input.name.trim(),
        email,
        passwordHash,
        createdAtIso: nowIso,
        role: 'Customer',
        customerId,
      };
      this.store.saveAccount(account);
      return ok(toPublicAccount(account));
    }

    const vendorId = `vnd_${suffix}`;
    const vendor: Vendor = {
      id: vendorId,
      name: input.vendorName.trim(),
      category: input.vendorCategory,
      neighborhood: input.neighborhood.trim(),
      latitude: 23.03,
      longitude: 72.54,
      avgHourlyDemand: 2.0,
    };
    this.store.saveVendor(vendor);

    const account: UserAccount = {
      id: accountId,
      name: input.name.trim(),
      email,
      passwordHash,
      createdAtIso: nowIso,
      role: 'Business',
      vendorId,
    };
    this.store.saveAccount(account);
    return ok(toPublicAccount(account));
  }

  authenticateAccount(
    emailRaw: string,
    password: string,
    hasher: PasswordHasher,
  ): DomainResult<PublicAccount> {
    const email = emailRaw.trim().toLowerCase();
    const account = this.store.getAccountByEmail(email);
    if (!account || !hasher.verify(password, account.passwordHash)) {
      return fail('INVALID_CREDENTIALS', 'Invalid email or password.');
    }
    return ok(toPublicAccount(account));
  }

  getAccountById(accountId: string): PublicAccount | undefined {
    const account = this.store.getAccountById(accountId);
    return account ? toPublicAccount(account) : undefined;
  }

  getSnapshot(actor: PublicAccount): MarketplaceSnapshot {
    const now = this.clock.now();
    const vendors = this.store.listVendors();
    const vendorMap = new Map(vendors.map(v => [v.id, v]));

    const customer =
      actor.role === 'Customer' ? (this.store.getCustomer(actor.customerId) ?? null) : null;

    const syncedLots = this.store.listLots().map(lot => {
      const synced = syncLotExpiry(lot, now);
      if (synced.state.kind !== lot.state.kind) {
        this.store.saveLot(synced);
      }
      return synced;
    });

    const alerts: ExpiryAlert[] = [];
    const enrichedLots: EnrichedSurplusLot[] = syncedLots.map(lot => {
      const vendor = vendorMap.get(lot.vendorId);
      const history = this.store
        .listSalesHistory(lot.vendorId)
        .filter(h => h.foodCategory === lot.foodCategory);
      const rate = estimateHourlyDemandRate(history, vendor?.avgHourlyDemand ?? 2);
      const forecast = evaluateSellVsDonate(lot, now, rate, history);
      const alert = buildExpiryAlert(lot, now, rate);
      if (alert) {
        alerts.push(alert);
      }
      const personalScore = customer ? scorePersonalizedLot(lot, customer, now) : 0;
      return { ...lot, forecast, personalScore };
    });

    if (actor.role === 'Customer') {
      enrichedLots.sort((a, b) => b.personalScore - a.personalScore);
    }

    const allReservations = this.store.listReservations();
    const lotMap = new Map(syncedLots.map(l => [l.id, l]));

    let totalRevenueRecoveredCents = 0;
    let totalFoodSavedKg = 0;
    let totalMealsRescued = 0;
    for (const res of allReservations) {
      if (res.state.kind === 'Collected' || res.state.kind === 'PendingPickup') {
        totalRevenueRecoveredCents += res.totalPaidCents;
        totalMealsRescued += res.units;
        const lot = lotMap.get(res.lotId);
        totalFoodSavedKg += (lot?.weightKgPerUnit ?? 0.6) * res.units;
      }
    }

    let totalDonatedUnits = 0;
    let activeAvailableLots = 0;
    for (const lot of syncedLots) {
      if (lot.state.kind === 'Available') {
        activeAvailableLots += 1;
      } else if (lot.state.kind === 'Donated') {
        totalDonatedUnits += lot.initialUnits;
        totalFoodSavedKg += lot.weightKgPerUnit * lot.initialUnits;
      }
    }

    const metrics: PlatformMetrics = {
      totalRevenueRecoveredCents,
      totalFoodSavedKg: Number(totalFoodSavedKg.toFixed(1)),
      totalMealsRescued,
      totalDonatedUnits,
      activeAvailableLots,
      co2AvoidedKg: Number((totalFoodSavedKg * CO2_KG_PER_KG_FOOD_SAVED).toFixed(1)),
    };

    const visibleLots =
      actor.role === 'Business'
        ? enrichedLots.filter(l => l.vendorId === actor.vendorId)
        : enrichedLots;

    const visibleAlerts =
      actor.role === 'Business'
        ? alerts.filter(a => a.vendorId === actor.vendorId)
        : alerts;

    const visibleReservations =
      actor.role === 'Customer'
        ? allReservations.filter(r => r.customerId === actor.customerId)
        : actor.role === 'Business'
          ? allReservations.filter(r => r.vendorId === actor.vendorId)
          : allReservations;

    const visibleVendors =
      actor.role === 'Business'
        ? vendors.filter(v => v.id === actor.vendorId)
        : vendors;

    const visibleAccounts =
      actor.role === 'Admin' ? this.store.listAccounts().map(toPublicAccount) : [];

    const feedback = this.store.listFeedback();

    return {
      serverTimeIso: now.toISOString(),
      currentAccount: actor,
      vendors: visibleVendors,
      lots: visibleLots,
      reservations: visibleReservations,
      customer,
      alerts: visibleAlerts,
      metrics,
      accounts: visibleAccounts,
      feedback,
    };
  }

  publishLot(
    actor: PublicAccount,
    input: {
      vendorId?: string;
      title: string;
      description: string;
      foodCategory: FoodCategory;
      weightKgPerUnit: number;
      originalPriceCents: number;
      discountedPriceCents: number;
      initialUnits: number;
      pickupWindow: PickupWindow;
    },
  ): DomainResult<SurplusLot> {
    const targetVendorId =
      actor.role === 'Business' ? actor.vendorId : (input.vendorId ?? '');
    const auth = assertCanManageVendor(actor, targetVendorId);
    if (!auth.ok) return auth;

    const vendor = this.store.getVendor(targetVendorId);
    if (!vendor) {
      return fail('LOT_NOT_AVAILABLE', `Unknown vendor ${targetVendorId}.`);
    }

    const now = this.clock.now();
    const id = `lot_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const result = createSurplusLot({
      id,
      vendor,
      title: input.title,
      description: input.description,
      foodCategory: input.foodCategory,
      weightKgPerUnit: input.weightKgPerUnit,
      originalPriceCents: input.originalPriceCents,
      discountedPriceCents: input.discountedPriceCents,
      initialUnits: input.initialUnits,
      pickupWindow: input.pickupWindow,
      createdAtIso: now.toISOString(),
    });
    if (result.ok) {
      this.store.saveLot(result.value);
    }
    return result;
  }

  applyRecommendedPrice(actor: PublicAccount, lotId: string): DomainResult<SurplusLot> {
    const lot = this.store.getLot(lotId);
    if (!lot) {
      return fail('LOT_NOT_AVAILABLE', 'Surplus lot not found.');
    }
    const auth = assertCanManageVendor(actor, lot.vendorId);
    if (!auth.ok) return auth;

    if (lot.state.kind !== 'Available') {
      return fail('LOT_NOT_AVAILABLE', 'Only Available lots can be repriced.');
    }
    const vendor = this.store.getVendor(lot.vendorId);
    const history = this.store
      .listSalesHistory(lot.vendorId)
      .filter(h => h.foodCategory === lot.foodCategory);
    const rate = estimateHourlyDemandRate(history, vendor?.avgHourlyDemand ?? 2);
    const advice = evaluateSellVsDonate(lot, this.clock.now(), rate, history);
    const updated: SurplusLot = {
      ...lot,
      discountedPriceCents: advice.recommendedPriceCents,
    };
    this.store.saveLot(updated);
    return ok(updated);
  }

  reserveLot(
    actor: PublicAccount,
    input: { lotId: string; units: number },
  ): DomainResult<Reservation> {
    if (actor.role !== 'Customer') {
      return fail('FORBIDDEN', 'Only Customer accounts can reserve surplus lots.');
    }

    const lot = this.store.getLot(input.lotId);
    if (!lot) {
      return fail('LOT_NOT_AVAILABLE', 'Surplus lot not found.');
    }
    const customer = this.store.getCustomer(actor.customerId);
    if (!customer) {
      return fail('LOT_NOT_AVAILABLE', 'Customer profile not found.');
    }

    const reservationId = `res_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const pickupCode = `SB-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

    const result = reserveFromLot({
      lot,
      customer,
      units: input.units,
      reservationId,
      pickupCode,
      now: this.clock.now(),
    });

    if (!result.ok) {
      return result;
    }

    this.store.saveLot(result.value.updatedLot);
    this.store.saveReservation(result.value.reservation);
    return ok(result.value.reservation);
  }

  verifyPickupByCode(
    actor: PublicAccount,
    pickupCode: string,
  ): DomainResult<{ reservation: Reservation; awardedPoints: number }> {
    const reservation = this.store.getReservationByPickupCode(pickupCode.trim().toUpperCase());
    if (!reservation) {
      return fail('RESERVATION_NOT_PENDING', `No reservation found for code ${pickupCode}.`);
    }

    const auth = assertCanManageVendor(actor, reservation.vendorId);
    if (!auth.ok) return auth;

    const lot = this.store.getLot(reservation.lotId);
    const customer = this.store.getCustomer(reservation.customerId);
    if (!lot || !customer) {
      return fail('LOT_NOT_AVAILABLE', 'Associated lot or customer missing.');
    }

    const result = verifyPickupReservation({
      reservation,
      lot,
      customer,
      now: this.clock.now(),
    });
    if (!result.ok) {
      return result;
    }

    this.store.saveReservation(result.value.updatedReservation);
    this.store.saveCustomer(result.value.updatedCustomer);
    return ok({
      reservation: result.value.updatedReservation,
      awardedPoints: result.value.awardedPoints,
    });
  }

  cancelReservation(actor: PublicAccount, reservationId: string): DomainResult<Reservation> {
    const reservation = this.store.getReservation(reservationId);
    if (!reservation) {
      return fail('RESERVATION_NOT_PENDING', 'Reservation not found.');
    }

    if (actor.role === 'Customer' && reservation.customerId !== actor.customerId) {
      return fail('FORBIDDEN', 'You can only cancel your own reservations.');
    }
    if (actor.role === 'Business') {
      return fail('FORBIDDEN', 'Business accounts cannot cancel customer reservations.');
    }

    const lot = this.store.getLot(reservation.lotId);
    if (!lot) {
      return fail('LOT_NOT_AVAILABLE', 'Associated lot not found.');
    }
    const result = cancelReservationAndRestoreLot({
      reservation,
      lot,
      now: this.clock.now(),
    });
    if (!result.ok) {
      return result;
    }
    this.store.saveLot(result.value.updatedLot);
    this.store.saveReservation(result.value.updatedReservation);
    return ok(result.value.updatedReservation);
  }

  donateLot(actor: PublicAccount, lotId: string, ngoName: string): DomainResult<SurplusLot> {
    const lot = this.store.getLot(lotId);
    if (!lot) {
      return fail('LOT_NOT_AVAILABLE', 'Surplus lot not found.');
    }
    const auth = assertCanManageVendor(actor, lot.vendorId);
    if (!auth.ok) return auth;

    const result = donateLotToPartner({ lot, ngoName, now: this.clock.now() });
    if (result.ok) {
      this.store.saveLot(result.value);
    }
    return result;
  }

  submitFeedback(actor: PublicAccount, rating: number, comment: string): DomainResult<FeedbackNote> {
    const note: FeedbackNote = {
      id: `fb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      accountId: actor.id,
      authorName: actor.name,
      authorRole: actor.role,
      rating: Math.min(5, Math.max(1, Math.round(rating))),
      comment: comment.trim(),
      createdAtIso: this.clock.now().toISOString(),
    };
    this.store.saveFeedback(note);
    return ok(note);
  }
}
