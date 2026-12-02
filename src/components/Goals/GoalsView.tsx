import React, { useState } from 'react';
import { Calendar, CheckCircle2, Plus, Target, Trash2, X } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { SavingsGoal } from '../../types/finance';
import { formatCurrency, formatDate, getCurrencyMeta, toISODate } from '../../utils/format';
import { ConfirmModal } from '../Common/ConfirmModal';
import { EmptyState } from '../Common/EmptyState';

const GOAL_COLORS = ['#10B981', '#0EA5E9', '#8B5CF6', '#F59E0B', '#EC4899', '#14B8A6'];

export const GoalsView: React.FC = () => {
  const { store, addGoal, updateGoal, adjustGoalFunds, deleteGoal } = useFinance();
  const { goals, settings } = store;
  const currency = settings.currency;
  const currencyMeta = getCurrencyMeta(currency);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SavingsGoal | null>(null);
  const [fundsGoal, setFundsGoal] = useState<SavingsGoal | null>(null);
  const [fundsMode, setFundsMode] = useState<'add' | 'withdraw'>('add');
  const [fundsAmount, setFundsAmount] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<SavingsGoal | null>(null);

  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('');
  const [targetDate, setTargetDate] = useState(toISODate(new Date()));
  const [color, setColor] = useState(GOAL_COLORS[0]);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const openAdd = () => {
    setEditing(null);
    setName('');
    setTargetAmount('');
    setCurrentAmount('0');
    const nextYear = new Date();
    nextYear.setMonth(nextYear.getMonth() + 6);
    setTargetDate(toISODate(nextYear));
    setColor(GOAL_COLORS[0]);
    setNotes('');
    setError('');
    setModalOpen(true);
  };

  const openEdit = (g: SavingsGoal) => {
    setEditing(g);
    setName(g.name);
    setTargetAmount(String(g.targetAmount));
    setCurrentAmount(String(g.currentAmount));
    setTargetDate(g.targetDate);
    setColor(g.color);
    setNotes(g.notes ?? '');
    setError('');
    setModalOpen(true);
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(targetAmount);
    const current = Number(currentAmount || 0);

    if (!name.trim()) {
      setError('Please enter a goal name.');
      return;
    }
    if (!Number.isFinite(target) || target <= 0) {
      setError('Target amount must be greater than 0.');
      return;
    }
    if (!Number.isFinite(current) || current < 0) {
      setError('Saved amount cannot be negative.');
      return;
    }

    const payload = {
      name: name.trim(),
      targetAmount: target,
      currentAmount: current,
      targetDate,
      color,
      notes: notes.trim() || undefined,
    };

    if (editing) {
      updateGoal(editing.id, payload);
    } else {
      addGoal(payload);
    }
    setModalOpen(false);
  };

  const handleAdjustFunds = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fundsGoal) return;
    const amt = Number(fundsAmount);
    if (!Number.isFinite(amt) || amt <= 0) return;
    adjustGoalFunds(fundsGoal.id, fundsMode === 'add' ? amt : -amt);
    setFundsGoal(null);
    setFundsAmount('');
  };

  const totalSaved = goals.reduce((s, g) => s + g.currentAmount, 0);
  const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);

  return (
    <div className="space-y-6">
      <div className="fintech-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Your Savings Milestones
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Total saved: {formatCurrency(totalSaved, currency)} of{' '}
            {formatCurrency(totalTarget, currency)} across {goals.length} goals
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          New Savings Goal
        </button>
      </div>

      {goals.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No savings goals created yet"
          description="Start tracking your income and expenses to see how much you're saving, or create a dedicated savings goal."
          actionLabel="Create Savings Goal"
          onAction={openAdd}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {goals.map((goal) => {
            const pct =
              goal.targetAmount > 0
                ? Math.min(100, (goal.currentAmount / goal.targetAmount) * 100)
                : 0;
            const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
            const completed = goal.currentAmount >= goal.targetAmount;

            return (
              <div
                key={goal.id}
                className="fintech-card-interactive flex flex-col justify-between p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-3.5 w-3.5 rounded-full shrink-0"
                        style={{ backgroundColor: goal.color }}
                      />
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {goal.name}
                      </h3>
                    </div>
                    {completed && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Funded
                      </span>
                    )}
                  </div>

                  {goal.notes && (
                    <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                      {goal.notes}
                    </p>
                  )}

                  <div className="mt-4 flex items-baseline justify-between">
                    <span className="font-display text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatCurrency(goal.currentAmount, currency)}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      of {formatCurrency(goal.targetAmount, currency)}
                    </span>
                  </div>

                  <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="progress-fill h-full rounded-full"
                      style={{ width: `${pct}%`, backgroundColor: goal.color }}
                    />
                  </div>

                  <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {pct.toFixed(0)}% complete
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDate(goal.targetDate)}
                    </span>
                  </div>
                  {!completed && (
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {formatCurrency(remaining, currency)} more needed
                    </p>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setFundsGoal(goal);
                        setFundsMode('add');
                        setFundsAmount('');
                      }}
                      className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-400"
                    >
                      + Add Funds
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFundsGoal(goal);
                        setFundsMode('withdraw');
                        setFundsAmount('');
                      }}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      Withdraw
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(goal)}
                      className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(goal)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                      aria-label={`Delete ${goal.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Goal Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {editing ? 'Edit Savings Goal' : 'Create Savings Goal'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveGoal} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                  Goal Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Emergency Fund"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                    Target ({currencyMeta.symbol}) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm tabular-nums outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                    Already Saved ({currencyMeta.symbol})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={currentAmount}
                    onChange={(e) => setCurrentAmount(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm tabular-nums outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                    Target Date
                  </label>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                    Accent Color
                  </label>
                  <div className="flex h-10 items-center gap-2">
                    {GOAL_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setColor(c)}
                        className={`h-6 w-6 rounded-full transition-transform ${
                          color === c ? 'scale-125 ring-2 ring-slate-400 ring-offset-2 dark:ring-offset-slate-900' : ''
                        }`}
                        style={{ backgroundColor: c }}
                        aria-label={`Select color ${c}`}
                      />
                    ))}
                  </div>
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
                  placeholder="Optional note..."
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
                  {editing ? 'Save Goal' : 'Create Goal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Withdraw Funds Modal */}
      {fundsGoal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {fundsMode === 'add' ? 'Add Funds to' : 'Withdraw from'} {fundsGoal.name}
            </h3>
            <form onSubmit={handleAdjustFunds} className="mt-4 space-y-4">
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                  {currencyMeta.symbol}
                </span>
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={fundsAmount}
                  onChange={(e) => setFundsAmount(e.target.value)}
                  placeholder="Enter amount"
                  autoFocus
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3.5 py-2.5 text-sm font-semibold tabular-nums outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setFundsGoal(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Confirm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Savings Goal"
        message={`Delete "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (deleteTarget) {
            deleteGoal(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
