import type { MarketplaceStore, PasswordHasher } from '../../domain/ports';
import type {
  CustomerProfile,
  FeedbackNote,
  HistoricalSalesRecord,
  Reservation,
  SurplusLot,
  UserAccount,
  Vendor,
} from '../../domain/types';

function addMinutesIso(base: Date, mins: number): string {
  return new Date(base.getTime() + mins * 60_000).toISOString();
}

export function seedMarketplaceStore(
  store: MarketplaceStore,
  now: Date,
  hasher: PasswordHasher,
): void {
  if (store.listVendors().length > 0 && store.listAccounts().length > 0) {
    return;
  }

  const vendors: Vendor[] = [
    {
      id: 'vnd_hearth',
      name: 'Hearth & Crumb Bakery',
      category: 'Bakery',
      neighborhood: 'Navrangpura',
      latitude: 23.0365,
      longitude: 72.5611,
      avgHourlyDemand: 2.5,
    },
    {
      id: 'vnd_saffron',
      name: 'Saffron Cloud Kitchen',
      category: 'CloudKitchen',
      neighborhood: 'SG Highway',
      latitude: 23.0485,
      longitude: 72.5123,
      avgHourlyDemand: 3.2,
    },
    {
      id: 'vnd_veranda',
      name: 'Veranda Bistro & Cafe',
      category: 'Cafe',
      neighborhood: 'Sindhu Bhavan',
      latitude: 23.0401,
      longitude: 72.5028,
      avgHourlyDemand: 1.8,
    },
    {
      id: 'vnd_greenbasket',
      name: 'GreenBasket Fresh Market',
      category: 'Supermarket',
      neighborhood: 'Prahlad Nagar',
      latitude: 23.0124,
      longitude: 72.5086,
      avgHourlyDemand: 2.1,
    },
  ];
  for (const v of vendors) {
    store.saveVendor(v);
  }

  const customer: CustomerProfile = {
    id: 'cust_maya',
    name: 'Maya Patel',
    preferredCategories: ['Pastries', 'Meals'],
    maxDistanceKm: 5,
    pointsBalance: 185,
    mealsRescued: 3,
    co2SavedKg: 4.5,
    ledger: [
      {
        id: 'lty_seed_1',
        reason: 'Rescued 2x Artisan Sourdough & Croissant Box',
        pointsDelta: 120,
        createdAtIso: addMinutesIso(now, -1440),
      },
      {
        id: 'lty_seed_2',
        reason: 'Rescued 1x Harvest Grain Bowl Trio',
        pointsDelta: 65,
        createdAtIso: addMinutesIso(now, -2880),
      },
    ],
  };
  store.saveCustomer(customer);

  const demoPasswordHash = hasher.hash('savebite123');
  const seededAccounts: UserAccount[] = [
    {
      id: 'acc_maya',
      name: 'Maya Patel',
      email: 'maya@savebite.local',
      passwordHash: demoPasswordHash,
      createdAtIso: addMinutesIso(now, -4320),
      role: 'Customer',
      customerId: 'cust_maya',
    },
    {
      id: 'acc_hearth',
      name: 'Rohan Mehta (Hearth & Crumb)',
      email: 'hearth@savebite.local',
      passwordHash: demoPasswordHash,
      createdAtIso: addMinutesIso(now, -4320),
      role: 'Business',
      vendorId: 'vnd_hearth',
    },
    {
      id: 'acc_saffron',
      name: 'Kavya Nair (Saffron Cloud Kitchen)',
      email: 'saffron@savebite.local',
      passwordHash: demoPasswordHash,
      createdAtIso: addMinutesIso(now, -4320),
      role: 'Business',
      vendorId: 'vnd_saffron',
    },
    {
      id: 'acc_admin',
      name: 'SaveBite Operations Admin',
      email: 'admin@savebite.local',
      passwordHash: demoPasswordHash,
      createdAtIso: addMinutesIso(now, -4320),
      role: 'Admin',
    },
  ];
  for (const acc of seededAccounts) {
    if (!store.getAccountByEmail(acc.email)) {
      store.saveAccount(acc);
    }
  }

  const lots: SurplusLot[] = [
    {
      id: 'lot_sourdough',
      vendorId: 'vnd_hearth',
      vendorName: 'Hearth & Crumb Bakery',
      vendorCategory: 'Bakery',
      title: 'Artisan Sourdough & Croissant Surprise Box',
      description:
        '2 country sourdough loaves, 3 butter croissants, and 2 cinnamon knots baked this morning.',
      foodCategory: 'Pastries',
      neighborhood: 'Navrangpura',
      weightKgPerUnit: 1.1,
      originalPriceCents: 1600,
      discountedPriceCents: 650,
      initialUnits: 10,
      pickupWindow: {
        startsAtIso: addMinutesIso(now, -30),
        endsAtIso: addMinutesIso(now, 65),
        expiresAtIso: addMinutesIso(now, 70),
      },
      state: { kind: 'Available', remainingUnits: 8 },
      createdAtIso: addMinutesIso(now, -120),
    },
    {
      id: 'lot_biryani',
      vendorId: 'vnd_saffron',
      vendorName: 'Saffron Cloud Kitchen',
      vendorCategory: 'CloudKitchen',
      title: 'Chef Surplus Herb Rice & Paneer Meal Pack',
      description: 'Freshly sealed dinner portions from batch #4 with mint raita and pickled onions.',
      foodCategory: 'Meals',
      neighborhood: 'SG Highway',
      weightKgPerUnit: 0.75,
      originalPriceCents: 1400,
      discountedPriceCents: 700,
      initialUnits: 12,
      pickupWindow: {
        startsAtIso: addMinutesIso(now, 0),
        endsAtIso: addMinutesIso(now, 120),
        expiresAtIso: addMinutesIso(now, 145),
      },
      state: { kind: 'Available', remainingUnits: 9 },
      createdAtIso: addMinutesIso(now, -60),
    },
    {
      id: 'lot_espresso_sandwiches',
      vendorId: 'vnd_veranda',
      vendorName: 'Veranda Bistro & Cafe',
      vendorCategory: 'Cafe',
      title: 'Pesto Focaccia & Cold Brew Bundle',
      description: 'Grilled vegetable focaccia paninis paired with bottled house cold brew.',
      foodCategory: 'Beverages',
      neighborhood: 'Sindhu Bhavan',
      weightKgPerUnit: 0.65,
      originalPriceCents: 1200,
      discountedPriceCents: 720,
      initialUnits: 6,
      pickupWindow: {
        startsAtIso: addMinutesIso(now, 15),
        endsAtIso: addMinutesIso(now, 210),
        expiresAtIso: addMinutesIso(now, 260),
      },
      state: { kind: 'Available', remainingUnits: 5 },
      createdAtIso: addMinutesIso(now, -30),
    },
    {
      id: 'lot_produce_crate',
      vendorId: 'vnd_greenbasket',
      vendorName: 'GreenBasket Fresh Market',
      vendorCategory: 'Supermarket',
      title: 'Farm Rescue Produce & Berry Crate',
      description:
        'Slightly cosmetically imperfect avocados, heirloom tomatoes, spinach, and strawberries.',
      foodCategory: 'Produce',
      neighborhood: 'Prahlad Nagar',
      weightKgPerUnit: 2.0,
      originalPriceCents: 1800,
      discountedPriceCents: 810,
      initialUnits: 8,
      pickupWindow: {
        startsAtIso: addMinutesIso(now, 0),
        endsAtIso: addMinutesIso(now, 240),
        expiresAtIso: addMinutesIso(now, 300),
      },
      state: { kind: 'Available', remainingUnits: 7 },
      createdAtIso: addMinutesIso(now, -45),
    },
  ];
  for (const lot of lots) {
    if (!store.getLot(lot.id)) {
      store.saveLot(lot);
    }
  }

  const seededReservations: Reservation[] = [
    {
      id: 'res_seed_pending',
      lotId: 'lot_sourdough',
      lotTitle: 'Artisan Sourdough & Croissant Surprise Box',
      vendorId: 'vnd_hearth',
      vendorName: 'Hearth & Crumb Bakery',
      customerId: 'cust_maya',
      customerName: 'Maya Patel',
      units: 1,
      unitPriceCents: 650,
      totalPaidCents: 650,
      savedCents: 950,
      qrPayload: JSON.stringify({
        app: 'SaveBite',
        reservationId: 'res_seed_pending',
        lotId: 'lot_sourdough',
        vendorId: 'vnd_hearth',
        pickupCode: 'SB-7492',
        units: 1,
      }),
      state: { kind: 'PendingPickup', pickupCode: 'SB-7492' },
      createdAtIso: addMinutesIso(now, -20),
    },
    {
      id: 'res_seed_collected',
      lotId: 'lot_biryani',
      lotTitle: 'Chef Surplus Herb Rice & Paneer Meal Pack',
      vendorId: 'vnd_saffron',
      vendorName: 'Saffron Cloud Kitchen',
      customerId: 'cust_maya',
      customerName: 'Maya Patel',
      units: 2,
      unitPriceCents: 700,
      totalPaidCents: 1400,
      savedCents: 1400,
      qrPayload: JSON.stringify({
        app: 'SaveBite',
        reservationId: 'res_seed_collected',
        lotId: 'lot_biryani',
        vendorId: 'vnd_saffron',
        pickupCode: 'SB-3180',
        units: 2,
      }),
      state: {
        kind: 'Collected',
        collectedAtIso: addMinutesIso(now, -90),
        pickupCode: 'SB-3180',
      },
      createdAtIso: addMinutesIso(now, -110),
    },
  ];
  for (const res of seededReservations) {
    if (!store.getReservation(res.id)) {
      store.saveReservation(res);
    }
  }

  const history: HistoricalSalesRecord[] = [
    {
      id: 'hist_1',
      vendorId: 'vnd_hearth',
      foodCategory: 'Pastries',
      dayOfWeek: 5,
      preparedUnits: 30,
      soldAtFullPriceUnits: 17,
      rescuedUnits: 6,
      wastedUnits: 7,
      recordedAtIso: addMinutesIso(now, -1440),
    },
    {
      id: 'hist_2',
      vendorId: 'vnd_hearth',
      foodCategory: 'Pastries',
      dayOfWeek: 6,
      preparedUnits: 28,
      soldAtFullPriceUnits: 16,
      rescuedUnits: 6,
      wastedUnits: 6,
      recordedAtIso: addMinutesIso(now, -2880),
    },
    {
      id: 'hist_3',
      vendorId: 'vnd_saffron',
      foodCategory: 'Meals',
      dayOfWeek: 5,
      preparedUnits: 40,
      soldAtFullPriceUnits: 27,
      rescuedUnits: 11,
      wastedUnits: 2,
      recordedAtIso: addMinutesIso(now, -1440),
    },
    {
      id: 'hist_4',
      vendorId: 'vnd_veranda',
      foodCategory: 'Beverages',
      dayOfWeek: 5,
      preparedUnits: 20,
      soldAtFullPriceUnits: 14,
      rescuedUnits: 5,
      wastedUnits: 1,
      recordedAtIso: addMinutesIso(now, -1440),
    },
    {
      id: 'hist_5',
      vendorId: 'vnd_greenbasket',
      foodCategory: 'Produce',
      dayOfWeek: 5,
      preparedUnits: 25,
      soldAtFullPriceUnits: 15,
      rescuedUnits: 6,
      wastedUnits: 4,
      recordedAtIso: addMinutesIso(now, -1440),
    },
  ];
  for (const rec of history) {
    store.saveSalesRecord(rec);
  }

  if (store.listFeedback().length === 0) {
    const initialFeedback: FeedbackNote[] = [
      {
        id: 'fb_seed_1',
        accountId: 'acc_maya',
        authorName: 'Maya Patel',
        authorRole: 'Customer',
        rating: 5,
        comment: 'QR pickup at Hearth & Crumb took less than 30 seconds and the sourdough was fresh.',
        createdAtIso: addMinutesIso(now, -120),
      },
      {
        id: 'fb_seed_2',
        accountId: 'acc_hearth',
        authorName: 'Rohan Mehta (Hearth & Crumb)',
        authorRole: 'Business',
        rating: 5,
        comment: 'The expiry alert and batch cut suggestion helped us trim evening pastry waste.',
        createdAtIso: addMinutesIso(now, -60),
      },
    ];
    for (const note of initialFeedback) {
      store.saveFeedback(note);
    }
  }
}
