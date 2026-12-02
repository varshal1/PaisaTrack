import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { createEmptyStore } from '../data/demoData';
import { api, AuthStoreResponse, SettingsUpdatePayload } from '../services/api';
import {
  AuthUser,
  CategoryName,
  FinanceStore,
  RecurringTransaction,
  SavingsGoal,
  ThemeMode,
  Transaction,
} from '../types/finance';

const THEME_PREF_KEY = 'paisatrack_theme';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'warning';
}

interface FinanceContextValue {
  user: AuthUser | null;
  authLoading: boolean;
  store: FinanceStore;
  toast: ToastMessage | null;
  dismissToast: () => void;
  notify: (text: string, tone?: ToastMessage['tone']) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (params: {
    email: string;
    password: string;
    displayName: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  completeOnboarding: () => Promise<void>;
  addTransaction: (tx: Omit<Transaction, 'id' | 'createdAt'>) => Promise<void>;
  updateTransaction: (
    id: string,
    updates: Partial<Omit<Transaction, 'id' | 'createdAt'>>
  ) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  setOverallBudget: (amount: number) => Promise<void>;
  setCategoryBudget: (category: CategoryName, amount: number) => Promise<void>;
  addRecurring: (rec: Omit<RecurringTransaction, 'id'>) => void;
  updateRecurring: (id: string, updates: Partial<Omit<RecurringTransaction, 'id'>>) => void;
  deleteRecurring: (id: string) => void;
  runRecurringNow: (id: string) => void;
  addGoal: (goal: Omit<SavingsGoal, 'id'>) => void;
  updateGoal: (id: string, updates: Partial<Omit<SavingsGoal, 'id'>>) => void;
  adjustGoalFunds: (id: string, delta: number) => void;
  deleteGoal: (id: string) => void;
  updateSettings: (updates: SettingsUpdatePayload) => Promise<void>;
  toggleTheme: () => void;
  clearDemoData: () => void;
  clearAllData: () => void;
  restoreDemoData: () => void;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

function getSavedTheme(): ThemeMode {
  try {
    const val = localStorage.getItem(THEME_PREF_KEY);
    if (val === 'dark' || val === 'light') return val;
  } catch {
    // ignore
  }
  return 'light';
}

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [store, setStore] = useState<FinanceStore>(() =>
    createEmptyStore({ displayName: 'User', currency: 'INR', theme: getSavedTheme() })
  );
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    setToast({ id: String(Date.now()), text, tone });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const applyServerState = useCallback((res: AuthStoreResponse) => {
    setUser(res.user);
    setStore(res.store);
    try {
      localStorage.setItem(THEME_PREF_KEY, res.store.settings.theme);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    let active = true;
    api
      .me()
      .then((res) => {
        if (active) applyServerState(res);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyServerState]);

  useEffect(() => {
    const root = document.documentElement;
    if (store.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_PREF_KEY, store.settings.theme);
    } catch {
      // ignore
    }
  }, [store.settings.theme]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const runMutation = useCallback(
    async (
      fn: () => Promise<AuthStoreResponse>,
      successMsg?: string,
      tone: ToastMessage['tone'] = 'success'
    ) => {
      try {
        const res = await fn();
        applyServerState(res);
        if (successMsg) notify(successMsg, tone);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Action failed', 'warning');
      }
    },
    [applyServerState, notify]
  );

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await api.login(email, password);
      applyServerState(res);
      notify(`Welcome back, ${res.user.displayName.split(' ')[0]}`);
    },
    [applyServerState, notify]
  );

  const register = useCallback(
    async (params: { email: string; password: string; displayName: string }) => {
      const res = await api.register(params);
      applyServerState(res);
      notify('Welcome to PaisaTrack! Your private account is ready.');
    },
    [applyServerState, notify]
  );

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      setUser(null);
      setStore(
        createEmptyStore({ displayName: 'User', currency: 'INR', theme: getSavedTheme() })
      );
      notify('Signed out securely', 'info');
    }
  }, [notify]);

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      await api.changePassword(currentPassword, newPassword);
      notify('Password updated and active sessions refreshed');
    },
    [notify]
  );

  const completeOnboarding = useCallback(async () => {
    await runMutation(
      () => api.updateSettings({ onboardingCompleted: true }),
      'Setup complete! Welcome to your PaisaTrack dashboard.'
    );
  }, [runMutation]);

  const addTransaction = useCallback(
    async (tx: Omit<Transaction, 'id' | 'createdAt'>) => {
      await runMutation(
        () => api.createTransaction(tx),
        `${tx.type === 'income' ? 'Income' : 'Expense'} "${tx.title}" saved`
      );
    },
    [runMutation]
  );

  const updateTransaction = useCallback(
    async (id: string, updates: Partial<Omit<Transaction, 'id' | 'createdAt'>>) => {
      await runMutation(() => api.updateTransaction(id, updates), 'Transaction updated');
    },
    [runMutation]
  );

  const deleteTransaction = useCallback(
    async (id: string) => {
      await runMutation(() => api.deleteTransaction(id), 'Transaction deleted', 'info');
    },
    [runMutation]
  );

  const setOverallBudget = useCallback(
    async (amount: number) => {
      await runMutation(() => api.setOverallBudget(amount), 'Monthly overall budget saved');
    },
    [runMutation]
  );

  const setCategoryBudget = useCallback(
    async (category: CategoryName, amount: number) => {
      await runMutation(
        () => api.setCategoryBudget(category, amount),
        `${category} budget updated`
      );
    },
    [runMutation]
  );

  const addRecurring = useCallback(
    (rec: Omit<RecurringTransaction, 'id'>) => {
      void runMutation(() => api.createRecurring(rec), `Recurring rule "${rec.title}" added`);
    },
    [runMutation]
  );

  const updateRecurring = useCallback(
    (id: string, updates: Partial<Omit<RecurringTransaction, 'id'>>) => {
      void runMutation(() => api.updateRecurring(id, updates), 'Recurring transaction updated');
    },
    [runMutation]
  );

  const deleteRecurring = useCallback(
    (id: string) => {
      void runMutation(() => api.deleteRecurring(id), 'Recurring rule removed', 'info');
    },
    [runMutation]
  );

  const runRecurringNow = useCallback(
    (id: string) => {
      void runMutation(() => api.runRecurringNow(id), 'Recurring transaction logged');
    },
    [runMutation]
  );

  const addGoal = useCallback(
    (goal: Omit<SavingsGoal, 'id'>) => {
      void runMutation(() => api.createGoal(goal), `Savings goal "${goal.name}" created`);
    },
    [runMutation]
  );

  const updateGoal = useCallback(
    (id: string, updates: Partial<Omit<SavingsGoal, 'id'>>) => {
      void runMutation(() => api.updateGoal(id, updates), 'Savings goal updated');
    },
    [runMutation]
  );

  const adjustGoalFunds = useCallback(
    (id: string, delta: number) => {
      void runMutation(
        () => api.adjustGoalFunds(id, delta),
        delta >= 0 ? 'Added funds to savings goal' : 'Withdrew funds from savings goal'
      );
    },
    [runMutation]
  );

  const deleteGoal = useCallback(
    (id: string) => {
      void runMutation(() => api.deleteGoal(id), 'Savings goal deleted', 'info');
    },
    [runMutation]
  );

  const updateSettings = useCallback(
    async (updates: SettingsUpdatePayload) => {
      await runMutation(() => api.updateSettings(updates), 'Settings saved');
    },
    [runMutation]
  );

  const toggleTheme = useCallback(() => {
    const nextTheme: ThemeMode = store.settings.theme === 'dark' ? 'light' : 'dark';
    setStore((prev) => ({
      ...prev,
      settings: { ...prev.settings, theme: nextTheme },
    }));
    if (user) {
      void api.updateSettings({ theme: nextTheme }).then(applyServerState).catch(() => {});
    }
  }, [store.settings.theme, user, applyServerState]);

  const clearDemoData = useCallback(() => {
    void runMutation(
      () => api.clearAllData(),
      'Sample data cleared — ready for your real finances',
      'info'
    );
  }, [runMutation]);

  const clearAllData = useCallback(() => {
    void runMutation(() => api.clearAllData(), 'All financial data cleared', 'info');
  }, [runMutation]);

  const restoreDemoData = useCallback(() => {
    void runMutation(() => api.restoreDemoData(), 'Sample demo data loaded');
  }, [runMutation]);

  return (
    <FinanceContext.Provider
      value={{
        user,
        authLoading,
        store,
        toast,
        dismissToast,
        notify,
        login,
        register,
        logout,
        changePassword,
        completeOnboarding,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        setOverallBudget,
        setCategoryBudget,
        addRecurring,
        updateRecurring,
        deleteRecurring,
        runRecurringNow,
        addGoal,
        updateGoal,
        adjustGoalFunds,
        deleteGoal,
        updateSettings,
        toggleTheme,
        clearDemoData,
        clearAllData,
        restoreDemoData,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
};

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) {
    throw new Error('useFinance must be used within a FinanceProvider');
  }
  return ctx;
}
