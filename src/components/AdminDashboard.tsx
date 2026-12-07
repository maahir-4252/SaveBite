'use client';

import React from 'react';
import { BarChart3, Leaf, MessageSquare, ShieldCheck, Store, Users, Utensils } from 'lucide-react';
import type { MarketplaceSnapshot } from '@/application/marketplaceService';
import { LocalTime } from './LocalTime';
import { formatMoney } from './format';

export function AdminDashboard({ snapshot }: { snapshot: MarketplaceSnapshot }) {
  const { metrics, vendors, lots, reservations, alerts, accounts, feedback } = snapshot;

  return (
    <div className="space-y-8">
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
            <BarChart3 className="h-4 w-4 text-emerald-700" /> Revenue Recovered
          </div>
          <p className="mt-2 text-3xl font-bold text-emerald-800">
            {formatMoney(metrics.totalRevenueRecoveredCents)}
          </p>
          <p className="mt-1 text-xs text-zinc-500">Across rescued & pending surplus orders</p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
            <Utensils className="h-4 w-4 text-amber-600" /> Food Saved
          </div>
          <p className="mt-2 text-3xl font-bold text-zinc-900">{metrics.totalFoodSavedKg} kg</p>
          <p className="mt-1 text-xs text-zinc-500">
            {metrics.totalMealsRescued} meals sold + {metrics.totalDonatedUnits} donated
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
            <Leaf className="h-4 w-4 text-emerald-600" /> CO₂ Avoided
          </div>
          <p className="mt-2 text-3xl font-bold text-zinc-900">{metrics.co2AvoidedKg} kg</p>
          <p className="mt-1 text-xs text-zinc-500">2.5 kg CO₂e per kg food diverted</p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
            <ShieldCheck className="h-4 w-4 text-sky-700" /> Active Lots & Users
          </div>
          <p className="mt-2 text-3xl font-bold text-zinc-900">
            {metrics.activeAvailableLots} / {accounts.length}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {alerts.length} expiry alerts • {accounts.length} registered users
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-5">
        <h3 className="flex items-center gap-2 text-base font-semibold text-zinc-900">
          <Store className="h-4 w-4 text-emerald-700" /> Business Partner Performance
        </h3>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-xs uppercase text-zinc-500">
                <th className="py-2.5 pr-4">Vendor</th>
                <th className="py-2.5 pr-4">Type</th>
                <th className="py-2.5 pr-4">Neighborhood</th>
                <th className="py-2.5 pr-4">Lots Listed</th>
                <th className="py-2.5 pr-4">Revenue Recovered</th>
                <th className="py-2.5">Baseline Hourly Demand</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {vendors.map(vendor => {
                const vLots = lots.filter(l => l.vendorId === vendor.id);
                const vRev = reservations
                  .filter(
                    r =>
                      r.vendorId === vendor.id &&
                      (r.state.kind === 'Collected' || r.state.kind === 'PendingPickup'),
                  )
                  .reduce((sum, r) => sum + r.totalPaidCents, 0);
                return (
                  <tr key={vendor.id}>
                    <td className="py-3 pr-4 font-medium text-zinc-900">{vendor.name}</td>
                    <td className="py-3 pr-4 text-zinc-600">{vendor.category}</td>
                    <td className="py-3 pr-4 text-zinc-600">{vendor.neighborhood}</td>
                    <td className="py-3 pr-4 text-zinc-700">{vLots.length}</td>
                    <td className="py-3 pr-4 font-semibold text-emerald-800">{formatMoney(vRev)}</td>
                    <td className="py-3 text-zinc-600">{vendor.avgHourlyDemand} units/hr</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <h3 className="flex items-center gap-2 text-base font-semibold text-zinc-900">
            <Users className="h-4 w-4 text-emerald-700" /> Registered Users ({accounts.length})
          </h3>
          <div className="mt-3 space-y-2">
            {accounts.map(acc => (
              <div
                key={acc.id}
                className="flex items-center justify-between rounded-xl border border-zinc-100 bg-zinc-50 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <div className="font-semibold text-zinc-900">{acc.name}</div>
                  <div className="text-zinc-500">{acc.email}</div>
                </div>
                <span className="rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 font-semibold text-zinc-700">
                  {acc.role}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <h3 className="flex items-center gap-2 text-base font-semibold text-zinc-900">
            <MessageSquare className="h-4 w-4 text-amber-600" /> User Feedback Log ({feedback.length})
          </h3>
          <div className="mt-3 space-y-2">
            {feedback.map(note => (
              <div
                key={note.id}
                className="rounded-xl border border-zinc-100 bg-zinc-50 px-3.5 py-2.5 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-zinc-900">
                    {note.authorName} ({note.authorRole})
                  </span>
                  <span className="font-bold text-amber-700">{note.rating}/5</span>
                </div>
                <p className="mt-1 text-zinc-700">{note.comment}</p>
                <div className="mt-1 text-[11px] text-zinc-400">
                  <LocalTime iso={note.createdAtIso} mode="datetime" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-5">
        <h3 className="text-base font-semibold text-zinc-900">
          Reservation & Pickup Audit Stream ({reservations.length})
        </h3>
        <div className="mt-3 space-y-2">
          {reservations.map(res => (
            <div
              key={res.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-100 bg-zinc-50 px-3.5 py-2.5 text-xs"
            >
              <div>
                <span className="font-semibold text-zinc-900">{res.customerName}</span> reserved{' '}
                <strong>{res.units}x</strong> {res.lotTitle} ({res.vendorName})
              </div>
              <div className="flex items-center gap-3">
                <span className="font-semibold text-emerald-800">{formatMoney(res.totalPaidCents)}</span>
                <span className="rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 font-semibold text-zinc-700">
                  {res.state.kind}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
