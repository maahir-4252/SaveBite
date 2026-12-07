'use client';

import React from 'react';
import { Clock3, Leaf, LogOut, MessageSquarePlus, RefreshCw } from 'lucide-react';
import type { MarketplaceSnapshot } from '@/application/marketplaceService';
import type { FoodCategory } from '@/domain/types';
import { AdminDashboard } from './AdminDashboard';
import { AuthScreen } from './AuthScreen';
import { BusinessDashboard } from './BusinessDashboard';
import { CustomerDashboard } from './CustomerDashboard';
import { formatMoney } from './format';

export function SaveBiteApp({
  initialSnapshot,
}: {
  initialSnapshot: MarketplaceSnapshot | null;
}) {
  const [snapshot, setSnapshot] = React.useState<MarketplaceSnapshot | null>(initialSnapshot);
  const [busy, setBusy] = React.useState(false);
  const [banner, setBanner] = React.useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [showFeedback, setShowFeedback] = React.useState(false);
  const [rating, setRating] = React.useState(5);
  const [comment, setComment] = React.useState('');

  async function refreshSnapshot() {
    const res = await fetch('/api/marketplace', { cache: 'no-store' });
    if (res.status === 401) {
      setSnapshot(null);
      return;
    }
    if (res.ok) {
      setSnapshot((await res.json()) as MarketplaceSnapshot);
    }
  }

  async function handleLogout() {
    setBusy(true);
    await fetch('/api/auth/logout', { method: 'POST' });
    setSnapshot(null);
    setBanner(null);
    setBusy(false);
  }

  async function runAction(url: string, body: unknown, successText: string) {
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as { error?: string; awardedPoints?: number };
      if (!res.ok) {
        setBanner({ kind: 'err', text: json.error ?? 'Action could not be completed.' });
      } else {
        const extra =
          typeof json.awardedPoints === 'number' ? ` (+${json.awardedPoints} loyalty pts)` : '';
        setBanner({ kind: 'ok', text: `${successText}${extra}` });
        await refreshSnapshot();
      }
    } catch {
      setBanner({ kind: 'err', text: 'Network error while communicating with Save Bite API.' });
    } finally {
      setBusy(false);
    }
  }

  if (!snapshot) {
    return <AuthScreen onAuthenticated={refreshSnapshot} />;
  }

  const { currentAccount } = snapshot;

  return (
    <div className="min-h-screen bg-[#f7f5f0]">
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-900 text-white shadow-2xs">
              <Clock3 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-base font-extrabold tracking-tight text-zinc-950 sm:text-lg">
                  Save Bite
                </h1>
                <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-bold text-zinc-700 sm:hidden">
                  {currentAccount.role}
                </span>
              </div>
              <p className="hidden text-xs text-zinc-500 sm:block">Smart Surplus-Food Marketplace</p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-bold text-emerald-900 md:inline-flex">
              <Leaf className="h-3.5 w-3.5 text-emerald-700" />
              {snapshot.metrics.totalFoodSavedKg} kg saved •{' '}
              {formatMoney(snapshot.metrics.totalRevenueRecoveredCents)} recovered
            </span>
            <span className="hidden max-w-[220px] truncate rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1.5 font-semibold text-zinc-800 sm:inline-block">
              {currentAccount.name} ({currentAccount.role})
            </span>
            {currentAccount.role !== 'Admin' && (
              <button
                onClick={() => setShowFeedback(v => !v)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 font-semibold text-zinc-700 transition hover:bg-zinc-50 sm:px-3"
              >
                <MessageSquarePlus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Feedback</span>
              </button>
            )}
            <button
              onClick={() => refreshSnapshot()}
              title="Refresh data"
              aria-label="Refresh data"
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-600 transition hover:bg-zinc-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
            <button
              disabled={busy}
              onClick={handleLogout}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 font-semibold text-zinc-700 transition hover:bg-zinc-50 sm:px-3"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>

        {/* Mobile impact & identity sub-bar */}
        <div className="flex items-center justify-between gap-2 border-t border-zinc-100 bg-emerald-950/[0.03] px-4 py-1.5 text-[11px] font-semibold text-emerald-950 md:hidden">
          <span className="truncate text-zinc-600">{currentAccount.name}</span>
          <span className="shrink-0 text-emerald-800">
            {snapshot.metrics.totalFoodSavedKg} kg saved •{' '}
            {formatMoney(snapshot.metrics.totalRevenueRecoveredCents)} recovered
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-7">
        {banner && (
          <div
            className={`mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-sm font-medium shadow-2xs ${
              banner.kind === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                : 'border-rose-200 bg-rose-50 text-rose-900'
            }`}
          >
            <span>{banner.text}</span>
            <button onClick={() => setBanner(null)} className="text-xs font-bold underline">
              Dismiss
            </button>
          </div>
        )}

        {showFeedback && (
          <form
            onSubmit={async e => {
              e.preventDefault();
              await runAction('/api/feedback', { rating, comment }, 'Feedback recorded — thank you!');
              setComment('');
              setShowFeedback(false);
            }}
            className="mb-6 flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
          >
            <select
              aria-label="Rating"
              value={rating}
              onChange={e => setRating(Number(e.target.value))}
              className="min-h-[42px] rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold"
            >
              {[5, 4, 3, 2, 1].map(r => (
                <option key={r} value={r}>
                  {r} / 5 Stars
                </option>
              ))}
            </select>
            <input
              required
              minLength={4}
              value={comment}
              onChange={e => setComment(e.target.value)}
              placeholder="Share feedback on pricing, pickup experience, or listings..."
              className="min-h-[42px] flex-1 rounded-xl border border-zinc-200 px-3.5 py-2 text-sm outline-none focus:border-emerald-700"
            />
            <button
              type="submit"
              disabled={busy}
              className="min-h-[42px] rounded-xl bg-emerald-900 px-5 py-2 text-xs font-bold text-white transition hover:bg-emerald-950"
            >
              Submit Feedback
            </button>
          </form>
        )}

        {currentAccount.role === 'Customer' && (
          <CustomerDashboard
            snapshot={snapshot}
            busy={busy}
            onReserve={(lotId, units) =>
              runAction(
                '/api/reservations',
                { lotId, units },
                'Reservation confirmed & QR pass generated!',
              )
            }
            onCancel={reservationId =>
              runAction(
                '/api/reservations/cancel',
                { reservationId },
                'Reservation cancelled and units restored.',
              )
            }
          />
        )}

        {currentAccount.role === 'Business' && (
          <BusinessDashboard
            snapshot={snapshot}
            busy={busy}
            onPublishLot={(input: {
              title: string;
              description: string;
              foodCategory: FoodCategory;
              weightKgPerUnit: number;
              originalPriceCents: number;
              discountedPriceCents: number;
              initialUnits: number;
              pickupDurationMins: number;
              expiryBufferMins: number;
            }) => runAction('/api/lots', input, 'Surplus lot published to marketplace!')}
            onApplyRecommendedPrice={lotId =>
              runAction('/api/lots/reprice', { lotId }, 'Applied suggested dynamic price.')
            }
            onDonateLot={(lotId, ngoName) =>
              runAction('/api/lots/donate', { lotId, ngoName }, `Lot routed to ${ngoName}.`)
            }
            onVerifyPickupCode={pickupCode =>
              runAction('/api/reservations/verify', { pickupCode }, 'QR pickup pass verified!')
            }
          />
        )}

        {currentAccount.role === 'Admin' && <AdminDashboard snapshot={snapshot} />}
      </main>
    </div>
  );
}
