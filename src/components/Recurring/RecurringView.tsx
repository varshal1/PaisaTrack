import React, { useState } from 'react';
import { Pause, Play, Plus, Repeat, Trash2, Zap, X } from 'lucide-react';
import { DEFAULT_CATEGORIES } from '../../constants/categories';
import { useFinance } from '../../context/FinanceContext';
import {
  CategoryName,
  RecurringFrequency,
  RecurringTransaction,
  TransactionType,
} from '../../types/finance';
import { formatCurrency, formatDate, getCurrencyMeta, toISODate } from '../../utils/format';
import { CategoryIcon } from '../Common/CategoryIcon';
import { ConfirmModal } from '../Common/ConfirmModal';
import { EmptyState } from '../Common/EmptyState';

export const RecurringView: React.FC = () => {
  const {
    store,
    addRecurring,
    updateRecurring,
    deleteRecurring,
    runRecurringNow,
  } = useFinance();
  const { recurring, settings } = store;
  const currency = settings.currency;
  const currencyMeta = getCurrencyMeta(currency);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RecurringTransaction | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RecurringTransaction | null>(null);

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [category, setCategory] = useState<CategoryName>('Bills');
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly');
  const [nextDueDate, setNextDueDate] = useState(toISODate(new Date()));
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setAmount('');
    setType('expense');
    setCategory('Bills');
    setFrequency('monthly');
    setNextDueDate(toISODate(new Date()));
    setNotes('');
    setError('');
    setModalOpen(true);
  };

  const openEdit = (item: RecurringTransaction) => {
    setEditing(item);
    setTitle(item.title);
    setAmount(String(item.amount));
    setType(item.type);
    setCategory(item.category);
    setFrequency(item.frequency);
    setNextDueDate(item.nextDueDate);
    setNotes(item.notes ?? '');
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!title.trim()) {
      setError('Please enter a title.');
      return;
    }
    if (!Number.isFinite(num) || num <= 0) {
      setError('Amount must be greater than 0.');
      return;
    }

    const payload = {
      title: title.trim(),
      amount: Math.round(num * 100) / 100,
      type,
      category,
      frequency,
      nextDueDate,
      notes: notes.trim() || undefined,
      active: editing ? editing.active : true,
    };

    if (editing) {
      updateRecurring(editing.id, payload);
    } else {
      addRecurring(payload);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="fintech-card flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Automated Income & Bills
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Active rules automatically log transactions when their due date arrives
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Recurring Rule
        </button>
      </div>

      {recurring.length === 0 ? (
        <EmptyState
          icon={Repeat}
          title="No recurring transactions yet"
          description="Set up salary credits, rent, SIPs, or OTT subscriptions so you never miss logging them."
          actionLabel="Create Recurring Rule"
          onAction={openAdd}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {recurring.map((item) => (
            <div
              key={item.id}
              className={`fintech-card-interactive p-5 ${
                item.active ? '' : 'opacity-70'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <CategoryIcon category={item.category} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate font-display text-sm font-bold text-slate-900 dark:text-white">
                        {item.title}
                      </h3>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          item.active
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                            : 'bg-slate-500/10 text-slate-500'
                        }`}
                      >
                        {item.active ? 'Active' : 'Paused'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {item.category} •{' '}
                      <span className="capitalize">{item.frequency}</span> • Next:{' '}
                      {formatDate(item.nextDueDate)}
                    </p>
                    {item.notes && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {item.notes}
                      </p>
                    )}
                  </div>
                </div>
                <span
                  className={`shrink-0 text-base font-bold tabular-nums ${
                    item.type === 'income'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {item.type === 'income' ? '+' : '-'}
                  {formatCurrency(item.amount, currency)}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => runRecurringNow(item.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-400"
                >
                  <Zap className="h-3.5 w-3.5" />
                  Log Now
                </button>
                <button
                  type="button"
                  onClick={() => updateRecurring(item.id, { active: !item.active })}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {item.active ? (
                    <>
                      <Pause className="h-3.5 w-3.5" /> Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" /> Resume
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(item)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                  aria-label={`Delete ${item.title}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {editing ? 'Edit Recurring Rule' : 'Add Recurring Transaction'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setType('expense')}
                  className={`rounded-lg py-2 text-sm font-semibold ${
                    type === 'expense'
                      ? 'bg-rose-500 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Expense
                </button>
                <button
                  type="button"
                  onClick={() => setType('income')}
                  className={`rounded-lg py-2 text-sm font-semibold ${
                    type === 'income'
                      ? 'bg-emerald-500 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Income
                </button>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                  Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., House Rent, Broadband Bill"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                    Amount ({currencyMeta.symbol}) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm tabular-nums outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                    Frequency
                  </label>
                  <select
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value as RecurringFrequency)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as CategoryName)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {DEFAULT_CATEGORIES.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                    Next Due Date
                  </label>
                  <input
                    type="date"
                    value={nextDueDate}
                    onChange={(e) => setNextDueDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                  Notes
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional details..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  {editing ? 'Save Rule' : 'Create Rule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Recurring Rule"
        message={`Stop and remove "${deleteTarget?.title}"? Existing logged transactions will remain in your history.`}
        confirmLabel="Remove"
        onConfirm={() => {
          if (deleteTarget) {
            deleteRecurring(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
