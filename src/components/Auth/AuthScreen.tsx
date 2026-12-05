import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Cloud,
  Database,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  TrendingUp,
  User,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { PaisaTrackLogo } from '../Common/PaisaTrackLogo';

const SPARK_BARS = [38, 56, 48, 72, 64, 88, 100];

export const AuthScreen: React.FC = () => {
  const { store, login, register, toggleTheme } = useFinance();
  const [mode, setMode] = useState<'login' | 'register'>('login');

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const passwordScore = (() => {
    let score = 0;
    if (password.length >= 8) score += 1;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
    if (/\d/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;
    return score;
  })();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register({
          email: email.trim(),
          password,
          displayName: displayName.trim(),
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-center overflow-hidden bg-gradient-to-br from-[#F4F9F7] via-[#F8FAFC] to-[#ECFDF5] px-4 py-10 text-slate-900 sm:px-6 lg:px-8 dark:from-[#060B16] dark:via-[#0A1122] dark:to-[#071A17] dark:text-slate-100">
      {/* Subtle Gen Z Ambient Mesh Glow & Dot Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          className="absolute inset-0 opacity-[0.35] dark:opacity-[0.16]"
          style={{
            backgroundImage:
              'radial-gradient(rgba(16, 185, 129, 0.24) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
          }}
        />
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-emerald-400/20 blur-3xl dark:bg-emerald-500/15" />
        <div className="absolute right-0 top-1/4 h-80 w-80 rounded-full bg-teal-300/20 blur-3xl dark:bg-teal-400/10" />
        <div className="absolute -bottom-24 left-1/3 h-80 w-80 rounded-full bg-slate-900/5 blur-3xl dark:bg-indigo-500/10" />
      </div>

      {/* Theme Toggle */}
      <button
        type="button"
        onClick={toggleTheme}
        className="fixed right-5 top-5 z-20 flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/80 bg-white/85 text-slate-600 shadow-sm backdrop-blur-md transition-all hover:scale-105 hover:bg-white dark:border-slate-800 dark:bg-slate-900/85 dark:text-slate-300 dark:hover:bg-slate-900"
        aria-label="Toggle color theme"
      >
        {store.settings.theme === 'dark' ? (
          <Sun className="h-[18px] w-[18px] text-amber-400" />
        ) : (
          <Moon className="h-[18px] w-[18px]" />
        )}
      </button>

      <div className="relative z-10 mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left Gen Z Fintech Hero Section */}
        <div className="space-y-7 lg:col-span-6 animate-fade-in">
          {/* Brand Identity */}
          <div className="flex flex-wrap items-center justify-between gap-3 pr-12 lg:pr-0">
            <PaisaTrackLogo size="lg" showTagline />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-white/80 px-3 py-1 text-[11px] font-semibold text-emerald-700 shadow-sm backdrop-blur-md dark:border-emerald-400/20 dark:bg-slate-900/75 dark:text-emerald-300">
              <Sparkles className="h-3 w-3 text-emerald-500" />
              Next-Gen Money OS
            </span>
          </div>

          {/* Main Headline with Subtle Gradient Glow */}
          <div className="relative">
            <div
              aria-hidden="true"
              className="pointer-events-none -inset-x-6 -inset-y-4 absolute rounded-3xl bg-gradient-to-r from-emerald-400/20 via-teal-300/15 to-transparent blur-2xl dark:from-emerald-500/15 dark:via-teal-400/10"
            />
            <h1 className="relative font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-950 sm:text-5xl dark:text-white">
              Your Money.{' '}
              <span className="bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 bg-clip-text text-transparent dark:from-emerald-400 dark:via-teal-300 dark:to-emerald-400">
                Your Rules.
              </span>{' '}
              Your Growth.
            </h1>
          </div>

          {/* Hero Description */}
          <p className="max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300/90">
            Track your spending, level up your savings, and take control of your financial game —
            all in one place.
          </p>

          {/* Gen Z Floating Fintech Visual Cluster (Decorative UI Preview) */}
          <div
            aria-hidden="true"
            className="relative rounded-3xl border border-emerald-500/20 bg-gradient-to-br from-[#0B1324] via-[#0F1B33] to-[#0B2922] p-5 text-white shadow-2xl shadow-emerald-950/15"
          >
            {/* Floating Rupee Coin & Growth Pill */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 animate-float-slow">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 font-display text-sm font-extrabold text-slate-950 shadow-glow-emerald">
                  ₹
                </div>
                <div>
                  <p className="text-[11px] font-medium text-emerald-200/80">Smart Snapshot</p>
                  <p className="font-display text-sm font-bold tracking-tight text-white">
                    Clean ₹0 Start
                  </p>
                </div>
              </div>

              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-3 py-1 text-xs font-bold text-emerald-300 animate-float-delayed">
                <TrendingUp className="h-3.5 w-3.5" />
                +24.8% Savings Boost
              </div>
            </div>

            {/* Mini Chart Bars + Savings Goal Indicator */}
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-end">
              <div className="sm:col-span-7">
                <div className="flex h-14 items-end gap-1.5">
                  {SPARK_BARS.map((height, idx) => (
                    <div
                      key={idx}
                      className="flex-1 rounded-t-md bg-gradient-to-t from-emerald-600/80 via-emerald-400 to-emerald-200 transition-all duration-300 hover:opacity-100"
                      style={{
                        height: `${height}%`,
                        opacity: idx === SPARK_BARS.length - 1 ? 1 : 0.65 + idx * 0.05,
                      }}
                    />
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-3 backdrop-blur-md sm:col-span-5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-300">Goal Pulse</span>
                  <span className="font-bold text-emerald-300 tabular-nums">78%</span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div className="h-full w-[78%] rounded-full bg-gradient-to-r from-emerald-400 to-teal-300" />
                </div>
              </div>
            </div>
          </div>

          {/* Two Redesigned Feature Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Card 1 — Your Money, Your Privacy */}
            <div className="group rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-card backdrop-blur-xl transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-emerald-400/60 hover:shadow-card-hover dark:border-slate-800/90 dark:bg-slate-900/85 dark:hover:border-emerald-500/40">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/15 to-teal-500/20 text-emerald-600 ring-1 ring-emerald-500/20 transition-transform duration-300 group-hover:scale-110 dark:text-emerald-400">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  Your Money, Your Privacy
                </h2>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Your financial data stays yours. Secure authentication and isolated accounts keep
                everything private.
              </p>
            </div>

            {/* Card 2 — Always in Sync */}
            <div className="group rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-card backdrop-blur-xl transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-emerald-400/60 hover:shadow-card-hover dark:border-slate-800/90 dark:bg-slate-900/85 dark:hover:border-emerald-500/40">
              <div className="flex items-center gap-3">
                <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-900 to-emerald-800 text-emerald-300 ring-1 ring-emerald-500/25 transition-transform duration-300 group-hover:scale-110 dark:from-emerald-500/20 dark:to-teal-500/20 dark:text-emerald-300">
                  <Database className="h-4 w-4" />
                  <Cloud className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full bg-white p-0.5 text-emerald-600 shadow-sm dark:bg-slate-900 dark:text-emerald-400" />
                </div>
                <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  Always in Sync
                </h2>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Your transactions stay synced securely across your devices with Supabase PostgreSQL.
              </p>
            </div>
          </div>
        </div>

        {/* Right Auth Card (Preserved Logic & Controls) */}
        <div className="lg:col-span-6 animate-slide-up">
          <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-2xl shadow-slate-900/5 backdrop-blur-xl sm:p-8 dark:border-slate-800/90 dark:bg-slate-900/90 dark:shadow-black/40">
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`rounded-lg py-2.5 text-sm font-semibold transition-all ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`rounded-lg py-2.5 text-sm font-semibold transition-all ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
                  >
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="auth-name"
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g., Priya Nair"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={mode === 'register' ? 8 : 1}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === 'register' ? 'Minimum 8 characters' : 'Enter your password'
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-10 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                {mode === 'register' && password.length > 0 && (
                  <div className="mt-2 space-y-1">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((level) => (
                        <div
                          key={level}
                          className={`h-1.5 rounded-full transition-colors ${
                            passwordScore >= level
                              ? passwordScore >= 3
                                ? 'bg-emerald-500'
                                : 'bg-amber-500'
                              : 'bg-slate-200 dark:bg-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {password.length < 8
                        ? 'Use at least 8 characters'
                        : passwordScore >= 3
                        ? 'Strong password'
                        : 'Add uppercase, numbers, or symbols for extra security'}
                    </p>
                  </div>
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:from-emerald-500 hover:to-teal-500 disabled:opacity-60 transition-all"
              >
                {submitting
                  ? mode === 'login'
                    ? 'Signing in...'
                    : 'Creating account...'
                  : mode === 'login'
                  ? 'Sign In to PaisaTrack'
                  : 'Create Free Account'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              <span>Your new account starts clean at ₹0 with guided setup</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
