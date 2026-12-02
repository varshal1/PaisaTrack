import React, { useEffect, useState } from 'react';
import {
  Check,
  Database,
  KeyRound,
  LogOut,
  Moon,
  RotateCcw,
  Sun,
  Trash2,
  User,
} from 'lucide-react';
import { CURRENCY_OPTIONS } from '../../constants/categories';
import { useFinance } from '../../context/FinanceContext';
import { api } from '../../services/api';
import { CurrencyCode, ThemeMode } from '../../types/finance';
import { getCurrencyMeta } from '../../utils/format';
import { ConfirmModal } from '../Common/ConfirmModal';

export const SettingsView: React.FC = () => {
  const {
    user,
    store,
    updateSettings,
    setOverallBudget,
    changePassword,
    logout,
    clearDemoData,
    clearAllData,
    restoreDemoData,
  } = useFinance();

  const [displayName, setDisplayName] = useState(store.settings.displayName);
  const [monthlyBudget, setMonthlyBudget] = useState(
    String(store.budgets.overallMonthly || '')
  );
  const [currency, setCurrency] = useState<CurrencyCode>(store.settings.currency);
  const [theme, setTheme] = useState<ThemeMode>(store.settings.theme);
  const [confirmMode, setConfirmMode] = useState<'demo' | 'all' | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);

  useEffect(() => {
    setDisplayName(store.settings.displayName);
    setMonthlyBudget(String(store.budgets.overallMonthly || ''));
    setCurrency(store.settings.currency);
    setTheme(store.settings.theme);
  }, [store.settings, store.budgets.overallMonthly]);

  const currencyMeta = getCurrencyMeta(currency);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      displayName: displayName.trim() || 'User',
      currency,
      theme,
    });
    const budgetVal = Number(monthlyBudget);
    if (Number.isFinite(budgetVal) && budgetVal >= 0) {
      setOverallBudget(budgetVal);
    }
  };

  const handleThemeSelect = (nextTheme: ThemeMode) => {
    setTheme(nextTheme);
    updateSettings({ theme: nextTheme });
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters long.');
      return;
    }
    setPasswordSaving(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Failed to update password');
    } finally {
      setPasswordSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Profile & Preferences Form */}
      <form onSubmit={handleSaveProfile} className="fintech-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Account & Financial Preferences
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Signed in as <strong className="text-slate-700 dark:text-slate-200">{user?.email}</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-rose-500/10 dark:hover:text-rose-400 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>

        <div className="mt-5 space-y-5">
          <div>
            <label
              htmlFor="settings-name"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
            >
              Display Name
            </label>
            <input
              id="settings-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your name"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="settings-budget"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
              >
                Monthly Overall Budget ({currencyMeta.symbol})
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                  {currencyMeta.symbol}
                </span>
                <input
                  id="settings-budget"
                  type="number"
                  min="0"
                  step="any"
                  value={monthlyBudget}
                  onChange={(e) => setMonthlyBudget(e.target.value)}
                  placeholder="65000"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3.5 py-2.5 text-sm font-semibold tabular-nums text-slate-900 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="settings-currency"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
              >
                Currency Format
              </label>
              <select
                id="settings-currency"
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
          </div>

          {/* Theme Selector */}
          <div>
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Appearance Theme
            </span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleThemeSelect('light')}
                className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition-all ${
                  theme === 'light'
                    ? 'border-emerald-500 bg-emerald-50/70 text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-300'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Sun className="h-[18px] w-[18px] text-amber-500" />
                  <span className="text-sm font-semibold">Light Mode</span>
                </div>
                {theme === 'light' && <Check className="h-4 w-4 text-emerald-600" />}
              </button>

              <button
                type="button"
                onClick={() => handleThemeSelect('dark')}
                className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition-all ${
                  theme === 'dark'
                    ? 'border-emerald-500 bg-emerald-50/70 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Moon className="h-[18px] w-[18px] text-indigo-400" />
                  <span className="text-sm font-semibold">Dark Mode</span>
                </div>
                {theme === 'dark' && <Check className="h-4 w-4 text-emerald-500" />}
              </button>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors"
            >
              Save Settings
            </button>
          </div>
        </div>
      </form>

      {/* Security / Change Password Card */}
      <form onSubmit={handlePasswordSubmit} className="fintech-card p-6">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Security & Password
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Updating your password rotates your session token and signs out other sessions
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="sec-current-pw"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
            >
              Current Password
            </label>
            <input
              id="sec-current-pw"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="sec-new-pw"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
            >
              New Password (min 8 chars)
            </label>
            <input
              id="sec-new-pw"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>

        {passwordError && (
          <p className="mt-3 text-xs font-medium text-rose-600 dark:text-rose-400">
            {passwordError}
          </p>
        )}

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={passwordSaving}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            {passwordSaving ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>

      {/* Data Management Card */}
      <div className="fintech-card p-6">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {api.isCloudSupabase ? 'Cloud Database Management' : 'SQLite Database Management'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Persisted in {api.isCloudSupabase ? 'Supabase PostgreSQL' : 'your local SQLite database'} ({store.transactions.length} transactions,{' '}
              {store.goals.length} goals)
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {store.isDemoData && (
            <button
              type="button"
              onClick={() => setConfirmMode('demo')}
              className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
            >
              <Trash2 className="h-4 w-4" />
              Clear Demo Data
            </button>
          )}

          <button
            type="button"
            onClick={() => setConfirmMode('all')}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400"
          >
            <Trash2 className="h-4 w-4" />
            Clear All Data
          </button>

          <button
            type="button"
            onClick={restoreDemoData}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <RotateCcw className="h-4 w-4" />
            Restore Sample Demo Data
          </button>
        </div>
      </div>

      <ConfirmModal
        isOpen={confirmMode !== null}
        title={confirmMode === 'demo' ? 'Clear Sample Demo Data' : 'Clear All Financial Data'}
        message={
          confirmMode === 'demo'
            ? 'This will remove all sample transactions, budgets, recurring rules, and goals from your account while keeping your profile settings.'
            : 'This will permanently erase all saved transactions, budgets, recurring rules, and goals from your database account.'
        }
        confirmLabel={confirmMode === 'demo' ? 'Clear Demo Data' : 'Erase Everything'}
        tone={confirmMode === 'demo' ? 'warning' : 'danger'}
        onConfirm={() => {
          if (confirmMode === 'demo') {
            clearDemoData();
          } else {
            clearAllData();
          }
          setConfirmMode(null);
        }}
        onCancel={() => setConfirmMode(null)}
      />
    </div>
  );
};
