'use client';

import React from 'react';
import { Clock3, LogOut, MessageSquarePlus, RefreshCw } from 'lucide-react';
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
    <div className="min-h-screen bg-[#faf9f6]">
      <header className="sticky top-0 z-20 border-b border-zinc-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-800 text-white">
              <Clock3 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-zinc-900">Save Bite</h1>
              <p className="text-xs text-zinc-500">Smart Surplus-Food Marketplace</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="hidden rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-800 sm:inline-flex">
              {snapshot.metrics.totalFoodSavedKg} kg saved •{' '}
              {formatMoney(snapshot.metrics.totalRevenueRecoveredCents)} recovered
            </span>
            <span className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 font-semibold text-zinc-800">
              {currentAccount.name} ({currentAccount.role})
            </span>
            {currentAccount.role !== 'Admin' && (
              <button
                onClick={() => setShowFeedback(v => !v)}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 font-medium text-zinc-700 hover:bg-zinc-50"
              >
                <MessageSquarePlus className="h-3.5 w-3.5" /> Feedback
              </button>
            )}
            <button
              onClick={() => refreshSnapshot()}
              title="Refresh data"
              className="rounded-lg border border-zinc-200 p-2 text-zinc-600 hover:bg-zinc-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
            <button
              disabled={busy}
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 font-semibold text-zinc-700 hover:bg-zinc-50"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {banner && (
          <div
            className={`mb-5 flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
              banner.kind === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-rose-200 bg-rose-50 text-rose-900'
            }`}
          >
            <span>{banner.text}</span>
            <button onClick={() => setBanner(null)} className="text-xs font-semibold underline">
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
            className="mb-6 flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center"
          >
            <select
              aria-label="Rating"
              value={rating}
              onChange={e => setRating(Number(e.target.value))}
              className="rounded-xl border border-zinc-200 px-3 py-2 text-xs font-semibold"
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
              className="flex-1 rounded-xl border border-zinc-200 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
            >
              Submit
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
