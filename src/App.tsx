import React, { useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { CheckCircle2, Wallet, X } from 'lucide-react';
import { AuthScreen } from './components/Auth/AuthScreen';
import { BudgetsView } from './components/Budgets/BudgetsView';
import { TransactionModal } from './components/Common/TransactionModal';
import { DashboardView } from './components/Dashboard/DashboardView';
import { GoalsView } from './components/Goals/GoalsView';
import { Header } from './components/Layout/Header';
import { MobileBottomNav, Sidebar } from './components/Layout/Sidebar';
import { OnboardingWizard } from './components/Onboarding/OnboardingWizard';
import { RecurringView } from './components/Recurring/RecurringView';
import { ReportsView } from './components/Reports/ReportsView';
import { SettingsView } from './components/Settings/SettingsView';
import { TransactionsView } from './components/Transactions/TransactionsView';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import { NavTab, Transaction } from './types/finance';

const AppShell: React.FC = () => {
  const { user, authLoading, store, toast, dismissToast } = useFinance();
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const openAddTx = () => {
    setEditingTx(null);
    setTxModalOpen(true);
  };

  const openEditTx = (tx: Transaction) => {
    setEditingTx(tx);
    setTxModalOpen(true);
  };

  return (
    <>
      {authLoading ? (
        <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#F6F8FB] text-slate-900 dark:bg-[#070B14] dark:text-slate-100">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-glow-emerald animate-pulse">
            <Wallet className="h-6 w-6" />
          </div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
            Loading your private PaisaTrack workspace...
          </p>
        </div>
      ) : !user ? (
        <AuthScreen />
      ) : !store.onboardingCompleted ? (
        <OnboardingWizard />
      ) : (
        <div className="flex min-h-screen bg-[#F6F8FB] text-slate-900 dark:bg-[#070B14] dark:text-slate-100">
          <Sidebar
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            mobileOpen={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
          />

          <div className="flex min-w-0 flex-1 flex-col">
            <Header
              activeTab={activeTab}
              onOpenMobileMenu={() => setMobileMenuOpen(true)}
              onOpenAddTransaction={openAddTx}
            />

            <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-5 pb-24 sm:px-6 sm:pt-6 lg:px-8 lg:py-8">
              <div key={activeTab} className="animate-fade-in">
                {activeTab === 'dashboard' && (
                  <DashboardView
                    onNavigate={setActiveTab}
                    onAddTransaction={openAddTx}
                    onEditTransaction={openEditTx}
                  />
                )}
                {activeTab === 'transactions' && (
                  <TransactionsView
                    onAddTransaction={openAddTx}
                    onEditTransaction={openEditTx}
                  />
                )}
                {activeTab === 'budgets' && <BudgetsView />}
                {activeTab === 'reports' && (
                  <ReportsView
                    onAddTransaction={openAddTx}
                    onExploreDashboard={() => setActiveTab('dashboard')}
                  />
                )}
                {activeTab === 'recurring' && <RecurringView />}
                {activeTab === 'goals' && <GoalsView />}
                {activeTab === 'settings' && <SettingsView />}
              </div>
            </main>
          </div>

          <MobileBottomNav
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            onOpenAddTransaction={openAddTx}
          />

          <TransactionModal
            isOpen={txModalOpen}
            editingTransaction={editingTx}
            onClose={() => {
              setTxModalOpen(false);
              setEditingTx(null);
            }}
          />
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 right-4 z-50 flex items-center gap-2.5 rounded-2xl border border-slate-700/80 bg-slate-900/95 px-4 py-3 text-sm font-medium text-white shadow-2xl backdrop-blur-md lg:bottom-6 lg:right-6 dark:border-slate-700 dark:bg-slate-800/95 animate-scale-in"
        >
          <CheckCircle2
            className={`h-4 w-4 shrink-0 ${
              toast.tone === 'warning'
                ? 'text-amber-400'
                : toast.tone === 'info'
                ? 'text-sky-400'
                : 'text-emerald-400'
            }`}
          />
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={dismissToast}
            className="ml-1 rounded p-0.5 text-slate-400 hover:text-white"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </>
  );
};

export function App() {
  return (
    <FinanceProvider>
      <AppShell />
      <Analytics />
    </FinanceProvider>
  );
}

export default App;
