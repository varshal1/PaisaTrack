import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { DEFAULT_CATEGORIES } from '../../constants/categories';
import { useFinance } from '../../context/FinanceContext';
import { CategoryName, Transaction, TransactionType } from '../../types/finance';
import {
  exportTransactionsToCSV,
  formatCurrency,
  formatDate,
} from '../../utils/format';
import { CategoryIcon } from '../Common/CategoryIcon';
import { ConfirmModal } from '../Common/ConfirmModal';
import { EmptyState } from '../Common/EmptyState';

interface TransactionsViewProps {
  onAddTransaction: () => void;
  onEditTransaction: (tx: Transaction) => void;
}

type SortOption = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  onAddTransaction,
  onEditTransaction,
}) => {
  const { store, deleteTransaction, notify } = useFinance();
  const { transactions, settings } = store;
  const currency = settings.currency;

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | CategoryName>('all');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('date-desc');
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);

  const availableMonths = useMemo(() => {
    const keys = new Set<string>();
    transactions.forEach((t) => keys.add(t.date.slice(0, 7)));
    return Array.from(keys).sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions
      .filter((t) => {
        if (typeFilter !== 'all' && t.type !== typeFilter) return false;
        if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
        if (monthFilter !== 'all' && !t.date.startsWith(monthFilter)) return false;
        if (q) {
          const hay = `${t.title} ${t.category} ${t.notes ?? ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'date-asc':
            return a.date.localeCompare(b.date);
          case 'amount-desc':
            return b.amount - a.amount;
          case 'amount-asc':
            return a.amount - b.amount;
          case 'date-desc':
          default:
            return b.date.localeCompare(a.date);
        }
      });
  }, [transactions, search, typeFilter, categoryFilter, monthFilter, sortBy]);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const t of filtered) {
      if (t.type === 'income') income += t.amount;
      else expense += t.amount;
    }
    return { income, expense, net: income - expense };
  }, [filtered]);

  const handleExportCSV = () => {
    if (filtered.length === 0) {
      notify('No transactions to export', 'warning');
      return;
    }
    exportTransactionsToCSV(filtered, currency);
    notify(`Exported ${filtered.length} transactions to CSV`);
  };

  const resetFilters = () => {
    setSearch('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setMonthFilter('all');
    setSortBy('date-desc');
  };

  const hasActiveFilters =
    search !== '' || typeFilter !== 'all' || categoryFilter !== 'all' || monthFilter !== 'all';

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="fintech-card p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, category, or notes..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | TransactionType)}
            aria-label="Filter by type"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-emerald-500 md:col-span-2 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="all">All Types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | CategoryName)}
            aria-label="Filter by category"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-emerald-500 md:col-span-2 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="all">All Categories</option>
            {DEFAULT_CATEGORIES.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            aria-label="Filter by month"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-emerald-500 md:col-span-2 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="all">All Months</option>
            {availableMonths.map((key) => {
              const [y, m] = key.split('-').map(Number);
              const label = new Date(y, m - 1, 1).toLocaleDateString('en-IN', {
                month: 'short',
                year: 'numeric',
              });
              return (
                <option key={key} value={key}>
                  {label}
                </option>
              );
            })}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort transactions"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-emerald-500 md:col-span-2 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="date-desc">Newest First</option>
            <option value="date-asc">Oldest First</option>
            <option value="amount-desc">Highest Amount</option>
            <option value="amount-asc">Lowest Amount</option>
          </select>
        </div>

        {/* Summary & Actions Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
            <span className="text-slate-500 dark:text-slate-400">
              Showing <strong className="text-slate-900 dark:text-white">{filtered.length}</strong>{' '}
              entries
            </span>
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold tabular-nums">
              Income: {formatCurrency(totals.income, currency)}
            </span>
            <span className="text-rose-600 dark:text-rose-400 font-semibold tabular-nums">
              Expenses: {formatCurrency(totals.expense, currency)}
            </span>
            <span className="text-slate-700 dark:text-slate-200 font-semibold tabular-nums">
              Net: {formatCurrency(totals.net, currency, { showSign: true })}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={onAddTransaction}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              New
            </button>
          </div>
        </div>
      </div>

      {/* Empty States or List */}
      {transactions.length === 0 ? (
        <EmptyState
          icon={ArrowLeftRight}
          title="You haven't added any transactions yet."
          description="Add your first transaction to start tracking your money."
          actionLabel="Add Your First Transaction"
          onAction={onAddTransaction}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching transactions"
          description="Try adjusting your search keywords, category, or month filters."
          actionLabel="Clear Filters"
          onAction={resetFilters}
        />
      ) : (
        <div className="fintech-card overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                  <th className="px-5 py-3.5">Transaction</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5 text-right">Amount</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
                {filtered.map((tx) => (
                  <tr
                    key={tx.id}
                    className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <CategoryIcon category={tx.category} size="sm" />
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {tx.title}
                          </p>
                          {tx.notes && (
                            <p className="max-w-xs truncate text-xs text-slate-500 dark:text-slate-400">
                              {tx.notes}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <CategoryIcon category={tx.category} showLabel />
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300 tabular-nums">
                      {formatDate(tx.date)}
                    </td>
                    <td
                      className={`px-4 py-3.5 text-right font-bold tabular-nums ${
                        tx.type === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatCurrency(tx.amount, currency)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditTransaction(tx)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                          aria-label={`Edit ${tx.title}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(tx)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                          aria-label={`Delete ${tx.title}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
            {filtered.map((tx) => (
              <div key={tx.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <CategoryIcon category={tx.category} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {tx.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {tx.category} • {formatDate(tx.date)}
                      </p>
                      {tx.notes && (
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {tx.notes}
                        </p>
                      )}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 text-sm font-bold tabular-nums ${
                      tx.type === 'income'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatCurrency(tx.amount, currency)}
                  </span>
                </div>
                <div className="mt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => onEditTransaction(tx)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(tx)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 dark:border-rose-500/30 dark:text-rose-400"
                  >
                    <Trash2 className="h-3 w-3" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Transaction"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (deleteTarget) {
            deleteTransaction(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
