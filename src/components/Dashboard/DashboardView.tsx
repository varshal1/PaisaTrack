import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  Landmark,
  PiggyBank,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useFinance } from '../../context/FinanceContext';
import { CategoryName, CurrencyCode, NavTab, Transaction } from '../../types/finance';
import {
  buildIncomeVsExpenseSeries,
  calculateCategoryBreakdown,
  calculateDeltaPercentage,
  calculateMonthlySummary,
  calculateTotalBalance,
  filterTransactionsByMonth,
  getPreviousMonth,
} from '../../utils/finance';
import {
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  formatMonthYear,
} from '../../utils/format';
import { CategoryIcon } from '../Common/CategoryIcon';
import { InfoTooltip } from '../Common/InfoTooltip';

interface DashboardViewProps {
  onNavigate: (tab: NavTab) => void;
  onAddTransaction: () => void;
  onEditTransaction: (tx: Transaction) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onAddTransaction,
  onEditTransaction,
}) => {
  const { store } = useFinance();
  const { transactions, budgets, goals, settings } = store;
  const currency = settings.currency;
  const isDark = settings.theme === 'dark';

  const [chartMode, setChartMode] = useState<'bars' | 'net'>('bars');
  const [hoveredCategory, setHoveredCategory] = useState<CategoryName | null>(null);

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const prev = getPreviousMonth(currentYear, currentMonth);

  const currentMonthTx = useMemo(
    () => filterTransactionsByMonth(transactions, currentYear, currentMonth),
    [transactions, currentYear, currentMonth]
  );
  const prevMonthTx = useMemo(
    () => filterTransactionsByMonth(transactions, prev.year, prev.monthIndex),
    [transactions, prev.year, prev.monthIndex]
  );

  const currentSummary = useMemo(
    () => calculateMonthlySummary(currentMonthTx),
    [currentMonthTx]
  );
  const prevSummary = useMemo(() => calculateMonthlySummary(prevMonthTx), [prevMonthTx]);
  const totalBalance = useMemo(() => calculateTotalBalance(transactions), [transactions]);

  const categoryBreakdown = useMemo(
    () => calculateCategoryBreakdown(currentMonthTx, budgets),
    [currentMonthTx, budgets]
  );

  const sixMonthSeries = useMemo(
    () => buildIncomeVsExpenseSeries(transactions, currentYear, currentMonth, 6),
    [transactions, currentYear, currentMonth]
  );

  const recentTransactions = useMemo(() => transactions.slice(0, 6), [transactions]);

  const incomeDelta = calculateDeltaPercentage(currentSummary.income, prevSummary.income);
  const expenseDelta = calculateDeltaPercentage(currentSummary.expense, prevSummary.expense);

  const overallBudget = budgets.overallMonthly;
  const budgetUsedPct = overallBudget > 0 ? (currentSummary.expense / overallBudget) * 100 : 0;
  const budgetRemaining = overallBudget - currentSummary.expense;
  const isOverallOver = overallBudget > 0 && currentSummary.expense > overallBudget;
  const overCategoryAlerts = categoryBreakdown.filter((c) => c.overBudget);

  const totalGoalsSaved = goals.reduce((sum, g) => sum + g.currentAmount, 0);
  const totalGoalsTarget = goals.reduce((sum, g) => sum + g.targetAmount, 0);
  const topCategory = categoryBreakdown[0];
  const avgDailySpend =
    now.getDate() > 0 ? currentSummary.expense / now.getDate() : currentSummary.expense;

  const axisColor = isDark ? '#94a3b8' : '#64748b';
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.1)' : 'rgba(15, 23, 42, 0.05)';

  if (transactions.length === 0) {
    const zeroBudgetPct = 0;
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            title="Total Balance"
            value={formatCurrency(0, currency)}
            subtitle="All-time net balance"
            tooltip="Your total income minus your total expenses across all time."
            icon={Landmark}
            accent="neutral"
            highlight
          />
          <KpiCard
            title="Monthly Income"
            value={formatCurrency(0, currency)}
            subtitle={formatMonthYear(currentYear, currentMonth)}
            tooltip="Total money you earned or received this month."
            icon={ArrowDownLeft}
            accent="green"
          />
          <KpiCard
            title="Monthly Expenses"
            value={formatCurrency(0, currency)}
            subtitle={formatMonthYear(currentYear, currentMonth)}
            tooltip="Total money you spent this month."
            icon={ArrowUpRight}
            accent="red"
          />
          <KpiCard
            title="Total Savings"
            value={formatCurrency(0, currency)}
            subtitle="0% savings rate"
            tooltip="Money left after subtracting this month's expenses from your income."
            icon={PiggyBank}
            accent="green"
          />
        </div>

        {/* Budget Used: 0% Progress Card */}
        <div className="fintech-card p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Monthly Budget Progress
                </h2>
                <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  Budget Used: {zeroBudgetPct}%
                </span>
                <InfoTooltip text="Shows how much of your monthly spending limit you have used so far." />
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {overallBudget > 0
                  ? `${formatCurrency(0, currency)} spent of ${formatCurrency(
                      overallBudget,
                      currency
                    )} monthly limit`
                  : 'Set a monthly budget to keep track of your spending limits.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('budgets')}
              className="self-start sm:self-auto rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-emerald-500/15 dark:hover:text-emerald-400 transition-colors"
            >
              {overallBudget > 0 ? 'Manage Budget →' : 'Create Your First Budget →'}
            </button>
          </div>
          <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="progress-fill h-full rounded-full bg-emerald-500"
              style={{ width: '0%' }}
            />
          </div>
        </div>

        {/* Welcoming Starter Guide */}
        <div className="fintech-card border-dashed p-6 sm:p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
            <Wallet className="h-6 w-6" />
          </div>
          <h3 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-white">
            Your personal dashboard is ready
          </h3>
          <p className="mx-auto mt-1.5 max-w-lg text-sm text-slate-500 dark:text-slate-400">
            Start tracking your income and expenses to see how much you&apos;re saving. Your
            charts, monthly reports, and category insights will appear here automatically.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onAddTransaction}
              className="rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:from-emerald-500 hover:to-teal-500 transition-all"
            >
              Add Your First Transaction
            </button>
            <button
              type="button"
              onClick={() => onNavigate('budgets')}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              Create Your First Budget
            </button>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              View Reports
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Budget Warning Alert */}
      {(isOverallOver || overCategoryAlerts.length > 0) && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-rose-200/90 bg-gradient-to-r from-rose-50 to-orange-50/70 px-4 py-3.5 shadow-sm sm:flex-row sm:items-center dark:border-rose-500/30 dark:from-rose-500/15 dark:to-rose-500/5">
          <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div className="text-sm">
              <p className="font-semibold text-rose-950 dark:text-rose-200">
                Budget threshold exceeded
              </p>
              <p className="text-xs sm:text-sm text-rose-700 dark:text-rose-300/90">
                {isOverallOver &&
                  `Overall spending exceeded by ${formatCurrency(Math.abs(budgetRemaining), currency)}. `}
                {overCategoryAlerts.length > 0 &&
                  `Over limit in ${overCategoryAlerts.map((c) => c.category).join(', ')}.`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('budgets')}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-rose-700 active:scale-[0.98] transition-all"
          >
            Review Budgets
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Total Balance"
          value={formatCurrency(totalBalance, currency)}
          subtitle="Net cumulative balance"
          icon={Landmark}
          accent={totalBalance >= 0 ? 'green' : 'red'}
          highlight
        />
        <KpiCard
          title="Income This Month"
          value={formatCurrency(currentSummary.income, currency)}
          subtitle={formatMonthYear(currentYear, currentMonth)}
          delta={incomeDelta}
          deltaPositiveIsGood
          icon={ArrowDownLeft}
          accent="green"
        />
        <KpiCard
          title="Expenses This Month"
          value={formatCurrency(currentSummary.expense, currency)}
          subtitle={formatMonthYear(currentYear, currentMonth)}
          delta={expenseDelta}
          deltaPositiveIsGood={false}
          icon={ArrowUpRight}
          accent="red"
        />
        <KpiCard
          title="Total Savings"
          value={formatCurrency(currentSummary.savings, currency)}
          subtitle={`${currentSummary.savingsRate.toFixed(1)}% savings rate`}
          icon={PiggyBank}
          accent={currentSummary.savings >= 0 ? 'green' : 'red'}
        />
      </div>

      {/* Monthly Budget Progress Banner */}
      <div className="fintech-card p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Monthly Budget Progress
              </h2>
              {overallBudget > 0 && (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    budgetUsedPct > 100
                      ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                      : budgetUsedPct >= 80
                      ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                      : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {budgetUsedPct.toFixed(0)}% used
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {overallBudget > 0
                ? `${formatCurrency(currentSummary.expense, currency)} spent of ${formatCurrency(
                    overallBudget,
                    currency
                  )} monthly limit`
                : 'No monthly overall budget configured yet'}
            </p>
          </div>
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            {overallBudget > 0 && (
              <span
                className={`text-sm font-bold tabular-nums ${
                  budgetRemaining >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {budgetRemaining >= 0
                  ? `${formatCurrency(budgetRemaining, currency)} left`
                  : `Over by ${formatCurrency(Math.abs(budgetRemaining), currency)}`}
              </span>
            )}
            <button
              type="button"
              onClick={() => onNavigate('budgets')}
              className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-emerald-500/15 dark:hover:text-emerald-400 transition-colors"
            >
              Manage →
            </button>
          </div>
        </div>

        <div className="relative mt-4 h-3.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          {/* 80% warning tick */}
          <div
            className="absolute top-0 bottom-0 left-[80%] z-10 w-px bg-slate-300/80 dark:bg-slate-600/80"
            title="80% threshold"
          />
          <div
            className={`progress-fill h-full rounded-full ${
              budgetUsedPct > 100
                ? 'bg-gradient-to-r from-rose-500 to-red-600'
                : budgetUsedPct >= 80
                ? 'bg-gradient-to-r from-amber-400 to-orange-500'
                : 'bg-gradient-to-r from-emerald-500 to-teal-500'
            }`}
            style={{ width: `${Math.min(100, Math.max(0, budgetUsedPct))}%` }}
          />
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Income vs Expense / Net Cashflow Chart */}
        <div className="fintech-card p-5 sm:p-6 xl:col-span-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Income vs. Expense
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                6-month cashflow & net savings trajectory
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
                <button
                  type="button"
                  onClick={() => setChartMode('bars')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                    chartMode === 'bars'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  Cashflow
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode('net')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                    chartMode === 'net'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  Net Savings
                </button>
              </div>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {chartMode === 'bars' ? (
                <BarChart data={sixMonthSeries} barGap={6}>
                  <defs>
                    <linearGradient id="incomeBarGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10B981" />
                      <stop offset="100%" stopColor="#059669" />
                    </linearGradient>
                    <linearGradient id="expenseBarGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#FB7185" />
                      <stop offset="100%" stopColor="#E11D48" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: axisColor, fontSize: 12 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: axisColor, fontSize: 12 }}
                    tickFormatter={(v) => formatCompactCurrency(Number(v), currency)}
                    width={56}
                  />
                  <Tooltip
                    cursor={{ fill: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.03)' }}
                    content={<CashflowTooltip currency={currency} />}
                  />
                  <Bar
                    dataKey="income"
                    fill="url(#incomeBarGrad)"
                    radius={[7, 7, 0, 0]}
                    maxBarSize={26}
                  />
                  <Bar
                    dataKey="expense"
                    fill="url(#expenseBarGrad)"
                    radius={[7, 7, 0, 0]}
                    maxBarSize={26}
                  />
                </BarChart>
              ) : (
                <AreaChart data={sixMonthSeries}>
                  <defs>
                    <linearGradient id="netSavingsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: axisColor, fontSize: 12 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: axisColor, fontSize: 12 }}
                    tickFormatter={(v) => formatCompactCurrency(Number(v), currency)}
                    width={56}
                  />
                  <Tooltip content={<CashflowTooltip currency={currency} />} />
                  <Area
                    type="monotone"
                    dataKey="savings"
                    stroke="#10B981"
                    strokeWidth={2.5}
                    fill="url(#netSavingsGrad)"
                    activeDot={{ r: 5, fill: '#10B981', strokeWidth: 2, stroke: '#fff' }}
                  />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Spending Category Chart */}
        <div className="fintech-card p-5 sm:p-6 xl:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Spending by Category
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {formatMonthYear(currentYear, currentMonth)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-emerald-500/15 dark:hover:text-emerald-400 transition-colors"
            >
              Full Report →
            </button>
          </div>

          {categoryBreakdown.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-400">
              No expenses recorded this month
            </div>
          ) : (
            <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
              <div className="relative h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="amount"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={84}
                      paddingAngle={3}
                      onMouseEnter={(_, idx) =>
                        setHoveredCategory(categoryBreakdown[idx]?.category ?? null)
                      }
                      onMouseLeave={() => setHoveredCategory(null)}
                    >
                      {categoryBreakdown.map((entry) => (
                        <Cell
                          key={entry.category}
                          fill={entry.color}
                          stroke="none"
                          opacity={
                            hoveredCategory && hoveredCategory !== entry.category ? 0.35 : 1
                          }
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#0f172a' : '#ffffff',
                        borderColor: isDark ? '#1e293b' : '#e2e8f0',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                      formatter={(value: number) => formatCurrency(value, currency)}
                    />
                  </PieChart>
                </ResponsiveContainer>

                {/* Center Donut Summary */}
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Total Spend
                  </span>
                  <span className="font-display text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                    {formatCompactCurrency(currentSummary.expense, currency)}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {categoryBreakdown.slice(0, 6).map((item) => {
                  const isHighlighted = hoveredCategory === item.category;
                  return (
                    <div
                      key={item.category}
                      onMouseEnter={() => setHoveredCategory(item.category)}
                      onMouseLeave={() => setHoveredCategory(null)}
                      className={`rounded-xl px-2.5 py-1.5 transition-colors ${
                        isHighlighted
                          ? 'bg-slate-100/90 dark:bg-slate-800/80'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="truncate font-semibold text-slate-700 dark:text-slate-200">
                            {item.category}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 tabular-nums">
                          <span className="font-bold text-slate-900 dark:text-white">
                            {formatCurrency(item.amount, currency)}
                          </span>
                          <span className="w-8 text-right text-slate-400">
                            {item.percentage.toFixed(0)}%
                          </span>
                        </div>
                      </div>
                      <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.min(100, item.percentage)}%`,
                            backgroundColor: item.color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Recent Transactions & Financial Summary */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Recent Transactions */}
        <div className="fintech-card p-5 sm:p-6 xl:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Recent Transactions
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Click any entry to edit or inspect details
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-emerald-500/15 dark:hover:text-emerald-400 transition-colors"
            >
              View All →
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {recentTransactions.map((tx) => (
              <button
                key={tx.id}
                type="button"
                onClick={() => onEditTransaction(tx)}
                className="group flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-3 text-left transition-all hover:bg-slate-50/90 dark:hover:bg-slate-800/50 -mx-2.5"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <CategoryIcon category={tx.category} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {tx.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {tx.category} • {formatDate(tx.date)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-sm font-bold tabular-nums ${
                      tx.type === 'income'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatCurrency(tx.amount, currency)}
                  </span>
                  <ChevronRight className="h-4 w-4 text-slate-300 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100 dark:text-slate-600" />
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Financial Summary & Goals Snapshot */}
        <div className="space-y-6 xl:col-span-5">
          <div className="fintech-card p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Sparkles className="h-[18px] w-[18px] text-emerald-600 dark:text-emerald-400" />
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Financial Summary
              </h2>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Avg. Daily Spend
                </p>
                <p className="mt-1 text-base font-bold tabular-nums text-slate-900 dark:text-white">
                  {formatCurrency(Math.round(avgDailySpend), currency)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Top Category
                </p>
                <p className="mt-1 truncate text-base font-bold text-slate-900 dark:text-white">
                  {topCategory ? topCategory.category : '—'}
                </p>
              </div>
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-3.5 dark:border-emerald-500/20 dark:bg-emerald-500/10">
                <p className="text-[11px] font-medium uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                  Savings Rate
                </p>
                <p className="mt-1 text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                  {currentSummary.savingsRate.toFixed(1)}%
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Active Recurring
                </p>
                <p className="mt-1 text-base font-bold tabular-nums text-slate-900 dark:text-white">
                  {store.recurring.filter((r) => r.active).length} rules
                </p>
              </div>
            </div>
          </div>

          {/* Savings Goals Snapshot */}
          <div className="fintech-card p-5 sm:p-6">
            <div className="mb-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Target className="h-[18px] w-[18px] text-emerald-600 dark:text-emerald-400" />
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Savings Goals
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('goals')}
                className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-emerald-500/15 dark:hover:text-emerald-400 transition-colors"
              >
                Manage →
              </button>
            </div>

            {goals.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No savings goals yet. Create a goal to track targets like an Emergency Fund.
              </p>
            ) : (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Total Saved Across Goals</span>
                  <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
                    {formatCurrency(totalGoalsSaved, currency)} /{' '}
                    {formatCurrency(totalGoalsTarget, currency)}
                  </span>
                </div>
                {goals.slice(0, 2).map((goal) => {
                  const pct =
                    goal.targetAmount > 0
                      ? Math.min(100, (goal.currentAmount / goal.targetAmount) * 100)
                      : 0;
                  return (
                    <div key={goal.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          {goal.name}
                        </span>
                        <span className="font-medium tabular-nums text-slate-500 dark:text-slate-400">
                          {pct.toFixed(0)}%
                        </span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="progress-fill h-full rounded-full"
                          style={{ width: `${pct}%`, backgroundColor: goal.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface CashflowTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{
    name?: string;
    value?: number;
    payload?: { income: number; expense: number; savings: number };
  }>;
  currency: CurrencyCode;
}

const CashflowTooltip: React.FC<CashflowTooltipProps> = ({
  active,
  label,
  payload,
  currency,
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 p-3 shadow-xl backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/95">
      <p className="mb-2 text-xs font-bold text-slate-900 dark:text-white">{label}</p>
      <div className="space-y-1 text-xs tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="text-emerald-600 dark:text-emerald-400">Income</span>
          <span className="font-semibold text-slate-900 dark:text-white">
            {formatCurrency(point.income, currency)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-rose-600 dark:text-rose-400">Expense</span>
          <span className="font-semibold text-slate-900 dark:text-white">
            {formatCurrency(point.expense, currency)}
          </span>
        </div>
        <div className="mt-1 flex items-center justify-between gap-4 border-t border-slate-100 pt-1 dark:border-slate-800">
          <span className="text-slate-500 dark:text-slate-400">Net</span>
          <span
            className={`font-bold ${
              point.savings >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatCurrency(point.savings, currency, { showSign: true })}
          </span>
        </div>
      </div>
    </div>
  );
};

interface KpiCardProps {
  title: string;
  value: string;
  subtitle: string;
  tooltip?: string;
  icon: React.FC<{ className?: string }>;
  accent: 'green' | 'red' | 'neutral';
  delta?: number | null;
  deltaPositiveIsGood?: boolean;
  highlight?: boolean;
}

const KpiCard: React.FC<KpiCardProps> = ({
  title,
  value,
  subtitle,
  tooltip,
  icon: Icon,
  accent,
  delta,
  deltaPositiveIsGood = true,
  highlight = false,
}) => {
  const iconStyle =
    accent === 'green'
      ? 'bg-emerald-500/12 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
      : accent === 'red'
      ? 'bg-rose-500/12 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400'
      : 'bg-slate-500/10 text-slate-600 dark:bg-slate-800 dark:text-slate-300';

  const isGoodDelta =
    delta !== null && delta !== undefined
      ? deltaPositiveIsGood
        ? delta >= 0
        : delta <= 0
      : true;

  return (
    <div
      className={`fintech-card-interactive relative overflow-hidden p-5 ${
        highlight
          ? 'bg-gradient-to-br from-white via-white to-emerald-50/40 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/30'
          : ''
      }`}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </p>
          {tooltip && <InfoTooltip text={tooltip} />}
        </div>
        <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${iconStyle}`}>
          <Icon className="h-[18px] w-[18px]" />
        </div>
      </div>
      <p className="mt-3 font-display text-2xl font-extrabold tracking-tight tabular-nums text-slate-900 dark:text-white">
        {value}
      </p>
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <p className="truncate text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
        {delta !== null && delta !== undefined && (
          <span
            className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
              isGoodDelta
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
            }`}
          >
            {delta >= 0 ? (
              <TrendingUp className="h-3 w-3" />
            ) : (
              <TrendingDown className="h-3 w-3" />
            )}
            {delta >= 0 ? '+' : ''}
            {delta.toFixed(1)}%
          </span>
        )}
      </div>
    </div>
  );
};
