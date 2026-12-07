'use client';

import React from 'react';
import {
  AlertTriangle,
  BarChart2,
  CheckCircle2,
  HeartHandshake,
  PlusCircle,
  QrCode,
  TrendingDown,
} from 'lucide-react';
import type { MarketplaceSnapshot } from '@/application/marketplaceService';
import type { FoodCategory } from '@/domain/types';
import { LocalTime } from './LocalTime';
import { discountPct, formatMoney } from './format';

export function BusinessDashboard({
  snapshot,
  busy,
  onPublishLot,
  onApplyRecommendedPrice,
  onDonateLot,
  onVerifyPickupCode,
}: {
  snapshot: MarketplaceSnapshot;
  busy: boolean;
  onPublishLot: (input: {
    title: string;
    description: string;
    foodCategory: FoodCategory;
    weightKgPerUnit: number;
    originalPriceCents: number;
    discountedPriceCents: number;
    initialUnits: number;
    pickupDurationMins: number;
    expiryBufferMins: number;
  }) => Promise<void>;
  onApplyRecommendedPrice: (lotId: string) => Promise<void>;
  onDonateLot: (lotId: string, ngoName: string) => Promise<void>;
  onVerifyPickupCode: (code: string) => Promise<void>;
}) {
  const vendor = snapshot.vendors[0];
  const [pickupCodeInput, setPickupCodeInput] = React.useState('');

  const [title, setTitle] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [foodCategory, setFoodCategory] = React.useState<FoodCategory>('Pastries');
  const [originalDollars, setOriginalDollars] = React.useState('15.00');
  const [discountedDollars, setDiscountedDollars] = React.useState('7.50');
  const [initialUnits, setInitialUnits] = React.useState('6');
  const [weightKg, setWeightKg] = React.useState('0.9');
  const [pickupDurationMins, setPickupDurationMins] = React.useState('120');
  const [expiryBufferMins, setExpiryBufferMins] = React.useState('30');

  if (!vendor) return null;

  const vendorLots = snapshot.lots;
  const vendorAlerts = snapshot.alerts;
  const vendorPendingPickups = snapshot.reservations.filter(
    r => r.state.kind === 'PendingPickup',
  );

  const vendorRevenueCents = snapshot.reservations
    .filter(r => r.state.kind === 'Collected' || r.state.kind === 'PendingPickup')
    .reduce((sum, r) => sum + r.totalPaidCents, 0);

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    await onPublishLot({
      title,
      description,
      foodCategory,
      weightKgPerUnit: Number(weightKg) || 0.8,
      originalPriceCents: Math.round(Number(originalDollars) * 100),
      discountedPriceCents: Math.round(Number(discountedDollars) * 100),
      initialUnits: Number(initialUnits) || 1,
      pickupDurationMins: Number(pickupDurationMins) || 120,
      expiryBufferMins: Number(expiryBufferMins) || 30,
    });
    setTitle('');
    setDescription('');
  }

  return (
    <div className="space-y-8">
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Business Partner Workspace
          </div>
          <h2 className="mt-1 text-xl font-bold text-zinc-900">{vendor.name}</h2>
          <p className="text-xs text-zinc-500">
            {vendor.category} • {vendor.neighborhood}
          </p>
        </div>

        <div className="flex flex-wrap gap-6">
          <div>
            <div className="text-xs text-zinc-500">Revenue Recovered</div>
            <div className="text-2xl font-bold text-emerald-800">{formatMoney(vendorRevenueCents)}</div>
          </div>
          <div>
            <div className="text-xs text-zinc-500">Pending QR Pickups</div>
            <div className="text-2xl font-bold text-zinc-900">{vendorPendingPickups.length}</div>
          </div>
          <div>
            <div className="text-xs text-zinc-500">Active Expiry Alerts</div>
            <div className="text-2xl font-bold text-amber-600">{vendorAlerts.length}</div>
          </div>
        </div>
      </section>

      {vendorAlerts.length > 0 && (
        <section className="space-y-2">
          {vendorAlerts.map(alert => (
            <div
              key={alert.lotId}
              className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
                alert.severity === 'Urgent'
                  ? 'border-rose-200 bg-rose-50 text-rose-900'
                  : 'border-amber-200 bg-amber-50 text-amber-900'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>
                  <strong>{alert.severity} Expiry Alert:</strong> {alert.message}
                </span>
              </div>
              <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-xs font-semibold">
                Recommended: {alert.recommendedAction}
              </span>
            </div>
          ))}
        </section>
      )}

      <section className="grid gap-6 lg:grid-cols-5">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 lg:col-span-2">
          <h3 className="flex items-center gap-2 text-base font-semibold text-zinc-900">
            <QrCode className="h-4 w-4 text-emerald-700" /> Counter QR Verification
          </h3>
          <p className="mt-1 text-xs text-zinc-500">
            Enter or select a pending pickup code to complete handoff and award customer points.
          </p>
          <div className="mt-4 flex gap-2">
            <input
              type="text"
              value={pickupCodeInput}
              onChange={e => setPickupCodeInput(e.target.value)}
              placeholder="e.g. SB-7492"
              className="flex-1 rounded-xl border border-zinc-200 px-3 py-2 font-mono text-sm uppercase outline-none focus:border-emerald-700"
            />
            <button
              disabled={busy || !pickupCodeInput.trim()}
              onClick={async () => {
                await onVerifyPickupCode(pickupCodeInput);
                setPickupCodeInput('');
              }}
              className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-50"
            >
              Verify
            </button>
          </div>

          <div className="mt-4 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Pending Passes for {vendor.name}
            </div>
            {vendorPendingPickups.length === 0 ? (
              <p className="text-xs text-zinc-500">No pending pickups right now.</p>
            ) : (
              vendorPendingPickups.map(p => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-zinc-100 bg-zinc-50 px-3 py-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-zinc-900">
                      {p.customerName} • {p.units}x {p.lotTitle}
                    </div>
                    <div className="font-mono text-emerald-800">
                      {p.state.kind === 'PendingPickup' ? p.state.pickupCode : ''}
                    </div>
                  </div>
                  {p.state.kind === 'PendingPickup' && (
                    <button
                      disabled={busy}
                      onClick={() =>
                        onVerifyPickupCode(
                          p.state.kind === 'PendingPickup' ? p.state.pickupCode : '',
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1 font-semibold text-emerald-900 hover:bg-emerald-200"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Verify
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        <form
          onSubmit={handlePublish}
          className="rounded-2xl border border-zinc-200 bg-white p-5 lg:col-span-3"
        >
          <h3 className="flex items-center gap-2 text-base font-semibold text-zinc-900">
            <PlusCircle className="h-4 w-4 text-emerald-700" /> List New Surplus Lot
          </h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <input
              required
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Lot title (e.g. Evening Pastry Box)"
              className="rounded-xl border border-zinc-200 px-3 py-2 text-sm sm:col-span-2"
            />
            <input
              required
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Short description of contents"
              className="rounded-xl border border-zinc-200 px-3 py-2 text-sm sm:col-span-2"
            />
            <div>
              <label className="text-xs font-medium text-zinc-600">Food Category</label>
              <select
                value={foodCategory}
                onChange={e => setFoodCategory(e.target.value as FoodCategory)}
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
              >
                <option value="Pastries">Pastries</option>
                <option value="Meals">Meals</option>
                <option value="Produce">Produce</option>
                <option value="Beverages">Beverages</option>
                <option value="Groceries">Groceries</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-600">Units & Weight (kg/unit)</label>
              <div className="mt-1 flex gap-2">
                <input
                  type="number"
                  min={1}
                  value={initialUnits}
                  onChange={e => setInitialUnits(e.target.value)}
                  className="w-1/2 rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={weightKg}
                  onChange={e => setWeightKg(e.target.value)}
                  className="w-1/2 rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-600">Original Price ($)</label>
              <input
                type="number"
                step="0.01"
                value={originalDollars}
                onChange={e => setOriginalDollars(e.target.value)}
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-600">Discounted Price ($)</label>
              <input
                type="number"
                step="0.01"
                value={discountedDollars}
                onChange={e => setDiscountedDollars(e.target.value)}
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-600">Pickup Duration (mins)</label>
              <input
                type="number"
                min={30}
                value={pickupDurationMins}
                onChange={e => setPickupDurationMins(e.target.value)}
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-600">Expiry Buffer After Pickup (mins)</label>
              <input
                type="number"
                min={0}
                value={expiryBufferMins}
                onChange={e => setExpiryBufferMins(e.target.value)}
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-emerald-800 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-50"
            >
              Publish Surplus Lot
            </button>
          </div>
        </form>
      </section>

      <section className="space-y-4">
        <h3 className="flex items-center gap-2 text-lg font-semibold text-zinc-900">
          <BarChart2 className="h-5 w-5 text-amber-600" /> Demand Forecast, Dynamic Pricing & Sell-vs-Donate Guidance
        </h3>
        {vendorLots.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-6 text-sm text-zinc-500">
            No surplus lots listed yet for {vendor.name}. Use the form above to publish your first lot.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {vendorLots.map(lot => {
              const pct = discountPct(lot.originalPriceCents, lot.discountedPriceCents);
              const isAvailable = lot.state.kind === 'Available';
              const remaining = lot.state.kind === 'Available' ? lot.state.remainingUnits : 0;

              return (
                <div key={lot.id} className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-base font-semibold text-zinc-900">{lot.title}</h4>
                      <div className="text-xs text-zinc-500">
                        State: <strong>{lot.state.kind}</strong>
                        {isAvailable ? ` (${remaining}/${lot.initialUnits} units left)` : ''} • Current:{' '}
                        {formatMoney(lot.discountedPriceCents)} (-{pct}%)
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        lot.forecast.action === 'DonateToPartner'
                          ? 'bg-rose-100 text-rose-800'
                          : lot.forecast.action === 'FlashMarkdown'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-emerald-100 text-emerald-900'
                      }`}
                    >
                      {lot.forecast.action}
                    </span>
                  </div>

                  <div className="space-y-1 rounded-xl bg-zinc-50 p-3 text-xs text-zinc-700">
                    <div>
                      <strong>Demand vs Surplus Forecast:</strong> Est. {lot.forecast.predictedDemandUnits} units
                      demand before expiry • {lot.forecast.predictedSurplusUnits} predicted unsold
                    </div>
                    <div>
                      <strong>Suggested Price & Window:</strong> {lot.forecast.recommendedDiscountPercent}% off (
                      {formatMoney(lot.forecast.recommendedPriceCents)}) • Window:{' '}
                      <LocalTime iso={lot.pickupWindow.startsAtIso} />–
                      <LocalTime iso={lot.pickupWindow.endsAtIso} />
                    </div>
                    <div>
                      <strong>Reasoning:</strong> {lot.forecast.reasoning}
                    </div>
                    <div>
                      <strong>Production Guidance:</strong> {lot.forecast.productionSuggestion}
                    </div>
                  </div>

                  {isAvailable && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        disabled={busy || lot.discountedPriceCents === lot.forecast.recommendedPriceCents}
                        onClick={() => onApplyRecommendedPrice(lot.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-40"
                      >
                        <TrendingDown className="h-3.5 w-3.5" /> Apply Suggested Price (
                        {formatMoney(lot.forecast.recommendedPriceCents)})
                      </button>
                      <button
                        disabled={busy}
                        onClick={() => onDonateLot(lot.id, 'City Harvest Pantry')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-700 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50"
                      >
                        <HeartHandshake className="h-3.5 w-3.5" /> Donate to NGO
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
