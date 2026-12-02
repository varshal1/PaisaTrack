-- PaisaTrack — Supabase PostgreSQL Schema & Row Level Security (RLS)
-- Hardened with `to authenticated` and `(select auth.uid())` per Supabase best practices.

create extension if not exists pgcrypto;

-- 1. User Profiles (1-to-1 with Supabase Auth users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text not null default 'User',
  currency text not null default 'INR' check (currency in ('INR', 'USD', 'EUR', 'GBP')),
  theme text not null default 'light' check (theme in ('light', 'dark')),
  overall_budget numeric(14, 2) not null default 0 check (overall_budget >= 0),
  onboarding_completed boolean not null default false,
  is_demo_data boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2. Transactions
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  amount numeric(14, 2) not null check (amount > 0),
  type text not null check (type in ('income', 'expense')),
  category text not null check (
    category in (
      'Food', 'Travel', 'Shopping', 'Bills', 'Education',
      'Entertainment', 'Health', 'Rent', 'Salary', 'Freelance', 'Business', 'Other'
    )
  ),
  date date not null,
  notes text,
  recurring_id uuid,
  created_at timestamptz not null default now()
);

create index if not exists idx_transactions_user_date
  on public.transactions (user_id, date desc, created_at desc);

-- 3. Category Budgets
create table if not exists public.category_budgets (
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (
    category in (
      'Food', 'Travel', 'Shopping', 'Bills', 'Education',
      'Entertainment', 'Health', 'Rent', 'Salary', 'Freelance', 'Business', 'Other'
    )
  ),
  amount numeric(14, 2) not null check (amount >= 0),
  primary key (user_id, category)
);

-- 4. Recurring Transactions
create table if not exists public.recurring_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  amount numeric(14, 2) not null check (amount > 0),
  type text not null check (type in ('income', 'expense')),
  category text not null check (
    category in (
      'Food', 'Travel', 'Shopping', 'Bills', 'Education',
      'Entertainment', 'Health', 'Rent', 'Salary', 'Freelance', 'Business', 'Other'
    )
  ),
  frequency text not null check (frequency in ('weekly', 'monthly', 'quarterly', 'yearly')),
  next_due_date date not null,
  notes text,
  active boolean not null default true,
  last_run_date date
);

create index if not exists idx_recurring_user
  on public.recurring_transactions (user_id, next_due_date asc);

-- 5. Savings Goals
create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  target_amount numeric(14, 2) not null check (target_amount > 0),
  current_amount numeric(14, 2) not null default 0 check (current_amount >= 0),
  target_date date not null,
  color text not null default '#10B981',
  notes text
);

create index if not exists idx_goals_user on public.savings_goals (user_id);

-- 6. Auto-create clean zero-state profile when a user registers via Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name, currency, theme, overall_budget, onboarding_completed, is_demo_data)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), split_part(coalesce(new.email, 'User'), '@', 1)),
    'INR',
    'light',
    0,
    false,
    false
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 7. STRICT ROW LEVEL SECURITY (RLS) POLICIES & DATA API GRANTS
-- Restricts all access to authenticated users and enforces ownership via (select auth.uid()).

grant usage on schema public to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.transactions, public.category_budgets, public.recurring_transactions, public.savings_goals to authenticated;

alter table public.profiles enable row level security;
alter table public.transactions enable row level security;
alter table public.category_budgets enable row level security;
alter table public.recurring_transactions enable row level security;
alter table public.savings_goals enable row level security;

-- Profiles RLS
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using ( (select auth.uid()) = id );

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check ( (select auth.uid()) = id );

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using ( (select auth.uid()) = id )
  with check ( (select auth.uid()) = id );

-- Transactions RLS
drop policy if exists "Users can view own transactions" on public.transactions;
create policy "Users can view own transactions"
  on public.transactions for select
  to authenticated
  using ( (select auth.uid()) = user_id );

drop policy if exists "Users can insert own transactions" on public.transactions;
create policy "Users can insert own transactions"
  on public.transactions for insert
  to authenticated
  with check ( (select auth.uid()) = user_id );

drop policy if exists "Users can update own transactions" on public.transactions;
create policy "Users can update own transactions"
  on public.transactions for update
  to authenticated
  using ( (select auth.uid()) = user_id )
  with check ( (select auth.uid()) = user_id );

drop policy if exists "Users can delete own transactions" on public.transactions;
create policy "Users can delete own transactions"
  on public.transactions for delete
  to authenticated
  using ( (select auth.uid()) = user_id );

-- Category Budgets RLS
drop policy if exists "Users can view own category budgets" on public.category_budgets;
create policy "Users can view own category budgets"
  on public.category_budgets for select
  to authenticated
  using ( (select auth.uid()) = user_id );

drop policy if exists "Users can insert own category budgets" on public.category_budgets;
create policy "Users can insert own category budgets"
  on public.category_budgets for insert
  to authenticated
  with check ( (select auth.uid()) = user_id );

drop policy if exists "Users can update own category budgets" on public.category_budgets;
create policy "Users can update own category budgets"
  on public.category_budgets for update
  to authenticated
  using ( (select auth.uid()) = user_id )
  with check ( (select auth.uid()) = user_id );

drop policy if exists "Users can delete own category budgets" on public.category_budgets;
create policy "Users can delete own category budgets"
  on public.category_budgets for delete
  to authenticated
  using ( (select auth.uid()) = user_id );

-- Recurring Transactions RLS
drop policy if exists "Users can view own recurring transactions" on public.recurring_transactions;
create policy "Users can view own recurring transactions"
  on public.recurring_transactions for select
  to authenticated
  using ( (select auth.uid()) = user_id );

drop policy if exists "Users can insert own recurring transactions" on public.recurring_transactions;
create policy "Users can insert own recurring transactions"
  on public.recurring_transactions for insert
  to authenticated
  with check ( (select auth.uid()) = user_id );

drop policy if exists "Users can update own recurring transactions" on public.recurring_transactions;
create policy "Users can update own recurring transactions"
  on public.recurring_transactions for update
  to authenticated
  using ( (select auth.uid()) = user_id )
  with check ( (select auth.uid()) = user_id );

drop policy if exists "Users can delete own recurring transactions" on public.recurring_transactions;
create policy "Users can delete own recurring transactions"
  on public.recurring_transactions for delete
  to authenticated
  using ( (select auth.uid()) = user_id );

-- Savings Goals RLS
drop policy if exists "Users can view own savings goals" on public.savings_goals;
create policy "Users can view own savings goals"
  on public.savings_goals for select
  to authenticated
  using ( (select auth.uid()) = user_id );

drop policy if exists "Users can insert own savings goals" on public.savings_goals;
create policy "Users can insert own savings goals"
  on public.savings_goals for insert
  to authenticated
  with check ( (select auth.uid()) = user_id );

drop policy if exists "Users can update own savings goals" on public.savings_goals;
create policy "Users can update own savings goals"
  on public.savings_goals for update
  to authenticated
  using ( (select auth.uid()) = user_id )
  with check ( (select auth.uid()) = user_id );

drop policy if exists "Users can delete own savings goals" on public.savings_goals;
create policy "Users can delete own savings goals"
  on public.savings_goals for delete
  to authenticated
  using ( (select auth.uid()) = user_id );
