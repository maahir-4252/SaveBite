import { describe, expect, it } from 'vitest';
import {
  cancelReservationAndRestoreLot,
  createPickupWindow,
  createSurplusLot,
  donateLotToPartner,
  reserveFromLot,
  verifyPickupReservation,
} from '@/domain/marketplaceRules';
import type { CustomerProfile, Vendor } from '@/domain/types';

const sampleVendor: Vendor = {
  id: 'vnd_test',
  name: 'Morning Loaf Bakery',
  category: 'Bakery',
  neighborhood: 'Navrangpura',
  latitude: 23.03,
  longitude: 72.56,
  avgHourlyDemand: 2,
};

const sampleCustomer: CustomerProfile = {
  id: 'cust_test',
  name: 'Aarav Shah',
  preferredCategories: ['Pastries'],
  maxDistanceKm: 5,
  pointsBalance: 100,
  mealsRescued: 1,
  co2SavedKg: 1.5,
  ledger: [],
};

function makeWindow() {
  const res = createPickupWindow(
    '2026-12-06T18:00:00.000Z',
    '2026-12-06T20:00:00.000Z',
    '2026-12-06T21:00:00.000Z',
  );
  if (!res.ok) throw new Error('Expected valid pickup window');
  return res.value;
}

function makeLot(id: string, initialUnits = 4, discountedPriceCents = 500) {
  const res = createSurplusLot({
    id,
    vendor: sampleVendor,
    title: 'Artisan Box',
    description: 'Assorted fresh loaves and pastries',
    foodCategory: 'Pastries',
    weightKgPerUnit: 1.0,
    originalPriceCents: 1000,
    discountedPriceCents,
    initialUnits,
    pickupWindow: makeWindow(),
    createdAtIso: '2026-12-06T17:30:00.000Z',
  });
  if (!res.ok) throw new Error('Expected valid surplus lot');
  return res.value;
}

describe('Rule 1: Valid Pickup Window & Discounted Price Bounds', () => {
  it('rejects a pickup window where start is not before end', () => {
    const result = createPickupWindow(
      '2026-12-06T20:00:00.000Z',
      '2026-12-06T20:00:00.000Z',
      '2026-12-06T21:00:00.000Z',
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('INVALID_PICKUP_WINDOW');
    }
  });

  it('rejects a pickup window where end exceeds expiry', () => {
    const result = createPickupWindow(
      '2026-12-06T18:00:00.000Z',
      '2026-12-06T21:30:00.000Z',
      '2026-12-06T21:00:00.000Z',
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('INVALID_PICKUP_WINDOW');
    }
  });

  it('rejects discounts below 10% or above 85%', () => {
    const window = makeWindow();

    const tooSmall = createSurplusLot({
      id: 'lot_low_disc',
      vendor: sampleVendor,
      title: 'Brioche Pack',
      description: 'Fresh brioche',
      foodCategory: 'Pastries',
      weightKgPerUnit: 0.8,
      originalPriceCents: 1000,
      discountedPriceCents: 950,
      initialUnits: 4,
      pickupWindow: window,
      createdAtIso: '2026-12-06T17:30:00.000Z',
    });

    const tooDeep = createSurplusLot({
      id: 'lot_high_disc',
      vendor: sampleVendor,
      title: 'Brioche Pack',
      description: 'Fresh brioche',
      foodCategory: 'Pastries',
      weightKgPerUnit: 0.8,
      originalPriceCents: 1000,
      discountedPriceCents: 100,
      initialUnits: 4,
      pickupWindow: window,
      createdAtIso: '2026-12-06T17:30:00.000Z',
    });

    expect(tooSmall.ok).toBe(false);
    expect(tooDeep.ok).toBe(false);
    if (!tooSmall.ok) expect(tooSmall.error.code).toBe('INVALID_PRICE');
    if (!tooDeep.ok) expect(tooDeep.error.code).toBe('INVALID_PRICE');
  });
});

describe('Rule 2 & Rule 5: Reservation Stock Transitions & Cancellation Restore', () => {
  it('decrements remaining units and transitions to SoldOut when last unit is reserved', () => {
    const lot = makeLot('lot_2', 2);
    const now = new Date('2026-12-06T18:15:00.000Z');

    const reserveRes = reserveFromLot({
      lot,
      customer: sampleCustomer,
      units: 2,
      reservationId: 'res_1',
      pickupCode: 'SB-1111',
      now,
    });

    expect(reserveRes.ok).toBe(true);
    if (reserveRes.ok) {
      expect(reserveRes.value.updatedLot.state.kind).toBe('SoldOut');
      expect(reserveRes.value.reservation.totalPaidCents).toBe(1000);
      expect(reserveRes.value.reservation.savedCents).toBe(1000);
    }
  });

  it('rejects over-reservation and expired-lot reservation', () => {
    const lot = makeLot('lot_over', 2);

    const overRes = reserveFromLot({
      lot,
      customer: sampleCustomer,
      units: 3,
      reservationId: 'res_over',
      pickupCode: 'SB-9001',
      now: new Date('2026-12-06T18:15:00.000Z'),
    });

    const expiredRes = reserveFromLot({
      lot,
      customer: sampleCustomer,
      units: 1,
      reservationId: 'res_exp',
      pickupCode: 'SB-9002',
      now: new Date('2026-12-06T21:05:00.000Z'),
    });

    expect(overRes.ok).toBe(false);
    if (!overRes.ok) expect(overRes.error.code).toBe('INSUFFICIENT_UNITS');

    expect(expiredRes.ok).toBe(false);
    if (!expiredRes.ok) expect(expiredRes.error.code).toBe('LOT_NOT_AVAILABLE');
  });

  it('restores stock and reopens a SoldOut lot when cancelled before pickup closes', () => {
    const lot = makeLot('lot_3', 3);
    const reserved = reserveFromLot({
      lot,
      customer: sampleCustomer,
      units: 3,
      reservationId: 'res_2',
      pickupCode: 'SB-2222',
      now: new Date('2026-12-06T18:10:00.000Z'),
    });
    if (!reserved.ok) throw new Error('Expected reservation to succeed');

    const cancelled = cancelReservationAndRestoreLot({
      reservation: reserved.value.reservation,
      lot: reserved.value.updatedLot,
      now: new Date('2026-12-06T19:00:00.000Z'),
    });

    expect(cancelled.ok).toBe(true);
    if (cancelled.ok) {
      expect(cancelled.value.updatedReservation.state.kind).toBe('Cancelled');
      expect(cancelled.value.updatedLot.state).toEqual({
        kind: 'Available',
        remainingUnits: 3,
      });
    }
  });

  it('rejects cancellation after the pickup window has closed', () => {
    const lot = makeLot('lot_late_cancel', 3);
    const reserved = reserveFromLot({
      lot,
      customer: sampleCustomer,
      units: 1,
      reservationId: 'res_late',
      pickupCode: 'SB-2223',
      now: new Date('2026-12-06T18:10:00.000Z'),
    });
    if (!reserved.ok) throw new Error('Expected reservation to succeed');

    const cancelled = cancelReservationAndRestoreLot({
      reservation: reserved.value.reservation,
      lot: reserved.value.updatedLot,
      now: new Date('2026-12-06T20:15:00.000Z'),
    });

    expect(cancelled.ok).toBe(false);
    if (!cancelled.ok) {
      expect(cancelled.error.code).toBe('CANCELLATION_WINDOW_CLOSED');
    }
  });
});

describe('Rule 4: Single-Use QR Pickup Pass Verification & Donation Guard', () => {
  it('marks PendingPickup as Collected, awards loyalty points, and rejects replay scans', () => {
    const lot = makeLot('lot_4', 4, 700);
    const reserved = reserveFromLot({
      lot,
      customer: sampleCustomer,
      units: 2,
      reservationId: 'res_3',
      pickupCode: 'SB-3333',
      now: new Date('2026-12-06T18:10:00.000Z'),
    });
    if (!reserved.ok) throw new Error('Expected reservation');

    const verified = verifyPickupReservation({
      reservation: reserved.value.reservation,
      lot: reserved.value.updatedLot,
      customer: sampleCustomer,
      now: new Date('2026-12-06T18:45:00.000Z'),
    });

    expect(verified.ok).toBe(true);
    if (!verified.ok) return;
    // ($3 saved per unit * 2 = $6 saved -> 60 pts) + (2 * 25 rescue bonus) = 110 pts
    expect(verified.value.awardedPoints).toBe(110);
    expect(verified.value.updatedCustomer.pointsBalance).toBe(210);

    const replay = verifyPickupReservation({
      reservation: verified.value.updatedReservation,
      lot: reserved.value.updatedLot,
      customer: verified.value.updatedCustomer,
      now: new Date('2026-12-06T18:46:00.000Z'),
    });

    expect(replay.ok).toBe(false);
    if (!replay.ok) {
      expect(replay.error.code).toBe('RESERVATION_NOT_PENDING');
    }
  });

  it('prevents donating a lot that is already SoldOut', () => {
    const lot = makeLot('lot_5', 1);
    const reserved = reserveFromLot({
      lot,
      customer: sampleCustomer,
      units: 1,
      reservationId: 'res_4',
      pickupCode: 'SB-4444',
      now: new Date('2026-12-06T18:05:00.000Z'),
    });
    if (!reserved.ok) throw new Error('Expected reservation');

    const donateRes = donateLotToPartner({
      lot: reserved.value.updatedLot,
      ngoName: 'City Pantry',
      now: new Date('2026-12-06T18:30:00.000Z'),
    });

    expect(donateRes.ok).toBe(false);
    if (!donateRes.ok) {
      expect(donateRes.error.code).toBe('ALREADY_DONATED_OR_SOLD');
    }
  });
});
