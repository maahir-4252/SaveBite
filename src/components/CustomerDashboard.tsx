'use client';

import React from 'react';
import { Award, Clock, MapPin, Search, ShoppingBag, Sparkles, Ticket, XCircle } from 'lucide-react';
import type { MarketplaceSnapshot } from '@/application/marketplaceService';
import type { FoodCategory } from '@/domain/types';
import { LocalTime } from './LocalTime';
import { QrCodeBadge } from './QrCodeBadge';
import { discountPct, formatMoney } from './format';

const CATEGORIES: Array<'All' | FoodCategory> = [
  'All',
  'Pastries',
  'Meals',
  'Produce',
  'Beverages',
  'Groceries',
];

export function CustomerDashboard({
  snapshot,
  busy,
  onReserve,
  onCancel,
}: {
  snapshot: MarketplaceSnapshot;
  busy: boolean;
  onReserve: (lotId: string, units: number) => Promise<void>;
  onCancel: (reservationId: string) => Promise<void>;
}) {
  const [query, setQuery] = React.useState('');
  const [selectedCategory, setSelectedCategory] = React.useState<'All' | FoodCategory>('All');
  const [unitsByLot, setUnitsByLot] = React.useState<Record<string, number>>({});

  const customer = snapshot.customer;
  if (!customer) return null;

  const filteredLots = snapshot.lots.filter(lot => {
    if (selectedCategory !== 'All' && lot.foodCategory !== selectedCategory) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        lot.title.toLowerCase().includes(q) ||
        lot.vendorName.toLowerCase().includes(q) ||
        lot.neighborhood.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const activePasses = snapshot.reservations.filter(r => r.state.kind === 'PendingPickup');
  const pastPasses = snapshot.reservations.filter(r => r.state.kind !== 'PendingPickup');

  return (
    <div className="space-y-7">
      <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl bg-gradient-to-br from-emerald-900 to-emerald-950 p-5 text-white shadow-xs sm:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-emerald-50">
              <Sparkles className="h-3.5 w-3.5" /> Recommended For You
            </span>
            <span className="text-xs text-emerald-200">
              Prefers: {customer.preferredCategories.join(', ')}
            </span>
          </div>
          <h2 className="mt-3 text-xl font-bold tracking-tight">Welcome back, {customer.name}</h2>
          <p className="mt-1 text-xs leading-relaxed text-emerald-100/90 sm:text-sm">
            Surplus lots are ranked by your food preferences, discount depth, and closing urgency.
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-2xs">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-500">
            <Award className="h-4 w-4 text-amber-600" /> Loyalty Points
          </div>
          <p className="mt-2 text-3xl font-extrabold text-zinc-950">{customer.pointsBalance}</p>
          <p className="mt-1 text-xs text-zinc-500">10 pts per $1 saved + 25 rescue bonus</p>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-2xs">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-500">
            <ShoppingBag className="h-4 w-4 text-emerald-700" /> Personal Impact
          </div>
          <p className="mt-2 text-3xl font-extrabold text-zinc-950">{customer.mealsRescued} meals</p>
          <p className="mt-1 text-xs text-zinc-500">{customer.co2SavedKg} kg CO₂ avoided</p>
        </div>
      </section>

      <section className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search bakery, meal pack, neighborhood..."
            className="min-h-[42px] w-full rounded-xl border border-zinc-200 bg-white py-2 pl-10 pr-4 text-sm text-zinc-900 outline-none focus:border-emerald-700"
          />
        </div>
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 md:pb-0">
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[38px] shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                selectedCategory === cat
                  ? 'bg-emerald-900 text-white shadow-2xs'
                  : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-3.5 text-lg font-bold tracking-tight text-zinc-950">
          Nearby Surplus Lots ({filteredLots.length})
        </h3>
        <div className="grid gap-4 md:grid-cols-2">
          {filteredLots.map(lot => {
            const pct = discountPct(lot.originalPriceCents, lot.discountedPriceCents);
            const isAvailable = lot.state.kind === 'Available';
            const remaining = lot.state.kind === 'Available' ? lot.state.remainingUnits : 0;
            const chosenUnits = unitsByLot[lot.id] ?? 1;

            return (
              <div
                key={lot.id}
                className="flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-2xs transition hover:border-emerald-200"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold text-zinc-700">
                          {lot.vendorCategory}
                        </span>
                        <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-900">
                          -{pct}% OFF
                        </span>
                        {lot.personalScore >= 60 && isAvailable && (
                          <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                            Top Match
                          </span>
                        )}
                      </div>
                      <h4 className="mt-2 text-base font-bold text-zinc-950">{lot.title}</h4>
                      <p className="text-xs font-semibold text-emerald-800">{lot.vendorName}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-xl font-extrabold text-zinc-950">
                        {formatMoney(lot.discountedPriceCents)}
                      </div>
                      <div className="text-xs text-zinc-400 line-through">
                        {formatMoney(lot.originalPriceCents)}
                      </div>
                    </div>
                  </div>

                  <p className="mt-2.5 text-sm leading-relaxed text-zinc-600">{lot.description}</p>

                  <div className="mt-3.5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-zinc-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-zinc-400" /> {lot.neighborhood}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-zinc-400" /> Pickup{' '}
                      <LocalTime iso={lot.pickupWindow.startsAtIso} /> –{' '}
                      <LocalTime iso={lot.pickupWindow.endsAtIso} />
                    </span>
                    <span>{lot.weightKgPerUnit} kg / unit</span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-3.5">
                  {isAvailable ? (
                    <>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800">
                        {remaining} units left
                      </span>
                      <div className="flex flex-1 items-center justify-end gap-2 sm:flex-initial">
                        <select
                          aria-label={`Quantity for ${lot.title}`}
                          value={chosenUnits}
                          onChange={e =>
                            setUnitsByLot(prev => ({ ...prev, [lot.id]: Number(e.target.value) }))
                          }
                          className="min-h-[40px] rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-bold"
                        >
                          {Array.from({ length: Math.min(5, remaining) }, (_, i) => i + 1).map(n => (
                            <option key={n} value={n}>
                              {n}x
                            </option>
                          ))}
                        </select>
                        <button
                          disabled={busy}
                          onClick={() => onReserve(lot.id, chosenUnits)}
                          className="min-h-[40px] flex-1 rounded-xl bg-emerald-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-950 disabled:opacity-50 sm:flex-initial"
                        >
                          Reserve & Get QR
                        </button>
                      </div>
                    </>
                  ) : (
                    <span className="rounded-xl bg-zinc-100 px-3 py-1.5 text-xs font-bold text-zinc-600">
                      Status: {lot.state.kind}
                      {lot.state.kind === 'Donated' ? ` (${lot.state.ngoName})` : ''}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-2xs">
          <h3 className="flex items-center gap-2 text-base font-bold text-zinc-950">
            <Ticket className="h-4 w-4 text-emerald-700" /> Active QR Pickup Passes ({activePasses.length})
          </h3>
          <p className="mt-0.5 text-xs text-zinc-500">
            Show this QR code at the store counter before pickup closes.
          </p>
          <div className="mt-4 space-y-3">
            {activePasses.length === 0 ? (
              <p className="rounded-xl border border-dashed border-zinc-200 p-4 text-sm text-zinc-500">
                No active pickup passes yet — reserve a surplus lot above.
              </p>
            ) : (
              activePasses.map(res => (
                <div
                  key={res.id}
                  className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-dashed border-emerald-300 bg-emerald-50/40 p-4 sm:flex-row sm:items-center"
                >
                  <div className="w-full space-y-1 sm:w-auto">
                    <div className="text-sm font-bold text-zinc-950">{res.lotTitle}</div>
                    <div className="text-xs text-zinc-600">
                      {res.vendorName} • {res.units} unit(s) • Paid {formatMoney(res.totalPaidCents)} (Saved{' '}
                      {formatMoney(res.savedCents)})
                    </div>
                    <button
                      disabled={busy}
                      onClick={() => onCancel(res.id)}
                      className="mt-2 inline-flex min-h-[34px] items-center gap-1 rounded-lg px-1 text-xs font-semibold text-rose-700 hover:underline disabled:opacity-50"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Cancel & Restore Stock
                    </button>
                  </div>
                  {res.state.kind === 'PendingPickup' && (
                    <QrCodeBadge payload={res.qrPayload} code={res.state.pickupCode} />
                  )}
                </div>
              ))
            )}
          </div>
          {pastPasses.length > 0 && (
            <div className="mt-5 border-t border-zinc-100 pt-3">
              <div className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                Recent Completed / Cancelled ({pastPasses.length})
              </div>
              <div className="mt-2 space-y-1.5">
                {pastPasses.slice(0, 4).map(r => (
                  <div key={r.id} className="flex items-center justify-between gap-2 text-xs text-zinc-600">
                    <span className="truncate">
                      {r.units}x {r.lotTitle}
                    </span>
                    <span className="shrink-0 rounded-md bg-zinc-100 px-2 py-0.5 font-semibold">
                      {r.state.kind}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-2xs">
          <h3 className="flex items-center gap-2 text-base font-bold text-zinc-950">
            <Award className="h-4 w-4 text-amber-600" /> Loyalty Rewards Ledger
          </h3>
          <p className="mt-0.5 text-xs text-zinc-500">
            Points are awarded automatically when your QR pass is verified at pickup.
          </p>
          <div className="mt-4 space-y-2.5">
            {customer.ledger.length === 0 ? (
              <p className="rounded-xl border border-dashed border-zinc-200 p-4 text-sm text-zinc-500">
                Complete your first pickup to earn rescue points.
              </p>
            ) : (
              customer.ledger.map(entry => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-zinc-100 bg-zinc-50 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-zinc-900">{entry.reason}</div>
                    <div className="text-xs text-zinc-500">
                      <LocalTime iso={entry.createdAtIso} mode="datetime" />
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
                    +{entry.pointsDelta} pts
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
