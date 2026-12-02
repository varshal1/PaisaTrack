import { CATEGORY_MAP } from '../constants/categories';
import {
  BudgetConfig,
  CategoryName,
  CurrencyCode,
  RecurringFrequency,
  Transaction,
} from '../types/finance';
import { formatCurrency, formatMonthYear, formatShortMonth } from './format';

export interface MonthlySummary {
  income: number;
  expense: number;
  savings: number;
  savingsRate: number;
  transactionCount: number;
}

export interface CategoryBreakdownItem {
  category: CategoryName;
  amount: number;
  percentage: number;
  color: string;
  budget: number;
  remaining: number;
  overBudget: boolean;
}

export function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7); // YYYY-MM
}

export function toMonthKey(year: number, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}

export function getPreviousMonth(year: number, monthIndex: number): { year: number; monthIndex: number } {
  if (monthIndex === 0) {
    return { year: year - 1, monthIndex: 11 };
  }
  return { year, monthIndex: monthIndex - 1 };
}

export function filterTransactionsByMonth(
  transactions: Transaction[],
  year: number,
  monthIndex: number
): Transaction[] {
  const key = toMonthKey(year, monthIndex);
  return transactions.filter((t) => t.date.startsWith(key));
}

export function calculateMonthlySummary(transactions: Transaction[]): MonthlySummary {
  let income = 0;
  let expense = 0;

  for (const t of transactions) {
    if (t.type === 'income') {
      income += t.amount;
    } else {
      expense += t.amount;
    }
  }

  const savings = income - expense;
  const savingsRate = income > 0 ? (savings / income) * 100 : 0;

  return {
    income,
    expense,
    savings,
    savingsRate,
    transactionCount: transactions.length,
  };
}

export function calculateTotalBalance(transactions: Transaction[]): number {
  return transactions.reduce(
    (sum, t) => (t.type === 'income' ? sum + t.amount : sum - t.amount),
    0
  );
}

export function calculateCategoryBreakdown(
  monthTransactions: Transaction[],
  budgets: BudgetConfig
): CategoryBreakdownItem[] {
  const expenses = monthTransactions.filter((t) => t.type === 'expense');
  const totalExpense = expenses.reduce((sum, t) => sum + t.amount, 0);

  const totals = new Map<CategoryName, number>();
  for (const t of expenses) {
    totals.set(t.category, (totals.get(t.category) ?? 0) + t.amount);
  }

  const items: CategoryBreakdownItem[] = [];
  totals.forEach((amount, category) => {
    const budget = budgets.categories[category] ?? 0;
    const remaining = budget > 0 ? budget - amount : 0;
    items.push({
      category,
      amount,
      percentage: totalExpense > 0 ? (amount / totalExpense) * 100 : 0,
      color: CATEGORY_MAP[category]?.color ?? '#64748B',
      budget,
      remaining,
      overBudget: budget > 0 && amount > budget,
    });
  });

  return items.sort((a, b) => b.amount - a.amount);
}

export interface MonthlyChartPoint {
  monthKey: string;
  label: string;
  income: number;
  expense: number;
  savings: number;
}

export function buildIncomeVsExpenseSeries(
  transactions: Transaction[],
  endYear: number,
  endMonthIndex: number,
  monthsCount = 6
): MonthlyChartPoint[] {
  const points: MonthlyChartPoint[] = [];

  for (let offset = monthsCount - 1; offset >= 0; offset--) {
    const d = new Date(endYear, endMonthIndex - offset, 1);
    const y = d.getFullYear();
    const m = d.getMonth();
    const key = toMonthKey(y, m);
    const monthTx = transactions.filter((t) => t.date.startsWith(key));
    const summary = calculateMonthlySummary(monthTx);

    points.push({
      monthKey: key,
      label: formatShortMonth(y, m),
      income: summary.income,
      expense: summary.expense,
      savings: summary.savings,
    });
  }

  return points;
}

export interface DailySpendPoint {
  day: string;
  expense: number;
  income: number;
}

export function buildDailyTrendSeries(
  monthTransactions: Transaction[],
  year: number,
  monthIndex: number
): DailySpendPoint[] {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const dailyExpense = new Array<number>(daysInMonth).fill(0);
  const dailyIncome = new Array<number>(daysInMonth).fill(0);

  for (const t of monthTransactions) {
    const dayNum = Number(t.date.split('-')[2]);
    if (dayNum >= 1 && dayNum <= daysInMonth) {
      if (t.type === 'expense') {
        dailyExpense[dayNum - 1] += t.amount;
      } else {
        dailyIncome[dayNum - 1] += t.amount;
      }
    }
  }

  return Array.from({ length: daysInMonth }, (_, i) => ({
    day: String(i + 1),
    expense: dailyExpense[i],
    income: dailyIncome[i],
  }));
}

export function calculateDeltaPercentage(current: number, previous: number): number | null {
  if (previous === 0) {
    return current === 0 ? 0 : null;
  }
  return ((current - previous) / Math.abs(previous)) * 100;
}

export function advanceRecurringDate(dateStr: string, frequency: RecurringFrequency): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);

  switch (frequency) {
    case 'weekly':
      date.setDate(date.getDate() + 7);
      break;
    case 'monthly':
      date.setMonth(date.getMonth() + 1);
      break;
    case 'quarterly':
      date.setMonth(date.getMonth() + 3);
      break;
    case 'yearly':
      date.setFullYear(date.getFullYear() + 1);
      break;
  }

  const ny = date.getFullYear();
  const nm = String(date.getMonth() + 1).padStart(2, '0');
  const nd = String(date.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function buildMonthlyReportCSV(params: {
  year: number;
  monthIndex: number;
  summary: MonthlySummary;
  previousSummary: MonthlySummary;
  breakdown: CategoryBreakdownItem[];
  transactions: Transaction[];
  overallBudget: number;
  currency: CurrencyCode;
}): string {
  const { year, monthIndex, summary, previousSummary, breakdown, transactions, overallBudget, currency } =
    params;
  const periodLabel = formatMonthYear(year, monthIndex);
  const esc = (v: string | number) => {
    const s = String(v ?? '');
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };

  const lines: string[] = [];
  lines.push(`"PaisaTrack — Monthly Financial Report (${periodLabel})"`);
  lines.push('');
  lines.push('"Metric","Current Month","Previous Month","Change"');
  lines.push(
    [
      'Total Income',
      formatCurrency(summary.income, currency),
      formatCurrency(previousSummary.income, currency),
      formatCurrency(summary.income - previousSummary.income, currency, { showSign: true }),
    ]
      .map(esc)
      .join(',')
  );
  lines.push(
    [
      'Total Expenses',
      formatCurrency(summary.expense, currency),
      formatCurrency(previousSummary.expense, currency),
      formatCurrency(summary.expense - previousSummary.expense, currency, { showSign: true }),
    ]
      .map(esc)
      .join(',')
  );
  lines.push(
    [
      'Net Savings',
      formatCurrency(summary.savings, currency),
      formatCurrency(previousSummary.savings, currency),
      formatCurrency(summary.savings - previousSummary.savings, currency, { showSign: true }),
    ]
      .map(esc)
      .join(',')
  );
  lines.push(
    [
      'Savings Rate',
      `${summary.savingsRate.toFixed(1)}%`,
      `${previousSummary.savingsRate.toFixed(1)}%`,
      `${(summary.savingsRate - previousSummary.savingsRate).toFixed(1)} pp`,
    ]
      .map(esc)
      .join(',')
  );
  lines.push(
    [
      'Overall Monthly Budget',
      formatCurrency(overallBudget, currency),
      '-',
      overallBudget > 0 ? formatCurrency(overallBudget - summary.expense, currency) + ' remaining' : 'Not set',
    ]
      .map(esc)
      .join(',')
  );

  lines.push('');
  lines.push('"Category Breakdown","Spent","Share %","Category Budget","Status"');
  for (const item of breakdown) {
    lines.push(
      [
        item.category,
        formatCurrency(item.amount, currency),
        `${item.percentage.toFixed(1)}%`,
        item.budget > 0 ? formatCurrency(item.budget, currency) : 'No limit',
        item.budget > 0 ? (item.overBudget ? 'Exceeded' : 'On Track') : '-',
      ]
        .map(esc)
        .join(',')
    );
  }

  lines.push('');
  lines.push('"Transactions","Date","Type","Category","Amount","Notes"');
  for (const t of transactions) {
    lines.push(
      [t.title, t.date, t.type.toUpperCase(), t.category, formatCurrency(t.amount, currency), t.notes ?? '']
        .map(esc)
        .join(',')
    );
  }

  return '\uFEFF' + lines.join('\r\n');
}
