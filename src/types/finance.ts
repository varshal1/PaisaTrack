export type TransactionType = 'income' | 'expense';

export type CategoryName =
  | 'Food'
  | 'Travel'
  | 'Shopping'
  | 'Bills'
  | 'Education'
  | 'Entertainment'
  | 'Health'
  | 'Rent'
  | 'Salary'
  | 'Freelance'
  | 'Business'
  | 'Other';

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: CategoryName;
  date: string; // YYYY-MM-DD
  notes?: string;
  recurringId?: string;
  createdAt: string;
}

export type RecurringFrequency = 'weekly' | 'monthly' | 'quarterly' | 'yearly';

export interface RecurringTransaction {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: CategoryName;
  frequency: RecurringFrequency;
  nextDueDate: string; // YYYY-MM-DD
  notes?: string;
  active: boolean;
  lastRunDate?: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string; // YYYY-MM-DD
  color: string;
  notes?: string;
}

export interface BudgetConfig {
  overallMonthly: number;
  categories: Partial<Record<CategoryName, number>>;
}

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

export type ThemeMode = 'light' | 'dark';

export interface UserSettings {
  displayName: string;
  currency: CurrencyCode;
  theme: ThemeMode;
}

export type NavTab =
  | 'dashboard'
  | 'transactions'
  | 'budgets'
  | 'reports'
  | 'recurring'
  | 'goals'
  | 'settings';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
}

export interface FinanceStore {
  transactions: Transaction[];
  budgets: BudgetConfig;
  recurring: RecurringTransaction[];
  goals: SavingsGoal[];
  settings: UserSettings;
  onboardingCompleted: boolean;
  isDemoData: boolean;
}
