'use client';

import React from 'react';
import {
  ArrowRight,
  Clock3,
  Leaf,
  Lock,
  Mail,
  QrCode,
  ShieldCheck,
  Sparkles,
  Store,
  User,
} from 'lucide-react';
import type { FoodCategory, VendorCategory } from '@/domain/types';

const FOOD_CATEGORIES: FoodCategory[] = [
  'Pastries',
  'Meals',
  'Produce',
  'Beverages',
  'Groceries',
];

const VENDOR_CATEGORIES: VendorCategory[] = [
  'Bakery',
  'Restaurant',
  'Cafe',
  'Supermarket',
  'CloudKitchen',
];

export function AuthScreen({ onAuthenticated }: { onAuthenticated: () => Promise<void> }) {
  const [mode, setMode] = React.useState<'login' | 'register'>('login');
  const [role, setRole] = React.useState<'Customer' | 'Business'>('Customer');
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [preferredCategories, setPreferredCategories] = React.useState<FoodCategory[]>([
    'Pastries',
    'Meals',
  ]);
  const [vendorName, setVendorName] = React.useState('');
  const [vendorCategory, setVendorCategory] = React.useState<VendorCategory>('Bakery');
  const [neighborhood, setNeighborhood] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function toggleCategory(cat: FoodCategory) {
    setPreferredCategories(prev =>
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat],
    );
  }

  async function submitLogin(loginEmail: string, loginPassword: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error ?? 'Sign in failed.');
        return;
      }
      await onAuthenticated();
    } catch {
      setError('Could not reach Save Bite server.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (mode === 'login') {
      await submitLogin(email, password);
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const body =
        role === 'Customer'
          ? { role, name, email, password, preferredCategories }
          : { role, name, email, password, vendorName, vendorCategory, neighborhood };

      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error ?? 'Could not create account.');
        return;
      }
      await onAuthenticated();
    } catch {
      setError('Could not reach Save Bite server.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#eef5f0] via-[#f7f5f0] to-[#f7f5f0]">
      <header className="border-b border-emerald-900/10 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-900 text-white shadow-xs">
              <Clock3 className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-extrabold tracking-tight text-zinc-900 sm:text-lg">
                Save Bite
              </span>
              <span className="hidden text-xs text-zinc-500 sm:block">
                Smart Surplus-Food Marketplace
              </span>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900">
            <Leaf className="h-3.5 w-3.5 text-emerald-700" />
            <span>Up to 75% Off Before Closing</span>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-12 lg:py-14">
        <section className="space-y-6 lg:col-span-7">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold tracking-wide text-amber-900">
              <Sparkles className="h-3.5 w-3.5" /> Zero Waste • Smart Pricing • QR Pickup
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-zinc-950 sm:text-5xl sm:leading-[1.08]">
              Rescue fresh end-of-day food before{' '}
              <span className="text-emerald-800">closing time.</span>
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-zinc-600 sm:text-base">
              Bakeries, restaurants, cafés, supermarkets, and cloud kitchens list unsold evening food
              with dynamic markdowns and expiry alerts. Customers reserve in seconds, collect with a
              single-use QR pass, and earn rescue rewards.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-2xs">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
                <Store className="h-4 w-4" />
              </div>
              <h2 className="mt-2.5 text-sm font-bold text-zinc-900">1. Stores List Surplus</h2>
              <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                10%–85% off with strict pickup windows and demand-based markdown tips.
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-2xs">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
                <QrCode className="h-4 w-4" />
              </div>
              <h2 className="mt-2.5 text-sm font-bold text-zinc-900">2. Instant QR Pass</h2>
              <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                Stock locks atomically and generates a single-use SB-XXXX counter pass.
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-2xs">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-100 text-sky-800">
                <Leaf className="h-4 w-4" />
              </div>
              <h2 className="mt-2.5 text-sm font-bold text-zinc-900">3. Earn & Save CO₂</h2>
              <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                Verify pickup for loyalty points, NGO fallback routing, and CO₂ tracking.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-900/15 bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                One-Click Demo Access
              </span>
              <span className="font-mono text-[11px] text-zinc-400">Password: savebite123</span>
            </div>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => submitLogin('maya@savebite.local', 'savebite123')}
                className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-left transition hover:bg-emerald-100 disabled:opacity-50"
              >
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-950">
                    <User className="h-3.5 w-3.5 text-emerald-700" /> Customer
                  </div>
                  <div className="mt-0.5 text-[11px] text-emerald-800/80">Browse & QR pass</div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-emerald-700" />
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => submitLogin('hearth@savebite.local', 'savebite123')}
                className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-left transition hover:bg-amber-100 disabled:opacity-50"
              >
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-950">
                    <Store className="h-3.5 w-3.5 text-amber-700" /> Business
                  </div>
                  <div className="mt-0.5 text-[11px] text-amber-900/75">Forecast & verify</div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-amber-700" />
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => submitLogin('admin@savebite.local', 'savebite123')}
                className="flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-left transition hover:bg-zinc-100 disabled:opacity-50"
              >
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-900">
                    <ShieldCheck className="h-3.5 w-3.5 text-zinc-700" /> Admin
                  </div>
                  <div className="mt-0.5 text-[11px] text-zinc-500">Metrics & audit</div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-zinc-600" />
              </button>
            </div>
          </div>
        </section>

        <section className="lg:col-span-5">
          <div className="rounded-3xl border border-zinc-200/90 bg-white p-5 shadow-md sm:p-7">
            <div className="mb-5 flex rounded-xl bg-zinc-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`flex-1 rounded-lg py-2.5 text-xs font-bold transition ${
                  mode === 'login' ? 'bg-white text-zinc-950 shadow-xs' : 'text-zinc-600'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`flex-1 rounded-lg py-2.5 text-xs font-bold transition ${
                  mode === 'register' ? 'bg-white text-zinc-950 shadow-xs' : 'text-zinc-600'
                }`}
              >
                Create Account
              </button>
            </div>

            <div className="mb-4">
              <h2 className="text-lg font-bold text-zinc-950">
                {mode === 'login' ? 'Welcome back' : 'Join Save Bite'}
              </h2>
              <p className="text-xs text-zinc-500">
                {mode === 'login'
                  ? 'Sign in with your account email and password.'
                  : 'Create a Customer or Business partner account in seconds.'}
              </p>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === 'register' && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRole('Customer')}
                      className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition ${
                        role === 'Customer'
                          ? 'border-emerald-700 bg-emerald-50 text-emerald-950'
                          : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50'
                      }`}
                    >
                      <User className="h-3.5 w-3.5" /> Customer
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('Business')}
                      className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition ${
                        role === 'Business'
                          ? 'border-emerald-700 bg-emerald-50 text-emerald-950'
                          : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50'
                      }`}
                    >
                      <Store className="h-3.5 w-3.5" /> Business
                    </button>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-zinc-700">Full Name</label>
                    <input
                      required
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="e.g. Aarav Shah"
                      className="mt-1 w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-700"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="text-xs font-semibold text-zinc-700">Email Address</label>
                <div className="relative mt-1">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-zinc-200 py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-emerald-700"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-700">Password</label>
                <div className="relative mt-1">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                  <input
                    required
                    type="password"
                    minLength={mode === 'register' ? 6 : 1}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder={mode === 'register' ? 'At least 6 characters' : 'Your password'}
                    className="w-full rounded-xl border border-zinc-200 py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-emerald-700"
                  />
                </div>
              </div>

              {mode === 'register' && role === 'Customer' && (
                <div>
                  <div className="text-xs font-semibold text-zinc-700">Preferred Categories</div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {FOOD_CATEGORIES.map(cat => (
                      <button
                        type="button"
                        key={cat}
                        onClick={() => toggleCategory(cat)}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                          preferredCategories.includes(cat)
                            ? 'bg-emerald-900 text-white'
                            : 'border border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {mode === 'register' && role === 'Business' && (
                <div className="space-y-3 rounded-2xl border border-zinc-200 bg-zinc-50/70 p-3.5">
                  <div>
                    <label className="text-xs font-semibold text-zinc-700">Store / Kitchen Name</label>
                    <input
                      required
                      value={vendorName}
                      onChange={e => setVendorName(e.target.value)}
                      placeholder="e.g. Golden Crust Bakery"
                      className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-700"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-semibold text-zinc-700">Business Type</label>
                      <select
                        value={vendorCategory}
                        onChange={e => setVendorCategory(e.target.value as VendorCategory)}
                        className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-emerald-700"
                      >
                        {VENDOR_CATEGORIES.map(vc => (
                          <option key={vc} value={vc}>
                            {vc}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-zinc-700">Neighborhood</label>
                      <input
                        required
                        value={neighborhood}
                        onChange={e => setNeighborhood(e.target.value)}
                        placeholder="e.g. Navrangpura"
                        className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-700"
                      />
                    </div>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="mt-2 flex min-h-[44px] w-full items-center justify-center rounded-xl bg-emerald-900 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-950 disabled:opacity-50"
              >
                {busy ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}
