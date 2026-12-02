import React from 'react';
import { Calendar, Menu, Moon, Plus, Sun } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { NavTab } from '../../types/finance';
import { formatMonthYear } from '../../utils/format';

interface HeaderProps {
  activeTab: NavTab;
  onOpenMobileMenu: () => void;
  onOpenAddTransaction: () => void;
}

const TAB_TITLES: Record<NavTab, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Financial Overview',
    subtitle: 'Track your cashflow, savings, and monthly spending habits',
  },
  transactions: {
    title: 'Transaction History',
    subtitle: 'Search, filter, edit, and export your income and expenses',
  },
  budgets: {
    title: 'Budget Planner',
    subtitle: 'Set overall and category limits to stay ahead of overspending',
  },
  reports: {
    title: 'Monthly Reports',
    subtitle: 'Analyze trends, category breakdowns, and month-over-month deltas',
  },
  recurring: {
    title: 'Recurring Transactions',
    subtitle: 'Automate regular salary credits, rent, EMIs, and subscriptions',
  },
  goals: {
    title: 'Savings Goals',
    subtitle: 'Monitor progress toward your personal financial milestones',
  },
  settings: {
    title: 'Settings & Preferences',
    subtitle: 'Customize profile, currency format, monthly budget, and theme',
  },
};

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onOpenMobileMenu,
  onOpenAddTransaction,
}) => {
  const { store, toggleTheme } = useFinance();
  const meta = TAB_TITLES[activeTab];
  const now = new Date();
  const currentPeriod = formatMonthYear(now.getFullYear(), now.getMonth());

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/75 bg-white/80 px-4 py-3.5 backdrop-blur-xl sm:px-6 lg:px-8 dark:border-slate-800/75 dark:bg-slate-950/75">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-600 hover:bg-slate-50 lg:hidden dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate font-display text-lg font-bold tracking-tight text-slate-900 sm:text-xl dark:text-white">
              {activeTab === 'dashboard'
                ? `Welcome back, ${store.settings.displayName.split(' ')[0]}`
                : meta.title}
            </h1>
            <p className="hidden truncate text-xs text-slate-500 sm:block dark:text-slate-400">
              {meta.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50/90 px-3 py-2 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <Calendar className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            {currentPeriod}
          </span>

          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white transition-all active:scale-95"
            title={
              store.settings.theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'
            }
            aria-label="Toggle color theme"
          >
            {store.settings.theme === 'dark' ? (
              <Sun className="h-[18px] w-[18px] text-amber-400" />
            ) : (
              <Moon className="h-[18px] w-[18px]" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenAddTransaction}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 hover:from-emerald-500 hover:to-teal-500 active:scale-[0.98] transition-all sm:px-4"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Add Transaction</span>
            <span className="sm:hidden">Add</span>
          </button>
        </div>
      </div>
    </header>
  );
};
