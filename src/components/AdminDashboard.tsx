'use client';

import React from 'react';
import { BarChart3, Leaf, MessageSquare, ShieldCheck, Star, Store, Users, Utensils } from 'lucide-react';
import type { MarketplaceSnapshot } from '@/application/marketplaceService';
import { LocalTime } from './LocalTime';
import { formatMoney } from './format';

function statusBadgeClass(kind: string): string {
  switch (kind) {
    case 'Collected':
      return 'border-emerald-200 bg-emerald-50 text-emerald-800';
    case 'PendingPickup':
      return 'border-amber-200 bg-amber-50 text-amber-800';
    default:
      return 'border-zinc-200 bg-zinc-100 text-zinc-600';
  }
}

export function AdminDashboard({ snapshot }: { snapshot: MarketplaceSnapshot }) {
  const { metrics, vendors, lots, reservations, alerts, accounts, feedback } = snapshot;

  return (
    <div className="space-y-7">
      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-2xs sm:p-5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500 sm:text-xs">
            <BarChart3 className="h-4 w-4 text-emerald-700" /> Revenue Recovered
          </div>
          <p className="mt-2 text-2xl font-extrabold text-emerald-800 sm:text-3xl">
            {formatMoney(metrics.totalRevenueRecoveredCents)}
          </p>
          <p className="mt-1 text-[11px] text-zinc-500 sm:text-xs">Rescued & pending orders</p>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-2xs sm:p-5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500 sm:text-xs">
            <Utensils className="h-4 w-4 text-amber-600" /> Food Saved
          </div>
          <p className="mt-2 text-2xl font-extrabold text-zinc-950 sm:text-3xl">
            {metrics.totalFoodSavedKg} kg
          </p>
          <p className="mt-1 text-[11px] text-zinc-500 sm:text-xs">
            {metrics.totalMealsRescued} sold + {metrics.totalDonatedUnits} donated
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-2xs sm:p-5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500 sm:text-xs">
            <Leaf className="h-4 w-4 text-emerald-600" /> CO₂ Avoided
          </div>
          <p className="mt-2 text-2xl font-extrabold text-zinc-950 sm:text-3xl">
            {metrics.co2AvoidedKg} kg
          </p>
          <p className="mt-1 text-[11px] text-zinc-500 sm:text-xs">2.5 kg CO₂e per kg food</p>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-2xs sm:p-5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500 sm:text-xs">
            <ShieldCheck className="h-4 w-4 text-sky-700" /> Lots & Users
          </div>
          <p className="mt-2 text-2xl font-extrabold text-zinc-950 sm:text-3xl">
            {metrics.activeAvailableLots} / {accounts.length}
          </p>
          <p className="mt-1 text-[11px] text-zinc-500 sm:text-xs">
            {alerts.length} expiry alerts • {accounts.length} users
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-2xs">
        <h3 className="flex items-center gap-2 text-base font-bold text-zinc-950">
          <Store className="h-4 w-4 text-emerald-700" /> Business Partner Performance
        </h3>

        {/* Mobile Partner Cards */}
        <div className="mt-3.5 space-y-2.5 sm:hidden">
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
              <div
                key={vendor.id}
                className="rounded-xl border border-zinc-100 bg-zinc-50 p-3.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-zinc-900">{vendor.name}</span>
                  <span className="font-extrabold text-emerald-800">{formatMoney(vRev)}</span>
                </div>
                <div className="mt-1 text-zinc-500">
                  {vendor.category} • {vendor.neighborhood} • {vLots.length} lot(s) •{' '}
                  {vendor.avgHourlyDemand} units/hr
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Partner Table */}
        <div className="mt-4 hidden overflow-x-auto sm:block">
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
                    <td className="py-3 pr-4 font-semibold text-zinc-900">{vendor.name}</td>
                    <td className="py-3 pr-4 text-zinc-600">{vendor.category}</td>
                    <td className="py-3 pr-4 text-zinc-600">{vendor.neighborhood}</td>
                    <td className="py-3 pr-4 text-zinc-700">{vLots.length}</td>
                    <td className="py-3 pr-4 font-bold text-emerald-800">{formatMoney(vRev)}</td>
                    <td className="py-3 text-zinc-600">{vendor.avgHourlyDemand} units/hr</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-2xs">
          <h3 className="flex items-center gap-2 text-base font-bold text-zinc-950">
            <Users className="h-4 w-4 text-emerald-700" /> Registered Users ({accounts.length})
          </h3>
          <div className="mt-3 space-y-2">
            {accounts.map(acc => (
              <div
                key={acc.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-zinc-100 bg-zinc-50 px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="truncate font-bold text-zinc-900">{acc.name}</div>
                  <div className="truncate text-zinc-500">{acc.email}</div>
                </div>
                <span className="shrink-0 rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 font-bold text-zinc-700">
                  {acc.role}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-2xs">
          <h3 className="flex items-center gap-2 text-base font-bold text-zinc-950">
            <MessageSquare className="h-4 w-4 text-amber-600" /> User Feedback Log ({feedback.length})
          </h3>
          <div className="mt-3 space-y-2">
            {feedback.map(note => (
              <div
                key={note.id}
                className="rounded-xl border border-zinc-100 bg-zinc-50 px-3.5 py-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-zinc-900">
                    {note.authorName} ({note.authorRole})
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                    <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" /> {note.rating}/5
                  </span>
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

      <section className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-2xs">
        <h3 className="text-base font-bold text-zinc-950">
          Reservation & Pickup Audit Stream ({reservations.length})
        </h3>
        <div className="mt-3 space-y-2">
          {reservations.map(res => (
            <div
              key={res.id}
              className="flex flex-col justify-between gap-2 rounded-xl border border-zinc-100 bg-zinc-50 px-3.5 py-2.5 text-xs sm:flex-row sm:items-center"
            >
              <div>
                <span className="font-bold text-zinc-900">{res.customerName}</span> reserved{' '}
                <strong>{res.units}x</strong> {res.lotTitle} ({res.vendorName})
              </div>
              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <span className="font-bold text-emerald-800">{formatMoney(res.totalPaidCents)}</span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 font-bold ${statusBadgeClass(
                    res.state.kind,
                  )}`}
                >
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
