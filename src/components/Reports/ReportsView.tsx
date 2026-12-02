import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Download,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useFinance } from '../../context/FinanceContext';
import {
  buildDailyTrendSeries,
  buildIncomeVsExpenseSeries,
  buildMonthlyReportCSV,
  calculateCategoryBreakdown,
  calculateDeltaPercentage,
  calculateMonthlySummary,
  filterTransactionsByMonth,
  getPreviousMonth,
} from '../../utils/finance';
import {
  downloadFile,
  formatCompactCurrency,
  formatCurrency,
  formatMonthYear,
} from '../../utils/format';
import { CategoryIcon } from '../Common/CategoryIcon';
import { EmptyState } from '../Common/EmptyState';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

interface ReportsViewProps {
  onAddTransaction?: () => void;
  onExploreDashboard?: () => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  onAddTransaction,
  onExploreDashboard,
}) => {
  const { store, notify } = useFinance();
  const { transactions, budgets, settings } = store;
  const currency = settings.currency;
  const isDark = settings.theme === 'dark';

  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());

  const yearOptions = useMemo(() => {
    const years = new Set<number>([now.getFullYear(), now.getFullYear() - 1]);
    transactions.forEach((t) => {
      const y = Number(t.date.slice(0, 4));
      if (y) years.add(y);
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [transactions, now]);

  const prev = getPreviousMonth(selectedYear, selectedMonth);

  const selectedTx = useMemo(
    () => filterTransactionsByMonth(transactions, selectedYear, selectedMonth),
    [transactions, selectedYear, selectedMonth]
  );
  const prevTx = useMemo(
    () => filterTransactionsByMonth(transactions, prev.year, prev.monthIndex),
    [transactions, prev.year, prev.monthIndex]
  );

  const summary = useMemo(() => calculateMonthlySummary(selectedTx), [selectedTx]);
  const prevSummary = useMemo(() => calculateMonthlySummary(prevTx), [prevTx]);

  const breakdown = useMemo(
    () => calculateCategoryBreakdown(selectedTx, budgets),
    [selectedTx, budgets]
  );

  const dailySeries = useMemo(
    () => buildDailyTrendSeries(selectedTx, selectedYear, selectedMonth),
    [selectedTx, selectedYear, selectedMonth]
  );

  const multiMonthSeries = useMemo(
    () => buildIncomeVsExpenseSeries(transactions, selectedYear, selectedMonth, 6),
    [transactions, selectedYear, selectedMonth]
  );

  const incomeDelta = calculateDeltaPercentage(summary.income, prevSummary.income);
  const expenseDelta = calculateDeltaPercentage(summary.expense, prevSummary.expense);
  const savingsDelta = calculateDeltaPercentage(summary.savings, prevSummary.savings);

  const handleDownloadReport = () => {
    const csv = buildMonthlyReportCSV({
      year: selectedYear,
      monthIndex: selectedMonth,
      summary,
      previousSummary: prevSummary,
      breakdown,
      transactions: selectedTx,
      overallBudget: budgets.overallMonthly,
      currency,
    });
    const monthNum = String(selectedMonth + 1).padStart(2, '0');
    downloadFile(csv, `paisatrack-report-${selectedYear}-${monthNum}.csv`, 'text/csv;charset=utf-8;');
    notify(`Downloaded report for ${formatMonthYear(selectedYear, selectedMonth)}`);
  };

  const axisColor = isDark ? '#94a3b8' : '#64748b';
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.1)' : 'rgba(15, 23, 42, 0.05)';

  return (
    <div className="space-y-6">
      {/* Month & Year Picker + Download Button */}
      <div className="fintech-card flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label htmlFor="report-month" className="sr-only">
              Select Month
            </label>
            <select
              id="report-month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {MONTHS.map((m, idx) => (
                <option key={m} value={idx}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="report-year" className="sr-only">
              Select Year
            </label>
            <select
              id="report-year"
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Comparing against {formatMonthYear(prev.year, prev.monthIndex)}
          </span>
        </div>

        <button
          type="button"
          onClick={handleDownloadReport}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:from-emerald-500 hover:to-teal-500 active:scale-[0.98] transition-all"
        >
          <Download className="h-4 w-4" />
          Download Monthly Report
        </button>
      </div>

      {/* Month-over-Month Summary Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <ComparisonCard
          label="Monthly Income"
          current={formatCurrency(summary.income, currency)}
          previous={formatCurrency(prevSummary.income, currency)}
          delta={incomeDelta}
          positiveIsGood
          tone="green"
        />
        <ComparisonCard
          label="Monthly Expenses"
          current={formatCurrency(summary.expense, currency)}
          previous={formatCurrency(prevSummary.expense, currency)}
          delta={expenseDelta}
          positiveIsGood={false}
          tone="red"
        />
        <ComparisonCard
          label="Net Savings"
          current={formatCurrency(summary.savings, currency)}
          previous={formatCurrency(prevSummary.savings, currency)}
          delta={savingsDelta}
          positiveIsGood
          tone={summary.savings >= 0 ? 'green' : 'red'}
          extra={`${summary.savingsRate.toFixed(1)}% rate`}
        />
      </div>

      {transactions.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="Your monthly report will appear here once you start tracking transactions."
          description="Add your income and expenses to see monthly savings, spending trends, and category breakdowns."
          actionLabel={onAddTransaction ? 'Add Your First Transaction' : undefined}
          onAction={onAddTransaction}
          secondaryActionLabel={onExploreDashboard ? 'Explore Dashboard' : undefined}
          onSecondaryAction={onExploreDashboard}
        />
      ) : selectedTx.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title={`No transactions in ${formatMonthYear(selectedYear, selectedMonth)}`}
          description="Select another month/year above or add transactions for this period to generate insights."
          actionLabel={onAddTransaction ? 'Add Transaction' : undefined}
          onAction={onAddTransaction}
        />
      ) : (
        <>
          {/* Charts Row */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Daily Spending Trend */}
            <div className="fintech-card p-5 sm:p-6 xl:col-span-7">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Daily Spending Trend
              </h3>
              <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
                Day-by-day expenses during {formatMonthYear(selectedYear, selectedMonth)}
              </p>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dailySeries}>
                    <defs>
                      <linearGradient id="expenseAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#F43F5E" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                    <XAxis
                      dataKey="day"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: axisColor, fontSize: 11 }}
                      interval={2}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: axisColor, fontSize: 11 }}
                      tickFormatter={(v) => formatCompactCurrency(Number(v), currency)}
                      width={54}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#0f172a' : '#ffffff',
                        borderColor: isDark ? '#1e293b' : '#e2e8f0',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                      labelFormatter={(d) => `Day ${d}`}
                      formatter={(val: number) => [formatCurrency(val, currency), 'Expense']}
                    />
                    <Area
                      type="monotone"
                      dataKey="expense"
                      stroke="#F43F5E"
                      strokeWidth={2.25}
                      fill="url(#expenseAreaGrad)"
                      activeDot={{ r: 5, fill: '#F43F5E', stroke: '#fff', strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 6-Month Cashflow Trend */}
            <div className="fintech-card p-5 sm:p-6 xl:col-span-5">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                6-Month Trend
              </h3>
              <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
                Income vs. expenses ending {formatMonthYear(selectedYear, selectedMonth)}
              </p>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={multiMonthSeries}>
                    <defs>
                      <linearGradient id="reportIncomeGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10B981" />
                        <stop offset="100%" stopColor="#059669" />
                      </linearGradient>
                      <linearGradient id="reportExpGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#FB923C" />
                        <stop offset="100%" stopColor="#EA580C" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: axisColor, fontSize: 11 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: axisColor, fontSize: 11 }}
                      tickFormatter={(v) => formatCompactCurrency(Number(v), currency)}
                      width={52}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#0f172a' : '#ffffff',
                        borderColor: isDark ? '#1e293b' : '#e2e8f0',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                      formatter={(val: number, name: string) => [
                        formatCurrency(val, currency),
                        name === 'income' ? 'Income' : 'Expense',
                      ]}
                    />
                    <Bar dataKey="income" fill="url(#reportIncomeGrad)" radius={[6, 6, 0, 0]} maxBarSize={22} />
                    <Bar dataKey="expense" fill="url(#reportExpGrad)" radius={[6, 6, 0, 0]} maxBarSize={22} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Category-wise Spending Breakdown */}
          <div className="fintech-card p-5 sm:p-6">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Category-wise Spending Breakdown
            </h3>
            <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
              Detailed distribution for {formatMonthYear(selectedYear, selectedMonth)}
            </p>

            {breakdown.length === 0 ? (
              <p className="py-6 text-sm text-slate-500 dark:text-slate-400">
                No expenses recorded for this month.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="h-64 lg:col-span-5">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={breakdown} layout="vertical" margin={{ left: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={gridColor} />
                      <XAxis
                        type="number"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: axisColor, fontSize: 11 }}
                        tickFormatter={(v) => formatCompactCurrency(Number(v), currency)}
                      />
                      <YAxis
                        type="category"
                        dataKey="category"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: axisColor, fontSize: 12 }}
                        width={92}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: isDark ? '#0f172a' : '#ffffff',
                          borderColor: isDark ? '#1e293b' : '#e2e8f0',
                          borderRadius: '12px',
                          fontSize: '12px',
                        }}
                        formatter={(val: number) => [formatCurrency(val, currency), 'Spent']}
                      />
                      <Bar dataKey="amount" radius={[0, 7, 7, 0]} maxBarSize={22}>
                        {breakdown.map((entry) => (
                          <Cell key={entry.category} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="overflow-x-auto lg:col-span-7">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
                        <th className="py-2.5 pr-3">Category</th>
                        <th className="px-3 py-2.5 text-right">Spent</th>
                        <th className="px-3 py-2.5 text-right">Share</th>
                        <th className="py-2.5 pl-3 text-right">Budget Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {breakdown.map((item) => (
                        <tr key={item.category} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                          <td className="py-3 pr-3">
                            <div className="flex items-center gap-2.5">
                              <CategoryIcon category={item.category} size="sm" />
                              <span className="font-semibold text-slate-900 dark:text-white">
                                {item.category}
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right font-bold tabular-nums text-slate-900 dark:text-white">
                            {formatCurrency(item.amount, currency)}
                          </td>
                          <td className="px-3 py-3 text-right tabular-nums text-slate-500 dark:text-slate-400">
                            {item.percentage.toFixed(1)}%
                          </td>
                          <td className="py-3 pl-3 text-right text-xs">
                            {item.budget > 0 ? (
                              <span
                                className={`rounded-full px-2.5 py-1 font-semibold ${
                                  item.overBudget
                                    ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                                    : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                }`}
                              >
                                {item.overBudget
                                  ? `Over by ${formatCurrency(Math.abs(item.remaining), currency)}`
                                  : `${formatCurrency(item.remaining, currency)} left`}
                              </span>
                            ) : (
                              <span className="text-slate-400">No cap</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

interface ComparisonCardProps {
  label: string;
  current: string;
  previous: string;
  delta: number | null;
  positiveIsGood: boolean;
  tone: 'green' | 'red';
  extra?: string;
}

const ComparisonCard: React.FC<ComparisonCardProps> = ({
  label,
  current,
  previous,
  delta,
  positiveIsGood,
  tone,
  extra,
}) => {
  const isGood = delta !== null ? (positiveIsGood ? delta >= 0 : delta <= 0) : true;

  return (
    <div className="fintech-card-interactive p-5">
      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p
        className={`mt-2.5 font-display text-2xl font-extrabold tabular-nums ${
          tone === 'green'
            ? 'text-emerald-600 dark:text-emerald-400'
            : 'text-rose-600 dark:text-rose-400'
        }`}
      >
        {current}
      </p>
      <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
        <span className="text-slate-500 dark:text-slate-400 tabular-nums">
          Prev: {previous} {extra ? `• ${extra}` : ''}
        </span>
        {delta !== null && (
          <span
            className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-semibold tabular-nums ${
              isGood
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
