import { CategoryName, CurrencyCode } from '../types/finance';

export interface CategoryMeta {
  name: CategoryName;
  color: string;
  bgClass: string;
  textClass: string;
  defaultType: 'income' | 'expense' | 'both';
}

export const DEFAULT_CATEGORIES: CategoryMeta[] = [
  {
    name: 'Food',
    color: '#F97316',
    bgClass: 'bg-orange-500/10 dark:bg-orange-500/15',
    textClass: 'text-orange-600 dark:text-orange-400',
    defaultType: 'expense',
  },
  {
    name: 'Travel',
    color: '#0EA5E9',
    bgClass: 'bg-sky-500/10 dark:bg-sky-500/15',
    textClass: 'text-sky-600 dark:text-sky-400',
    defaultType: 'expense',
  },
  {
    name: 'Shopping',
    color: '#EC4899',
    bgClass: 'bg-pink-500/10 dark:bg-pink-500/15',
    textClass: 'text-pink-600 dark:text-pink-400',
    defaultType: 'expense',
  },
  {
    name: 'Bills',
    color: '#EF4444',
    bgClass: 'bg-red-500/10 dark:bg-red-500/15',
    textClass: 'text-red-600 dark:text-red-400',
    defaultType: 'expense',
  },
  {
    name: 'Education',
    color: '#8B5CF6',
    bgClass: 'bg-violet-500/10 dark:bg-violet-500/15',
    textClass: 'text-violet-600 dark:text-violet-400',
    defaultType: 'expense',
  },
  {
    name: 'Entertainment',
    color: '#F59E0B',
    bgClass: 'bg-amber-500/10 dark:bg-amber-500/15',
    textClass: 'text-amber-600 dark:text-amber-400',
    defaultType: 'expense',
  },
  {
    name: 'Health',
    color: '#14B8A6',
    bgClass: 'bg-teal-500/10 dark:bg-teal-500/15',
    textClass: 'text-teal-600 dark:text-teal-400',
    defaultType: 'expense',
  },
  {
    name: 'Rent',
    color: '#6366F1',
    bgClass: 'bg-indigo-500/10 dark:bg-indigo-500/15',
    textClass: 'text-indigo-600 dark:text-indigo-400',
    defaultType: 'expense',
  },
  {
    name: 'Salary',
    color: '#10B981',
    bgClass: 'bg-emerald-500/10 dark:bg-emerald-500/15',
    textClass: 'text-emerald-600 dark:text-emerald-400',
    defaultType: 'income',
  },
  {
    name: 'Freelance',
    color: '#059669',
    bgClass: 'bg-emerald-600/10 dark:bg-emerald-500/15',
    textClass: 'text-emerald-700 dark:text-emerald-400',
    defaultType: 'income',
  },
  {
    name: 'Business',
    color: '#22C55E',
    bgClass: 'bg-green-500/10 dark:bg-green-500/15',
    textClass: 'text-green-600 dark:text-green-400',
    defaultType: 'both',
  },
  {
    name: 'Other',
    color: '#64748B',
    bgClass: 'bg-slate-500/10 dark:bg-slate-500/20',
    textClass: 'text-slate-600 dark:text-slate-300',
    defaultType: 'both',
  },
];

export const CATEGORY_MAP: Record<CategoryName, CategoryMeta> = DEFAULT_CATEGORIES.reduce(
  (acc, item) => {
    acc[item.name] = item;
    return acc;
  },
  {} as Record<CategoryName, CategoryMeta>
);

export const EXPENSE_BUDGET_CATEGORIES: CategoryName[] = [
  'Food',
  'Travel',
  'Shopping',
  'Bills',
  'Education',
  'Entertainment',
  'Health',
  'Rent',
  'Other',
];

export interface CurrencyOption {
  code: CurrencyCode;
  symbol: string;
  label: string;
  locale: string;
}

export const CURRENCY_OPTIONS: CurrencyOption[] = [
  { code: 'INR', symbol: '₹', label: 'Indian Rupee (₹) — 1,25,000', locale: 'en-IN' },
  { code: 'USD', symbol: '$', label: 'US Dollar ($) — 125,000', locale: 'en-US' },
  { code: 'EUR', symbol: '€', label: 'Euro (€) — 125,000', locale: 'en-IE' },
  { code: 'GBP', symbol: '£', label: 'British Pound (£) — 125,000', locale: 'en-GB' },
];
