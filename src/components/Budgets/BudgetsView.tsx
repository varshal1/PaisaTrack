import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Minus,
  PiggyBank,
  Plus,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import { EXPENSE_BUDGET_CATEGORIES } from '../../constants/categories';
import { useFinance } from '../../context/FinanceContext';
import { CategoryName, Transaction } from '../../types/finance';
import {
  calculateMonthlySummary,
  filterTransactionsByMonth,
} from '../../utils/finance';
import {
  formatCurrency,
  formatDate,
  formatMonthYear,
  getCurrencyMeta,
} from '../../utils/format';
import { CategoryIcon } from '../Common/CategoryIcon';

const OVERALL_PRESETS = [40000, 50000, 65000, 80000, 100000];
const CATEGORY_PRESETS = [3000, 5000, 10000, 15000, 25000];

export const BudgetsView: React.FC = () => {
  const { store, setOverallBudget, setCategoryBudget } = useFinance();
  const { transactions, budgets, settings } = store;
  const currency = settings.currency;
  const currencyMeta = getCurrencyMeta(currency);

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  const [overallInput, setOverallInput] = useState(String(budgets.overallMonthly || ''));
  const overallInputRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    setOverallInput(String(budgets.overallMonthly || ''));
  }, [budgets.overallMonthly]);
  const [editingCategory, setEditingCategory] = useState<CategoryName | null>(null);
  const [categoryInput, setCategoryInput] = useState('');
  const [expandedCategory, setExpandedCategory] = useState<CategoryName | null>(null);

  const monthTx = useMemo(
    () => filterTransactionsByMonth(transactions, currentYear, currentMonth),
    [transactions, currentYear, currentMonth]
  );

  const summary = useMemo(() => calculateMonthlySummary(monthTx), [monthTx]);

  const txByCategory = useMemo(() => {
    const map: Partial<Record<CategoryName, Transaction[]>> = {};
    for (const t of monthTx) {
      if (t.type === 'expense') {
        const list = map[t.category] ?? [];
        list.push(t);
        map[t.category] = list;
      }
    }
    return map;
  }, [monthTx]);

  const spentByCategory = useMemo(() => {
    const map: Partial<Record<CategoryName, number>> = {};
    for (const t of monthTx) {
      if (t.type === 'expense') {
        map[t.category] = (map[t.category] ?? 0) + t.amount;
      }
    }
    return map;
  }, [monthTx]);

  const overallBudget = budgets.overallMonthly;
  const overallRemaining = overallBudget - summary.expense;
  const overallPct = overallBudget > 0 ? (summary.expense / overallBudget) * 100 : 0;
  const isOverallExceeded = overallBudget > 0 && summary.expense > overallBudget;

  const totalCategoryAllocated = EXPENSE_BUDGET_CATEGORIES.reduce(
    (sum, cat) => sum + (budgets.categories[cat] ?? 0),
    0
  );

  const exceededCategories = EXPENSE_BUDGET_CATEGORIES.filter((cat) => {
    const limit = budgets.categories[cat] ?? 0;
    const spent = spentByCategory[cat] ?? 0;
    return limit > 0 && spent > limit;
  });

  const handleSaveOverall = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(overallInput);
    setOverallBudget(Number.isFinite(val) && val > 0 ? val : 0);
  };

  const applyOverallPreset = (preset: number) => {
    setOverallInput(String(preset));
    setOverallBudget(preset);
  };

  const startEditCategory = (cat: CategoryName) => {
    setEditingCategory(cat);
    const current = budgets.categories[cat];
    setCategoryInput(current ? String(current) : '5000');
  };

  const saveCategory = (cat: CategoryName, explicitVal?: number) => {
    const val = explicitVal ?? Number(categoryInput);
    setCategoryBudget(cat, Number.isFinite(val) && val > 0 ? val : 0);
    if (explicitVal === undefined) {
      setEditingCategory(null);
    }
  };

  const nudgeCategory = (cat: CategoryName, delta: number) => {
    const current = budgets.categories[cat] ?? 0;
    const next = Math.max(0, current + delta);
    setCategoryBudget(cat, next);
    if (editingCategory === cat) {
      setCategoryInput(String(next));
    }
  };

  return (
    <div className="space-y-6">
      {/* Helpful Empty Budget Prompt */}
      {overallBudget === 0 && totalCategoryAllocated === 0 && (
        <div className="fintech-card border-dashed p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                No budgets created yet.
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Set a budget to manage your monthly spending and get alerted before overspending.
              </p>
            </div>
            <button
              type="button"
              onClick={() => overallInputRef.current?.focus()}
              className="shrink-0 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
            >
              Create Your First Budget
            </button>
          </div>
        </div>
      )}

      {/* Warning Banner */}
      {(isOverallExceeded || exceededCategories.length > 0) && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200/90 bg-gradient-to-r from-rose-50 to-orange-50/70 p-4 shadow-sm dark:border-rose-500/30 dark:from-rose-500/15 dark:to-rose-500/5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div className="text-sm">
            <p className="font-semibold text-rose-950 dark:text-rose-200">
              Spending Warning for {formatMonthYear(currentYear, currentMonth)}
            </p>
            <p className="mt-0.5 text-rose-700 dark:text-rose-300/90">
              {isOverallExceeded &&
                `Your total monthly expenses (${formatCurrency(
                  summary.expense,
                  currency
                )}) exceeded your overall budget (${formatCurrency(overallBudget, currency)}). `}
              {exceededCategories.length > 0 &&
                `Category limits exceeded: ${exceededCategories.join(', ')}.`}
            </p>
          </div>
        </div>
      )}

      {/* Overall Monthly Budget Card */}
      <div className="fintech-card p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                <PiggyBank className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Overall Monthly Budget
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {formatMonthYear(currentYear, currentMonth)} • Allocated across categories:{' '}
                  <strong className="tabular-nums text-slate-700 dark:text-slate-200">
                    {formatCurrency(totalCategoryAllocated, currency)}
                  </strong>
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveOverall} className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                {currencyMeta.symbol}
              </span>
              <input
                ref={overallInputRef}
                type="number"
                min="0"
                step="any"
                value={overallInput}
                onChange={(e) => setOverallInput(e.target.value)}
                placeholder="e.g. 65000"
                aria-label="Overall monthly budget amount"
                className="w-40 sm:w-44 rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-2.5 text-sm font-semibold tabular-nums text-slate-900 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 active:scale-[0.98] transition-all"
            >
              Save Budget
            </button>
          </form>
        </div>

        {/* Quick Presets */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Quick set:
          </span>
          {OVERALL_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => applyOverallPreset(preset)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold tabular-nums transition-all ${
                overallBudget === preset
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {formatCurrency(preset, currency)}
            </button>
          ))}
        </div>

        <div className="mt-5 border-t border-slate-100 pt-5 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-medium text-slate-600 dark:text-slate-300 tabular-nums">
              Spent:{' '}
              <strong className="text-slate-900 dark:text-white">
                {formatCurrency(summary.expense, currency)}
              </strong>{' '}
              {overallBudget > 0 && `of ${formatCurrency(overallBudget, currency)}`}
            </span>
            {overallBudget > 0 ? (
              <span
                className={`font-bold tabular-nums ${
                  overallRemaining >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {overallRemaining >= 0
                  ? `${formatCurrency(overallRemaining, currency)} remaining`
                  : `Exceeded by ${formatCurrency(Math.abs(overallRemaining), currency)}`}
              </span>
            ) : (
              <span className="text-xs text-slate-400">Enter a limit above to track progress</span>
            )}
          </div>

          <div className="relative mt-3 h-3.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="absolute top-0 bottom-0 left-[80%] z-10 w-px bg-slate-300/80 dark:bg-slate-600/80"
              title="80% threshold"
            />
            <div
              className={`progress-fill h-full rounded-full ${
                overallPct > 100
                  ? 'bg-gradient-to-r from-rose-500 to-red-600'
                  : overallPct >= 80
                  ? 'bg-gradient-to-r from-amber-400 to-orange-500'
                  : 'bg-gradient-to-r from-emerald-500 to-teal-500'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, overallPct))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Category Budgets Grid */}
      <div>
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Interactive Category Budgets
            </h3>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Adjust limits with slider, presets, or inspect category transactions
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {EXPENSE_BUDGET_CATEGORIES.map((category) => {
            const limit = budgets.categories[category] ?? 0;
            const spent = spentByCategory[category] ?? 0;
            const catTxs = txByCategory[category] ?? [];
            const pct = limit > 0 ? (spent / limit) * 100 : 0;
            const remaining = limit - spent;
            const over = limit > 0 && spent > limit;
            const near = limit > 0 && !over && pct >= 80;
            const isEditing = editingCategory === category;
            const isExpanded = expandedCategory === category;

            return (
              <div
                key={category}
                className={`fintech-card-interactive flex flex-col justify-between p-5 ${
                  over
                    ? 'border-rose-300/90 ring-1 ring-rose-500/15 dark:border-rose-500/40'
                    : near
                    ? 'border-amber-300/80 dark:border-amber-500/30'
                    : ''
                }`}
              >
                <div>
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <CategoryIcon category={category} />
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                            {category}
                          </h4>
                          {limit > 0 && (
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                over
                                  ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                                  : near
                                  ? 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
                                  : 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                              }`}
                            >
                              {over ? 'Over' : near ? 'Near' : 'On Track'}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          Spent: <strong className="text-slate-700 dark:text-slate-200">{formatCurrency(spent, currency)}</strong>
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        isEditing ? setEditingCategory(null) : startEditCategory(category)
                      }
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                        isEditing
                          ? 'bg-slate-900 text-white dark:bg-slate-700'
                          : 'border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {isEditing ? 'Done' : limit > 0 ? 'Adjust' : 'Set Limit'}
                    </button>
                  </div>

                  {/* Interactive Editor Drawer */}
                  {isEditing ? (
                    <div className="mt-4 space-y-3 rounded-xl border border-slate-100 bg-slate-50/90 p-3.5 dark:border-slate-800 dark:bg-slate-800/50 animate-fade-in">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => nudgeCategory(category, -500)}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          aria-label={`Decrease ${category} budget`}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <div className="relative flex-1">
                          <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                            {currencyMeta.symbol}
                          </span>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={categoryInput}
                            onChange={(e) => setCategoryInput(e.target.value)}
                            placeholder="0"
                            className="w-full rounded-lg border border-slate-200 bg-white pl-6 pr-2.5 py-1.5 text-sm font-semibold tabular-nums text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => nudgeCategory(category, 500)}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          aria-label={`Increase ${category} budget`}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => saveCategory(category)}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                          aria-label={`Save ${category} budget`}
                        >
                          <Check className="h-4 w-4" />
                        </button>
                      </div>

                      {/* Interactive Slider */}
                      <input
                        type="range"
                        min={0}
                        max={40000}
                        step={500}
                        value={Math.min(40000, Number(categoryInput) || 0)}
                        onChange={(e) => {
                          setCategoryInput(e.target.value);
                          setCategoryBudget(category, Number(e.target.value));
                        }}
                        className="fintech-slider w-full bg-slate-200 dark:bg-slate-700"
                        aria-label={`${category} budget slider`}
                      />

                      <div className="flex flex-wrap gap-1.5">
                        {CATEGORY_PRESETS.map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => {
                              setCategoryInput(String(p));
                              saveCategory(category, p);
                            }}
                            className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold tabular-nums text-slate-600 shadow-sm hover:bg-emerald-50 hover:text-emerald-700 dark:bg-slate-900 dark:text-slate-300"
                          >
                            {formatCurrency(p, currency)}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : limit > 0 ? (
                    <div className="mt-4 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                          Cap: {formatCurrency(limit, currency)}
                        </span>
                        <span
                          className={`font-bold tabular-nums ${
                            over
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {over
                            ? `Over by ${formatCurrency(Math.abs(remaining), currency)}`
                            : `${formatCurrency(remaining, currency)} left`}
                        </span>
                      </div>

                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`progress-fill h-full rounded-full ${
                            pct > 100
                              ? 'bg-gradient-to-r from-rose-500 to-red-600'
                              : pct >= 80
                              ? 'bg-gradient-to-r from-amber-400 to-orange-500'
                              : 'bg-gradient-to-r from-emerald-500 to-teal-500'
                          }`}
                          style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                        />
                      </div>

                      {over && (
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Exceeds monthly cap ({pct.toFixed(0)}%)
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="mt-4 text-xs text-slate-400">
                      No monthly limit set — click Set Limit to track
                    </p>
                  )}
                </div>

                {/* Expandable Category Transactions Footer */}
                {catTxs.length > 0 && (
                  <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCategory(isExpanded ? null : category)
                      }
                      className="flex w-full items-center justify-between text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
                    >
                      <span>
                        {catTxs.length} {catTxs.length === 1 ? 'transaction' : 'transactions'} this month
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>

                    {isExpanded && (
                      <div className="mt-2.5 space-y-2 border-t border-slate-100 pt-2.5 dark:border-slate-800 animate-fade-in">
                        {catTxs.map((tx) => (
                          <div
                            key={tx.id}
                            className="flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-medium text-slate-700 dark:text-slate-200">
                                {tx.title}
                              </p>
                              <p className="text-[10px] text-slate-400">
                                {formatDate(tx.date)}
                              </p>
                            </div>
                            <span className="shrink-0 font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                              -{formatCurrency(tx.amount, currency)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
