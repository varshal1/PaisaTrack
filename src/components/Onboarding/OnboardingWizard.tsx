import React, { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Landmark,
  PiggyBank,
  ShieldCheck,
  Sparkles,
  User,
  Wallet,
} from 'lucide-react';
import { CURRENCY_OPTIONS, DEFAULT_CATEGORIES } from '../../constants/categories';
import { useFinance } from '../../context/FinanceContext';
import { CategoryName, CurrencyCode, TransactionType } from '../../types/finance';
import { formatCurrency, getCurrencyMeta, toISODate } from '../../utils/format';

const BUDGET_PRESETS = [15000, 30000, 50000, 75000];

export const OnboardingWizard: React.FC = () => {
  const {
    store,
    updateSettings,
    setOverallBudget,
    addTransaction,
    completeOnboarding,
  } = useFinance();

  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);

  // Step 1: Profile
  const [displayName, setDisplayName] = useState(store.settings.displayName || '');
  const [currency, setCurrency] = useState<CurrencyCode>(store.settings.currency || 'INR');

  // Step 2: Monthly Budget (optional)
  const [wantsBudget, setWantsBudget] = useState(true);
  const [budgetAmount, setBudgetAmount] = useState(
    store.budgets.overallMonthly > 0 ? String(store.budgets.overallMonthly) : ''
  );

  // Step 3: First Transaction (optional)
  const [txType, setTxType] = useState<TransactionType>('income');
  const [txTitle, setTxTitle] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txCategory, setTxCategory] = useState<CategoryName>('Salary');
  const [txDate, setTxDate] = useState(toISODate(new Date()));
  const [txError, setTxError] = useState('');
  const [txSaved, setTxSaved] = useState(false);

  const currencyMeta = getCurrencyMeta(currency);

  const handleStep1Next = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateSettings({
        displayName: displayName.trim() || 'User',
        currency,
      });
      setStep(2);
    } finally {
      setSaving(false);
    }
  };

  const handleStep2Next = async (skip = false) => {
    setSaving(true);
    try {
      if (!skip && wantsBudget) {
        const val = Number(budgetAmount);
        if (Number.isFinite(val) && val > 0) {
          await setOverallBudget(val);
        }
      }
      setStep(3);
    } finally {
      setSaving(false);
    }
  };

  const handleTxTypeChange = (nextType: TransactionType) => {
    setTxType(nextType);
    setTxCategory(nextType === 'income' ? 'Salary' : 'Food');
    setTxError('');
  };

  const handleStep3AddAndContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    setTxError('');

    const trimmed = txTitle.trim();
    const num = Number(txAmount);

    if (!trimmed) {
      setTxError('Please enter a short title (for example, "Monthly Salary" or "Groceries").');
      return;
    }
    if (!Number.isFinite(num) || num <= 0) {
      setTxError('Please enter an amount greater than 0.');
      return;
    }

    setSaving(true);
    try {
      await addTransaction({
        title: trimmed,
        amount: Math.round(num * 100) / 100,
        type: txType,
        category: txCategory,
        date: txDate || toISODate(new Date()),
      });
      setTxSaved(true);
      setStep(4);
    } finally {
      setSaving(false);
    }
  };

  const handleFinish = async () => {
    setSaving(true);
    try {
      await completeOnboarding();
    } finally {
      setSaving(false);
    }
  };

  const progressPct = (step / 4) * 100;

  return (
    <div className="min-h-screen bg-[#F6F8FB] px-4 py-8 text-slate-900 sm:py-12 dark:bg-[#070B14] dark:text-slate-100">
      <div className="mx-auto max-w-2xl">
        {/* Welcome Header */}
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-glow-emerald">
            <Wallet className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Welcome to PaisaTrack!
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Let&apos;s set up your personal finance dashboard in just a minute.
          </p>
        </div>

        {/* Progress Bar */}
        <div className="mb-6">
          <div className="mb-2 flex items-center justify-between text-xs font-semibold">
            <span className="text-emerald-600 dark:text-emerald-400">
              Step {step} of 4
            </span>
            <button
              type="button"
              onClick={() => void handleFinish()}
              disabled={saving}
              className="text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
            >
              Skip setup →
            </button>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
            <div
              className="progress-fill h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Step Card */}
        <div className="fintech-card p-6 sm:p-8 shadow-xl animate-fade-in" key={step}>
          {step === 1 && (
            <form onSubmit={handleStep1Next} className="space-y-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    Step 1 — Set Up Your Profile
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Personalize how PaisaTrack greets you and formats your money
                  </p>
                </div>
              </div>

              <div>
                <label
                  htmlFor="onboard-name"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
                >
                  Display Name
                </label>
                <input
                  id="onboard-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="How should we call you?"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="onboard-currency"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
                >
                  Preferred Currency
                </label>
                <select
                  id="onboard-currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {CURRENCY_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200/70 bg-emerald-50/70 p-3.5 text-xs text-emerald-900 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-200">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>
                  Your profile, transactions, budgets, and goals are strictly private to your
                  account. No other user can view or edit your financial records.
                </span>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors"
                >
                  {saving ? 'Saving...' : 'Continue'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </form>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                  <PiggyBank className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    Step 2 — Set Your Monthly Budget
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Optional: Set a comfortable monthly spending limit to get alerts before overspending
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setWantsBudget(true)}
                  className={`rounded-xl border p-3 text-left text-xs font-semibold transition-all ${
                    wantsBudget
                      ? 'border-emerald-500 bg-emerald-50/70 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-300'
                      : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  Yes, set a monthly limit
                </button>
                <button
                  type="button"
                  onClick={() => setWantsBudget(false)}
                  className={`rounded-xl border p-3 text-left text-xs font-semibold transition-all ${
                    !wantsBudget
                      ? 'border-emerald-500 bg-emerald-50/70 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-300'
                      : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  I&apos;ll decide later
                </button>
              </div>

              {wantsBudget && (
                <div className="space-y-3">
                  <label
                    htmlFor="onboard-budget"
                    className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
                  >
                    Monthly Spending Limit ({currencyMeta.symbol})
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                      {currencyMeta.symbol}
                    </span>
                    <input
                      id="onboard-budget"
                      type="number"
                      min="0"
                      step="any"
                      value={budgetAmount}
                      onChange={(e) => setBudgetAmount(e.target.value)}
                      placeholder="e.g., 30000"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3.5 py-2.5 text-sm font-semibold tabular-nums text-slate-900 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {BUDGET_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setBudgetAmount(String(preset))}
                        className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold tabular-nums text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-emerald-500/15"
                      >
                        {formatCurrency(preset, currency)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => void handleStep2Next(true)}
                    disabled={saving}
                    className="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                  >
                    Skip
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleStep2Next(false)}
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    Continue
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <form onSubmit={handleStep3AddAndContinue} className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    Step 3 — Add Your First Transaction
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Optional: Log your opening income or first expense to bring your dashboard alive
                  </p>
                </div>
              </div>

              {/* Beginner explanation + example */}
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 text-xs sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-800/40">
                <div>
                  <p className="font-bold text-emerald-600 dark:text-emerald-400">
                    + Income (Money Received)
                  </p>
                  <p className="mt-0.5 text-slate-600 dark:text-slate-400">
                    Salary, freelance payments, pocket money, or business earnings.
                  </p>
                  <p className="mt-1 italic text-slate-500">
                    Example: &quot;Monthly Salary&quot; • ₹50,000 • Salary
                  </p>
                </div>
                <div>
                  <p className="font-bold text-rose-600 dark:text-rose-400">
                    - Expense (Money Spent)
                  </p>
                  <p className="mt-0.5 text-slate-600 dark:text-slate-400">
                    Groceries, rent, travel, bills, shopping, or dining out.
                  </p>
                  <p className="mt-1 italic text-slate-500">
                    Example: &quot;Grocery Shopping&quot; • ₹1,200 • Food
                  </p>
                </div>
              </div>

              {/* Type toggle */}
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => handleTxTypeChange('income')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition-all ${
                    txType === 'income'
                      ? 'bg-emerald-500 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <ArrowDownLeft className="h-4 w-4" />
                  Income
                </button>
                <button
                  type="button"
                  onClick={() => handleTxTypeChange('expense')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition-all ${
                    txType === 'expense'
                      ? 'bg-rose-500 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <ArrowUpRight className="h-4 w-4" />
                  Expense
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                    Title
                  </label>
                  <input
                    type="text"
                    value={txTitle}
                    onChange={(e) => setTxTitle(e.target.value)}
                    placeholder={
                      txType === 'income'
                        ? 'e.g., Monthly Salary'
                        : 'e.g., Grocery Shopping'
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                    Amount ({currencyMeta.symbol})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    placeholder={txType === 'income' ? '50000' : '1200'}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm tabular-nums outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                    Category
                  </label>
                  <select
                    value={txCategory}
                    onChange={(e) => setTxCategory(e.target.value as CategoryName)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {DEFAULT_CATEGORIES.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                    Date
                  </label>
                  <input
                    type="date"
                    value={txDate}
                    onChange={(e) => setTxDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              {txError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{txError}</p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    disabled={saving}
                    className="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                  >
                    Skip
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {saving ? 'Adding...' : 'Add & Continue'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </form>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    Step 4 — Explore Your Dashboard
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {txSaved
                      ? 'Great job adding your first entry! Here is how your dashboard works:'
                      : 'Here is a quick tour of everything inside PaisaTrack:'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5">
                <div className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                  <Landmark className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <div className="text-xs leading-relaxed">
                    <p className="font-bold text-slate-900 dark:text-white">
                      Balance, Income, Expenses & Savings Cards
                    </p>
                    <p className="mt-0.5 text-slate-600 dark:text-slate-400">
                      Your <strong>Total Balance</strong> shows total income minus total expenses.
                      The monthly cards show how much you earned, spent, and saved this month.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                  <BarChart3 className="mt-0.5 h-5 w-5 shrink-0 text-sky-600 dark:text-sky-400" />
                  <div className="text-xs leading-relaxed">
                    <p className="font-bold text-slate-900 dark:text-white">
                      Monthly Reports & Spending Charts
                    </p>
                    <p className="mt-0.5 text-slate-600 dark:text-slate-400">
                      Visual charts update automatically as you add entries, showing which
                      categories (like Food, Rent, or Travel) take the biggest share of your money.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                  <PiggyBank className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
                  <div className="text-xs leading-relaxed">
                    <p className="font-bold text-slate-900 dark:text-white">
                      Category Budgets & Savings Goals
                    </p>
                    <p className="mt-0.5 text-slate-600 dark:text-slate-400">
                      Open the <strong>Budgets</strong> tab anytime to set limits for individual
                      categories like Food or Shopping, and receive gentle warnings if you go over.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => void handleFinish()}
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:from-emerald-500 hover:to-teal-500 disabled:opacity-60"
                >
                  {saving ? 'Opening...' : 'Go to My Dashboard'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
