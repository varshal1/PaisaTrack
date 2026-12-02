import React from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  LayoutDashboard,
  LogOut,
  PiggyBank,
  Plus,
  Repeat,
  Settings,
  Sparkles,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { NavTab } from '../../types/finance';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
  { id: 'budgets', label: 'Budgets', icon: PiggyBank },
  { id: 'reports', label: 'Monthly Reports', icon: BarChart3 },
  { id: 'recurring', label: 'Recurring', icon: Repeat },
  { id: 'goals', label: 'Savings Goals', icon: Target },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
}) => {
  const { store, user, logout } = useFinance();

  const handleNav = (id: NavTab) => {
    onSelectTab(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between p-4 sm:p-5">
      <div>
        {/* Brand */}
        <div className="flex items-center justify-between px-2 py-1.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-600 text-white shadow-glow-emerald">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white">
                PaisaTrack
              </span>
              <span className="block text-[11px] font-semibold tracking-wide text-emerald-600 dark:text-emerald-400">
                Personal Finance
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800 transition-colors"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6 px-2">
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
            Workspace
          </p>
        </div>

        {/* Navigation Links */}
        <nav className="mt-2 space-y-1" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`group relative flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 ${
                  active
                    ? 'bg-emerald-500/10 text-emerald-700 font-semibold dark:bg-emerald-500/15 dark:text-emerald-400'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                }`}
              >
                {active && (
                  <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-emerald-500" />
                )}
                <Icon
                  className={`h-[18px] w-[18px] transition-transform duration-150 group-hover:scale-105 ${
                    active
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Profile & Demo Indicator */}
      <div className="space-y-3 pt-4">
        {store.isDemoData && (
          <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50 to-orange-50/60 p-3.5 dark:border-amber-500/20 dark:from-amber-500/10 dark:to-orange-500/5">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              Sample Demo Mode
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-amber-700/90 dark:text-amber-300/80">
              Showing realistic sample entries. Clear anytime in Settings.
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={() => handleNav('settings')}
          className="flex w-full items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 text-left transition-colors hover:bg-slate-100/80 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:bg-slate-800/70"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-slate-700 to-slate-900 text-xs font-bold text-white shadow-sm dark:from-emerald-500 dark:to-teal-600">
            {store.settings.displayName
              .split(' ')
              .map((w) => w[0])
              .join('')
              .slice(0, 2)
              .toUpperCase() || 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
              {store.settings.displayName}
            </p>
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {user?.email ?? `SQLite • ${store.settings.currency}`}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            void logout();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200/80 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-rose-500/10 dark:hover:text-rose-400 transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[260px] lg:shrink-0 lg:flex-col lg:border-r lg:border-slate-200/80 lg:bg-white/95 dark:lg:border-slate-800/80 dark:lg:bg-slate-900/95">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-sm transition-opacity"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white shadow-2xl dark:bg-slate-900 animate-fade-in">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
};

interface MobileBottomNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenAddTransaction: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  onSelectTab,
  onOpenAddTransaction,
}) => {
  const leftItems: { id: NavTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
    { id: 'transactions', label: 'History', icon: ArrowLeftRight },
  ];
  const rightItems: { id: NavTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'budgets', label: 'Budgets', icon: PiggyBank },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
  ];

  const renderBtn = (item: { id: NavTab; label: string; icon: React.FC<{ className?: string }> }) => {
    const Icon = item.icon;
    const active = activeTab === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => onSelectTab(item.id)}
        className={`flex flex-1 flex-col items-center justify-center gap-1 py-1.5 text-[11px] font-medium transition-colors ${
          active
            ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
        }`}
      >
        <Icon className={`h-5 w-5 ${active ? 'scale-105' : ''} transition-transform`} />
        <span>{item.label}</span>
      </button>
    );
  };

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="fixed bottom-0 inset-x-0 z-40 border-t border-slate-200/80 bg-white/95 px-2 pt-1.5 pb-safe shadow-nav-float backdrop-blur-lg lg:hidden dark:border-slate-800/80 dark:bg-slate-900/95"
    >
      <div className="mx-auto flex max-w-md items-center justify-around">
        {leftItems.map(renderBtn)}

        <button
          type="button"
          onClick={onOpenAddTransaction}
          className="mx-1 -mt-5 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-glow-emerald active:scale-95 transition-transform"
          aria-label="Add transaction"
        >
          <Plus className="h-6 w-6" />
        </button>

        {rightItems.map(renderBtn)}
      </div>
    </nav>
  );
};
