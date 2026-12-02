import { createDemoStore } from '../data/demoData';
import {
  AuthUser,
  CategoryName,
  CurrencyCode,
  FinanceStore,
  RecurringTransaction,
  SavingsGoal,
  ThemeMode,
  Transaction,
  UserSettings,
} from '../types/finance';
import { advanceRecurringDate } from '../utils/finance';
import { toISODate } from '../utils/format';
import { isSupabaseConfigured, supabase } from './supabaseClient';

export interface AuthStoreResponse {
  user: AuthUser;
  store: FinanceStore;
}

export type SettingsUpdatePayload = Partial<UserSettings> & {
  onboardingCompleted?: boolean;
};

async function restRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

async function requireSupabaseUserId(): Promise<{ id: string; email: string }> {
  if (!supabase) throw new Error('Supabase is not configured');
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    throw new Error('Authentication required. Please sign in.');
  }
  return { id: user.id, email: user.email ?? '' };
}

async function fetchSupabaseStore(userId: string, email: string): Promise<AuthStoreResponse> {
  if (!supabase) throw new Error('Supabase is not configured');

  // Ensure profile exists (trigger handles normal signups, fallback handles edge cases)
  let { data: profile, error: profileErr } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (profileErr) throw new Error(profileErr.message);

  if (!profile) {
    const fallbackName = email.split('@')[0] || 'User';
    const { data: inserted, error: insertErr } = await supabase
      .from('profiles')
      .insert({
        id: userId,
        email,
        display_name: fallbackName,
        currency: 'INR',
        theme: 'light',
        overall_budget: 0,
        onboarding_completed: false,
        is_demo_data: false,
      })
      .select('*')
      .single();
    if (insertErr) throw new Error(insertErr.message);
    profile = inserted;
  }

  // Process any due recurring rules
  const today = toISODate(new Date());
  const { data: dueRec } = await supabase
    .from('recurring_transactions')
    .select('*')
    .eq('user_id', userId)
    .eq('active', true)
    .lte('next_due_date', today);

  if (dueRec && dueRec.length > 0) {
    for (const rec of dueRec) {
      let nextDate = rec.next_due_date as string;
      let lastRunDate = rec.last_run_date as string | null;
      let guard = 0;

      while (nextDate <= today && guard < 12) {
        guard += 1;
        await supabase.from('transactions').insert({
          user_id: userId,
          title: rec.title,
          amount: Number(rec.amount),
          type: rec.type,
          category: rec.category,
          date: nextDate,
          notes: rec.notes ? `${rec.notes} (Recurring)` : 'Auto-logged recurring transaction',
          recurring_id: rec.id,
        });
        lastRunDate = nextDate;
        nextDate = advanceRecurringDate(nextDate, rec.frequency);
      }

      if (guard > 0) {
        await supabase
          .from('recurring_transactions')
          .update({ next_due_date: nextDate, last_run_date: lastRunDate })
          .eq('id', rec.id)
          .eq('user_id', userId);
      }
    }
  }

  const [txRes, budgetRes, recRes, goalRes] = await Promise.all([
    supabase
      .from('transactions')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase.from('category_budgets').select('*').eq('user_id', userId),
    supabase
      .from('recurring_transactions')
      .select('*')
      .eq('user_id', userId)
      .order('next_due_date', { ascending: true }),
    supabase.from('savings_goals').select('*').eq('user_id', userId),
  ]);

  if (txRes.error) throw new Error(txRes.error.message);
  if (budgetRes.error) throw new Error(budgetRes.error.message);
  if (recRes.error) throw new Error(recRes.error.message);
  if (goalRes.error) throw new Error(goalRes.error.message);

  const categories: Partial<Record<CategoryName, number>> = {};
  for (const row of budgetRes.data ?? []) {
    categories[row.category as CategoryName] = Number(row.amount);
  }

  return {
    user: {
      id: userId,
      email: profile.email || email,
      displayName: profile.display_name,
    },
    store: {
      transactions: (txRes.data ?? []).map((t) => ({
        id: t.id,
        title: t.title,
        amount: Number(t.amount),
        type: t.type,
        category: t.category,
        date: t.date,
        notes: t.notes ?? undefined,
        recurringId: t.recurring_id ?? undefined,
        createdAt: t.created_at,
      })),
      budgets: {
        overallMonthly: Number(profile.overall_budget ?? 0),
        categories,
      },
      recurring: (recRes.data ?? []).map((r) => ({
        id: r.id,
        title: r.title,
        amount: Number(r.amount),
        type: r.type,
        category: r.category,
        frequency: r.frequency,
        nextDueDate: r.next_due_date,
        notes: r.notes ?? undefined,
        active: Boolean(r.active),
        lastRunDate: r.last_run_date ?? undefined,
      })),
      goals: (goalRes.data ?? []).map((g) => ({
        id: g.id,
        name: g.name,
        targetAmount: Number(g.target_amount),
        currentAmount: Number(g.current_amount),
        targetDate: g.target_date,
        color: g.color,
        notes: g.notes ?? undefined,
      })),
      settings: {
        displayName: profile.display_name,
        currency: profile.currency as CurrencyCode,
        theme: profile.theme as ThemeMode,
      },
      onboardingCompleted: Boolean(profile.onboarding_completed),
      isDemoData: Boolean(profile.is_demo_data),
    },
  };
}

export const api = {
  isCloudSupabase: isSupabaseConfigured,

  // Auth
  me: async (): Promise<AuthStoreResponse> => {
    if (isSupabaseConfigured && supabase) {
      const user = await requireSupabaseUserId();
      return fetchSupabaseStore(user.id, user.email);
    }
    return restRequest<AuthStoreResponse>('/api/auth/me');
  },

  login: async (email: string, password: string): Promise<AuthStoreResponse> => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error || !data.user) {
        throw new Error(error?.message || 'Invalid email or password.');
      }
      return fetchSupabaseStore(data.user.id, data.user.email ?? email);
    }
    return restRequest<AuthStoreResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  register: async (params: {
    email: string;
    password: string;
    displayName: string;
  }): Promise<AuthStoreResponse> => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: params.email,
        password: params.password,
        options: {
          data: { display_name: params.displayName },
        },
      });
      if (error) throw new Error(error.message);
      if (!data.user) throw new Error('Account could not be created.');
      if (!data.session) {
        throw new Error(
          'Account created! Please check your email inbox to confirm your address, then sign in.'
        );
      }
      // Update display_name in case trigger ran before metadata was ready
      await supabase
        .from('profiles')
        .update({ display_name: params.displayName })
        .eq('id', data.user.id);
      return fetchSupabaseStore(data.user.id, data.user.email ?? params.email);
    }
    return restRequest<AuthStoreResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  logout: async (): Promise<{ ok: boolean }> => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
      return { ok: true };
    }
    return restRequest<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  },

  changePassword: async (
    currentPassword: string,
    newPassword: string
  ): Promise<{ ok: boolean }> => {
    if (isSupabaseConfigured && supabase) {
      const user = await requireSupabaseUserId();
      // Re-verify current password before updating
      const { error: verifyErr } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      });
      if (verifyErr) {
        throw new Error('Current password is incorrect.');
      }
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw new Error(error.message);
      return { ok: true };
    }
    return restRequest<{ ok: boolean }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  // Transactions
  createTransaction: async (
    tx: Omit<Transaction, 'id' | 'createdAt'>
  ): Promise<AuthStoreResponse> => {
    if (isSupabaseConfigured && supabase) {
      const user = await requireSupabaseUserId();
      const { error } = await supabase.from('transactions').insert({
        user_id: user.id,
        title: tx.title,
        amount: tx.amount,
        type: tx.type,
        category: tx.category,
        date: tx.date,
        notes: tx.notes ?? null,
      });
      if (error) throw new Error(error.message);
      await supabase.from('profiles').update({ is_demo_data: false }).eq('id', user.id);
      return fetchSupabaseStore(user.id, user.email);
    }
    return restRequest<AuthStoreResponse>('/api/transactions', {
      method: 'POST',
      body: JSON.stringify(tx),
    });
  },

  updateTransaction: async (
    id: string,
    updates: Partial<Omit<Transaction, 'id' | 'createdAt'>>
  ): Promise<AuthStoreResponse> => {
    if (isSupabaseConfigured && supabase) {
      const user = await requireSupabaseUserId();
      const { error } = await supabase
        .from('transactions')
        .update({
          ...(updates.title !== undefined ? { title: updates.title } : {}),
          ...(updates.amount !== undefined ? { amount: updates.amount } : {}),
          ...(updates.type !== undefined ? { type: updates.type } : {}),
          ...(updates.category !== undefined ? { category: updates.category } : {}),
          ...(updates.date !== undefined ? { date: updates.date } : {}),
          ...(updates.notes !== undefined ? { notes: updates.notes || null } : {}),
        })
        .eq('id', id)
        .eq('user_id', user.id);
      if (error) throw new Error(error.message);
      return fetchSupabaseStore(user.id, user.email);
    }
    return restRequest<AuthStoreResponse>(`/api/transactions/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  },

  deleteTransaction: async (id: string): Promise<AuthStoreResponse> => {
    if (isSupabaseConfigured && supabase) {
      const user = await requireSupabaseUserId();
      const { error } = await supabase
        .from('transactions')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);
      if (error) throw new Error(error.message);
      return fetchSupabaseStore(user.id, user.email);
    }
    return restRequest<AuthStoreResponse>(`/api/transactions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  // Budgets
  setOverallBudget: async (amount: number): Promise<AuthStoreResponse> => {
    if (isSupabaseConfigured && supabase) {
      const user = await requireSupabaseUserId();
      const { error } = await supabase
        .from('profiles')
        .update({ overall_budget: Math.max(0, amount) })
        .eq('id', user.id);
      if (error) throw new Error(error.message);
      return fetchSupabaseStore(user.id, user.email);
    }
    return restRequest<AuthStoreResponse>('/api/budgets/overall', {
      method: 'PUT',
      body: JSON.stringify({ amount }),
    });
  },

  setCategoryBudget: async (
    category: CategoryName,
    amount: number
  ): Promise<AuthStoreResponse> => {
    if (isSupabaseConfigured && supabase) {
      const user = await requireSupabaseUserId();
      if (amount <= 0) {
        const { error } = await supabase
          .from('category_budgets')
          .delete()
          .eq('user_id', user.id)
          .eq('category', category);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await supabase.from('category_budgets').upsert(
          {
            user_id: user.id,
            category,
            amount,
          },
          { onConflict: 'user_id,category' }
        );
        if (error) throw new Error(error.message);
      }
      return fetchSupabaseStore(user.id, user.email);
    }
    return restRequest<AuthStoreResponse>(
      `/api/budgets/category/${encodeURIComponent(category)}`,
      {
        method: 'PUT',
        body: JSON.stringify({ amount }),
      }
    );
  },

  // Recurring
  createRecurring: async (
    rec: Omit<RecurringTransaction, 'id'>
  ): Promise<AuthStoreResponse> => {
    if (isSupabaseConfigured && supabase) {
      const user = await requireSupabaseUserId();
      const { error } = await supabase.from('recurring_transactions').insert({
        user_id: user.id,
        title: rec.title,
        amount: rec.amount,
        type: rec.type,
        category: rec.category,
        frequency: rec.frequency,
        next_due_date: rec.nextDueDate,
        notes: rec.notes ?? null,
        active: rec.active,
      });
      if (error) throw new Error(error.message);
      return fetchSupabaseStore(user.id, user.email);
    }
    return restRequest<AuthStoreResponse>('/api/recurring', {
      method: 'POST',
      body: JSON.stringify(rec),
    });
  },

  updateRecurring: async (
    id: string,
    updates: Partial<Omit<RecurringTransaction, 'id'>>
  ): Promise<AuthStoreResponse> => {
    if (isSupabaseConfigured && supabase) {
      const user = await requireSupabaseUserId();
      const { error } = await supabase
        .from('recurring_transactions')
        .update({
          ...(updates.title !== undefined ? { title: updates.title } : {}),
          ...(updates.amount !== undefined ? { amount: updates.amount } : {}),
          ...(updates.type !== undefined ? { type: updates.type } : {}),
          ...(updates.category !== undefined ? { category: updates.category } : {}),
          ...(updates.frequency !== undefined ? { frequency: updates.frequency } : {}),
          ...(updates.nextDueDate !== undefined ? { next_due_date: updates.nextDueDate } : {}),
          ...(updates.notes !== undefined ? { notes: updates.notes || null } : {}),
          ...(updates.active !== undefined ? { active: updates.active } : {}),
        })
        .eq('id', id)
        .eq('user_id', user.id);
      if (error) throw new Error(error.message);
      return fetchSupabaseStore(user.id, user.email);
    }
    return restRequest<AuthStoreResponse>(`/api/recurring/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  },

  deleteRecurring: async (id: string): Promise<AuthStoreResponse> => {
    if (isSupabaseConfigured && supabase) {
      const user = await requireSupabaseUserId();
      const { error } = await supabase
        .from('recurring_transactions')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);
      if (error) throw new Error(error.message);
      return fetchSupabaseStore(user.id, user.email);
    }
    return restRequest<AuthStoreResponse>(`/api/recurring/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  runRecurringNow: async (id: string): Promise<AuthStoreResponse> => {
    if (isSupabaseConfigured && supabase) {
      const user = await requireSupabaseUserId();
      const { data: rec, error: fetchErr } = await supabase
        .from('recurring_transactions')
        .select('*')
        .eq('id', id)
        .eq('user_id', user.id)
        .single();
      if (fetchErr || !rec) throw new Error('Recurring rule not found.');

      const today = toISODate(new Date());
      await supabase.from('transactions').insert({
        user_id: user.id,
        title: rec.title,
        amount: Number(rec.amount),
        type: rec.type,
        category: rec.category,
        date: today,
        notes: rec.notes ? `${rec.notes} (Recurring)` : 'Logged from recurring rule',
        recurring_id: rec.id,
      });
      await supabase
        .from('recurring_transactions')
        .update({
          last_run_date: today,
          next_due_date: advanceRecurringDate(rec.next_due_date, rec.frequency),
        })
        .eq('id', id)
        .eq('user_id', user.id);

      return fetchSupabaseStore(user.id, user.email);
    }
    return restRequest<AuthStoreResponse>(`/api/recurring/${encodeURIComponent(id)}/run`, {
      method: 'POST',
    });
  },

  // Goals
  createGoal: async (goal: Omit<SavingsGoal, 'id'>): Promise<AuthStoreResponse> => {
    if (isSupabaseConfigured && supabase) {
      const user = await requireSupabaseUserId();
      const { error } = await supabase.from('savings_goals').insert({
        user_id: user.id,
        name: goal.name,
        target_amount: goal.targetAmount,
        current_amount: goal.currentAmount ?? 0,
        target_date: goal.targetDate,
        color: goal.color,
        notes: goal.notes ?? null,
      });
      if (error) throw new Error(error.message);
      return fetchSupabaseStore(user.id, user.email);
    }
    return restRequest<AuthStoreResponse>('/api/goals', {
      method: 'POST',
      body: JSON.stringify(goal),
    });
  },

  updateGoal: async (
    id: string,
    updates: Partial<Omit<SavingsGoal, 'id'>>
  ): Promise<AuthStoreResponse> => {
    if (isSupabaseConfigured && supabase) {
      const user = await requireSupabaseUserId();
      const { error } = await supabase
        .from('savings_goals')
        .update({
          ...(updates.name !== undefined ? { name: updates.name } : {}),
          ...(updates.targetAmount !== undefined ? { target_amount: updates.targetAmount } : {}),
          ...(updates.currentAmount !== undefined ? { current_amount: updates.currentAmount } : {}),
          ...(updates.targetDate !== undefined ? { target_date: updates.targetDate } : {}),
          ...(updates.color !== undefined ? { color: updates.color } : {}),
          ...(updates.notes !== undefined ? { notes: updates.notes || null } : {}),
        })
        .eq('id', id)
        .eq('user_id', user.id);
      if (error) throw new Error(error.message);
      return fetchSupabaseStore(user.id, user.email);
    }
    return restRequest<AuthStoreResponse>(`/api/goals/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  },

  adjustGoalFunds: async (id: string, delta: number): Promise<AuthStoreResponse> => {
    if (isSupabaseConfigured && supabase) {
      const user = await requireSupabaseUserId();
      const { data: goal, error: fetchErr } = await supabase
        .from('savings_goals')
        .select('current_amount')
        .eq('id', id)
        .eq('user_id', user.id)
        .single();
      if (fetchErr || !goal) throw new Error('Savings goal not found.');

      const nextAmt = Math.max(0, Number(goal.current_amount) + delta);
      const { error } = await supabase
        .from('savings_goals')
        .update({ current_amount: nextAmt })
        .eq('id', id)
        .eq('user_id', user.id);
      if (error) throw new Error(error.message);
      return fetchSupabaseStore(user.id, user.email);
    }
    return restRequest<AuthStoreResponse>(`/api/goals/${encodeURIComponent(id)}/adjust`, {
      method: 'POST',
      body: JSON.stringify({ delta }),
    });
  },

  deleteGoal: async (id: string): Promise<AuthStoreResponse> => {
    if (isSupabaseConfigured && supabase) {
      const user = await requireSupabaseUserId();
      const { error } = await supabase
        .from('savings_goals')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);
      if (error) throw new Error(error.message);
      return fetchSupabaseStore(user.id, user.email);
    }
    return restRequest<AuthStoreResponse>(`/api/goals/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  // Settings & Data
  updateSettings: async (updates: SettingsUpdatePayload): Promise<AuthStoreResponse> => {
    if (isSupabaseConfigured && supabase) {
      const user = await requireSupabaseUserId();
      const { error } = await supabase
        .from('profiles')
        .update({
          ...(updates.displayName !== undefined ? { display_name: updates.displayName } : {}),
          ...(updates.currency !== undefined ? { currency: updates.currency } : {}),
          ...(updates.theme !== undefined ? { theme: updates.theme } : {}),
          ...(updates.onboardingCompleted !== undefined
            ? { onboarding_completed: updates.onboardingCompleted }
            : {}),
        })
        .eq('id', user.id);
      if (error) throw new Error(error.message);
      return fetchSupabaseStore(user.id, user.email);
    }
    return restRequest<AuthStoreResponse>('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  },

  clearAllData: async (): Promise<AuthStoreResponse> => {
    if (isSupabaseConfigured && supabase) {
      const user = await requireSupabaseUserId();
      await Promise.all([
        supabase.from('transactions').delete().eq('user_id', user.id),
        supabase.from('category_budgets').delete().eq('user_id', user.id),
        supabase.from('recurring_transactions').delete().eq('user_id', user.id),
        supabase.from('savings_goals').delete().eq('user_id', user.id),
      ]);
      await supabase
        .from('profiles')
        .update({ overall_budget: 0, is_demo_data: false })
        .eq('id', user.id);
      return fetchSupabaseStore(user.id, user.email);
    }
    return restRequest<AuthStoreResponse>('/api/data/clear', {
      method: 'POST',
    });
  },

  restoreDemoData: async (): Promise<AuthStoreResponse> => {
    if (isSupabaseConfigured && supabase) {
      const user = await requireSupabaseUserId();
      const demo = createDemoStore();
      await Promise.all([
        supabase.from('transactions').delete().eq('user_id', user.id),
        supabase.from('category_budgets').delete().eq('user_id', user.id),
        supabase.from('recurring_transactions').delete().eq('user_id', user.id),
        supabase.from('savings_goals').delete().eq('user_id', user.id),
      ]);

      await supabase.from('transactions').insert(
        demo.transactions.map((t) => ({
          user_id: user.id,
          title: t.title,
          amount: t.amount,
          type: t.type,
          category: t.category,
          date: t.date,
          notes: t.notes ?? null,
        }))
      );

      const budgetRows = Object.entries(demo.budgets.categories).map(([category, amount]) => ({
        user_id: user.id,
        category,
        amount: amount ?? 0,
      }));
      if (budgetRows.length > 0) {
        await supabase.from('category_budgets').insert(budgetRows);
      }

      await supabase.from('recurring_transactions').insert(
        demo.recurring.map((r) => ({
          user_id: user.id,
          title: r.title,
          amount: r.amount,
          type: r.type,
          category: r.category,
          frequency: r.frequency,
          next_due_date: r.nextDueDate,
          notes: r.notes ?? null,
          active: r.active,
        }))
      );

      await supabase.from('savings_goals').insert(
        demo.goals.map((g) => ({
          user_id: user.id,
          name: g.name,
          target_amount: g.targetAmount,
          current_amount: g.currentAmount,
          target_date: g.targetDate,
          color: g.color,
          notes: g.notes ?? null,
        }))
      );

      await supabase
        .from('profiles')
        .update({ overall_budget: demo.budgets.overallMonthly, is_demo_data: true })
        .eq('id', user.id);

      return fetchSupabaseStore(user.id, user.email);
    }
    return restRequest<AuthStoreResponse>('/api/data/restore-demo', {
      method: 'POST',
    });
  },
};
