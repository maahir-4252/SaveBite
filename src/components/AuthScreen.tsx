'use client';

import React from 'react';
import { Clock3, Lock, Mail, ShieldCheck, Store, User } from 'lucide-react';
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
    <div className="min-h-screen bg-[#faf9f6] px-4 py-10">
      <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-2 lg:items-center">
        <div className="space-y-5">
          <div className="inline-flex items-center gap-2.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-900">
            <Clock3 className="h-4 w-4" /> Save Bite Surplus-Food Marketplace
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
            Rescue fresh end-of-day food before closing time.
          </h1>
          <p className="text-sm leading-relaxed text-zinc-600">
            Bakeries, restaurants, cafés, supermarkets, and cloud kitchens list excess inventory with
            dynamic pricing and expiry alerts. Nearby customers reserve discounted lots with single-use
            QR pickup passes and earn loyalty points.
          </p>

          <div className="rounded-2xl border border-zinc-200 bg-white p-4 space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Quick Demo Sign-In (Password: savebite123)
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => submitLogin('maya@savebite.local', 'savebite123')}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 disabled:opacity-50"
              >
                <User className="h-3.5 w-3.5" /> Customer
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => submitLogin('hearth@savebite.local', 'savebite123')}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
              >
                <Store className="h-3.5 w-3.5" /> Business
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => submitLogin('admin@savebite.local', 'savebite123')}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-100 px-3 py-2 text-xs font-semibold text-zinc-900 hover:bg-zinc-200 disabled:opacity-50"
              >
                <ShieldCheck className="h-3.5 w-3.5" /> Admin
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs">
          <div className="mb-5 flex rounded-xl bg-zinc-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
                mode === 'login' ? 'bg-white text-zinc-900 shadow-2xs' : 'text-zinc-600'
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
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
                mode === 'register' ? 'bg-white text-zinc-900 shadow-2xs' : 'text-zinc-600'
              }`}
            >
              Create Account
            </button>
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
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold ${
                      role === 'Customer'
                        ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                        : 'border-zinc-200 text-zinc-600'
                    }`}
                  >
                    <User className="h-3.5 w-3.5" /> Customer
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('Business')}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold ${
                      role === 'Business'
                        ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                        : 'border-zinc-200 text-zinc-600'
                    }`}
                  >
                    <Store className="h-3.5 w-3.5" /> Business
                  </button>
                </div>

                <div>
                  <label className="text-xs font-medium text-zinc-700">Full Name</label>
                  <input
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="e.g. Aarav Shah"
                    className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-emerald-700"
                  />
                </div>
              </>
            )}

            <div>
              <label className="text-xs font-medium text-zinc-700">Email</label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-zinc-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-emerald-700"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-700">Password</label>
              <div className="relative mt-1">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  required
                  type="password"
                  minLength={mode === 'register' ? 6 : 1}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'At least 6 characters' : 'Your password'}
                  className="w-full rounded-xl border border-zinc-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-emerald-700"
                />
              </div>
            </div>

            {mode === 'register' && role === 'Customer' && (
              <div>
                <div className="text-xs font-medium text-zinc-700">Preferred Categories</div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {FOOD_CATEGORIES.map(cat => (
                    <button
                      type="button"
                      key={cat}
                      onClick={() => toggleCategory(cat)}
                      className={`rounded-full px-3 py-1 text-xs font-medium ${
                        preferredCategories.includes(cat)
                          ? 'bg-emerald-800 text-white'
                          : 'border border-zinc-200 bg-zinc-50 text-zinc-700'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {mode === 'register' && role === 'Business' && (
              <div className="space-y-3 rounded-xl border border-zinc-100 bg-zinc-50 p-3">
                <div>
                  <label className="text-xs font-medium text-zinc-700">Store / Kitchen Name</label>
                  <input
                    required
                    value={vendorName}
                    onChange={e => setVendorName(e.target.value)}
                    placeholder="e.g. Golden Crust Bakery"
                    className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs font-medium text-zinc-700">Business Type</label>
                    <select
                      value={vendorCategory}
                      onChange={e => setVendorCategory(e.target.value as VendorCategory)}
                      className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-2.5 py-2 text-sm"
                    >
                      {VENDOR_CATEGORIES.map(vc => (
                        <option key={vc} value={vc}>
                          {vc}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-zinc-700">Neighborhood</label>
                    <input
                      required
                      value={neighborhood}
                      onChange={e => setNeighborhood(e.target.value)}
                      placeholder="e.g. Navrangpura"
                      className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-emerald-800 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-900 disabled:opacity-50"
            >
              {busy ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
