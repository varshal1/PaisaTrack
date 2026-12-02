import { FinanceStore, Transaction } from '../types/finance';
import { toISODate } from '../utils/format';

function dateInMonthOffset(monthsAgo: number, day: number): string {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1);
  const maxDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  const safeDay = Math.min(day, Math.max(1, maxDay));
  // For current month, clamp to today so demo transactions aren't in the future
  if (monthsAgo === 0 && safeDay > now.getDate()) {
    return toISODate(now);
  }
  return toISODate(new Date(target.getFullYear(), target.getMonth(), safeDay));
}

function futureDateInMonths(monthsAhead: number, day: number): string {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth() + monthsAhead, 1);
  const maxDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  return toISODate(new Date(target.getFullYear(), target.getMonth(), Math.min(day, maxDay)));
}

export function createDemoStore(): FinanceStore {
  const nowIso = new Date().toISOString();

  const transactions: Transaction[] = [
    // Current Month (0 months ago)
    {
      id: 'tx-demo-1',
      title: 'Monthly Tech Salary',
      amount: 125000,
      type: 'income',
      category: 'Salary',
      date: dateInMonthOffset(0, 1),
      notes: 'Primary salary credit via NEFT',
      createdAt: nowIso,
    },
    {
      id: 'tx-demo-2',
      title: 'Apartment Rent — Indiranagar',
      amount: 24500,
      type: 'expense',
      category: 'Rent',
      date: dateInMonthOffset(0, 3),
      notes: 'Monthly rent + society maintenance',
      createdAt: nowIso,
    },
    {
      id: 'tx-demo-3',
      title: 'UI Design Freelance Sprint',
      amount: 28000,
      type: 'income',
      category: 'Freelance',
      date: dateInMonthOffset(0, 6),
      notes: 'FinTech landing page milestone 2',
      createdAt: nowIso,
    },
    {
      id: 'tx-demo-4',
      title: 'BigBasket & Zepto Groceries',
      amount: 6450,
      type: 'expense',
      category: 'Food',
      date: dateInMonthOffset(0, 8),
      notes: 'Weekly essentials, fruits & coffee',
      createdAt: nowIso,
    },
    {
      id: 'tx-demo-5',
      title: 'BESCOM Electricity & ACT Fibernet',
      amount: 3420,
      type: 'expense',
      category: 'Bills',
      date: dateInMonthOffset(0, 10),
      notes: 'Power bill ₹2,220 + Fiber ₹1,200',
      createdAt: nowIso,
    },
    {
      id: 'tx-demo-6',
      title: 'Metro Card & Uber Commute',
      amount: 2850,
      type: 'expense',
      category: 'Travel',
      date: dateInMonthOffset(0, 12),
      notes: 'Office commute & airport cab',
      createdAt: nowIso,
    },
    {
      id: 'tx-demo-7',
      title: 'Swiggy Dinner & Specialty Coffee',
      amount: 4180,
      type: 'expense',
      category: 'Food',
      date: dateInMonthOffset(0, 15),
      notes: 'Team dinner + Third Wave Coffee',
      createdAt: nowIso,
    },
    {
      id: 'tx-demo-8',
      title: 'Myntra Winter Essentials',
      amount: 7600,
      type: 'expense',
      category: 'Shopping',
      date: dateInMonthOffset(0, 17),
      notes: 'Running shoes & jacket',
      createdAt: nowIso,
    },
    {
      id: 'tx-demo-9',
      title: 'Cult.fit Membership & Health Check',
      amount: 4200,
      type: 'expense',
      category: 'Health',
      date: dateInMonthOffset(0, 19),
      notes: 'Annual blood test + gym renewal',
      createdAt: nowIso,
    },
    {
      id: 'tx-demo-10',
      title: 'System Design Course Bundle',
      amount: 3999,
      type: 'expense',
      category: 'Education',
      date: dateInMonthOffset(0, 21),
      notes: 'Upskilling certification',
      createdAt: nowIso,
    },
    {
      id: 'tx-demo-11',
      title: 'IMAX Movie & Weekend Concert',
      amount: 2950,
      type: 'expense',
      category: 'Entertainment',
      date: dateInMonthOffset(0, 24),
      notes: 'Weekend outing with friends',
      createdAt: nowIso,
    },

    // Previous Month (1 month ago)
    {
      id: 'tx-demo-12',
      title: 'Monthly Tech Salary',
      amount: 125000,
      type: 'income',
      category: 'Salary',
      date: dateInMonthOffset(1, 1),
      notes: 'Primary salary credit',
      createdAt: nowIso,
    },
    {
      id: 'tx-demo-13',
      title: 'Apartment Rent — Indiranagar',
      amount: 24500,
      type: 'expense',
      category: 'Rent',
      date: dateInMonthOffset(1, 3),
      createdAt: nowIso,
    },
    {
      id: 'tx-demo-14',
      title: 'SaaS Consulting Retainer',
      amount: 18500,
      type: 'income',
      category: 'Business',
      date: dateInMonthOffset(1, 9),
      notes: 'Monthly advisory invoice',
      createdAt: nowIso,
    },
    {
      id: 'tx-demo-15',
      title: 'Groceries & Dining Out',
      amount: 9200,
      type: 'expense',
      category: 'Food',
      date: dateInMonthOffset(1, 11),
      createdAt: nowIso,
    },
    {
      id: 'tx-demo-16',
      title: 'Weekend Coorg Road Trip',
      amount: 11400,
      type: 'expense',
      category: 'Travel',
      date: dateInMonthOffset(1, 15),
      notes: 'Fuel, homestay & tolls',
      createdAt: nowIso,
    },
    {
      id: 'tx-demo-17',
      title: 'Festive Gifts & Electronics',
      amount: 14800,
      type: 'expense',
      category: 'Shopping',
      date: dateInMonthOffset(1, 20),
      createdAt: nowIso,
    },
    {
      id: 'tx-demo-18',
      title: 'Utilities & Mobile Postpaid',
      amount: 3650,
      type: 'expense',
      category: 'Bills',
      date: dateInMonthOffset(1, 22),
      createdAt: nowIso,
    },

    // 2 Months Ago
    {
      id: 'tx-demo-19',
      title: 'Monthly Tech Salary',
      amount: 120000,
      type: 'income',
      category: 'Salary',
      date: dateInMonthOffset(2, 1),
      createdAt: nowIso,
    },
    {
      id: 'tx-demo-20',
      title: 'Apartment Rent',
      amount: 24500,
      type: 'expense',
      category: 'Rent',
      date: dateInMonthOffset(2, 3),
      createdAt: nowIso,
    },
    {
      id: 'tx-demo-21',
      title: 'Groceries & Cafes',
      amount: 8400,
      type: 'expense',
      category: 'Food',
      date: dateInMonthOffset(2, 12),
      createdAt: nowIso,
    },
    {
      id: 'tx-demo-22',
      title: 'Utilities & Internet',
      amount: 3200,
      type: 'expense',
      category: 'Bills',
      date: dateInMonthOffset(2, 15),
      createdAt: nowIso,
    },
    {
      id: 'tx-demo-23',
      title: 'Flight Booking — Goa',
      amount: 9600,
      type: 'expense',
      category: 'Travel',
      date: dateInMonthOffset(2, 22),
      createdAt: nowIso,
    },

    // 3 Months Ago
    {
      id: 'tx-demo-24',
      title: 'Monthly Tech Salary',
      amount: 120000,
      type: 'income',
      category: 'Salary',
      date: dateInMonthOffset(3, 1),
      createdAt: nowIso,
    },
    {
      id: 'tx-demo-25',
      title: 'Freelance Web Audit',
      amount: 22000,
      type: 'income',
      category: 'Freelance',
      date: dateInMonthOffset(3, 14),
      createdAt: nowIso,
    },
    {
      id: 'tx-demo-26',
      title: 'Rent & Housing',
      amount: 24500,
      type: 'expense',
      category: 'Rent',
      date: dateInMonthOffset(3, 3),
      createdAt: nowIso,
    },
    {
      id: 'tx-demo-27',
      title: 'Food & Entertainment',
      amount: 11200,
      type: 'expense',
      category: 'Food',
      date: dateInMonthOffset(3, 18),
      createdAt: nowIso,
    },
    {
      id: 'tx-demo-28',
      title: 'Books & Online Courses',
      amount: 4500,
      type: 'expense',
      category: 'Education',
      date: dateInMonthOffset(3, 25),
      createdAt: nowIso,
    },
  ];

  return {
    transactions,
    budgets: {
      overallMonthly: 65000,
      categories: {
        Food: 10000,
        Rent: 25000,
        Shopping: 7000, // Deliberately exceeded in current month (7,600) to demonstrate warning alert!
        Bills: 4500,
        Travel: 6000,
        Entertainment: 4000,
        Health: 5000,
        Education: 5000,
      },
    },
    recurring: [
      {
        id: 'rec-demo-1',
        title: 'Monthly Tech Salary',
        amount: 125000,
        type: 'income',
        category: 'Salary',
        frequency: 'monthly',
        nextDueDate: futureDateInMonths(1, 1),
        notes: 'Auto-credited on 1st of every month',
        active: true,
      },
      {
        id: 'rec-demo-2',
        title: 'Apartment Rent — Indiranagar',
        amount: 24500,
        type: 'expense',
        category: 'Rent',
        frequency: 'monthly',
        nextDueDate: futureDateInMonths(1, 3),
        notes: 'Monthly rent transfer',
        active: true,
      },
      {
        id: 'rec-demo-3',
        title: 'ACT Fibernet Broadband',
        amount: 1200,
        type: 'expense',
        category: 'Bills',
        frequency: 'monthly',
        nextDueDate: futureDateInMonths(1, 10),
        notes: '300 Mbps plan',
        active: true,
      },
      {
        id: 'rec-demo-4',
        title: 'Spotify & YouTube Premium',
        amount: 349,
        type: 'expense',
        category: 'Entertainment',
        frequency: 'monthly',
        nextDueDate: futureDateInMonths(1, 18),
        notes: 'Subscriptions',
        active: true,
      },
    ],
    goals: [
      {
        id: 'goal-demo-1',
        name: 'Emergency Fund (6 Months)',
        targetAmount: 350000,
        currentAmount: 245000,
        targetDate: futureDateInMonths(6, 15),
        color: '#10B981',
        notes: 'High-yield liquid fund reserve',
      },
      {
        id: 'goal-demo-2',
        name: 'Japan Autumn Trip',
        targetAmount: 180000,
        currentAmount: 82000,
        targetDate: futureDateInMonths(10, 1),
        color: '#0EA5E9',
        notes: 'Flights, JR Pass & Tokyo/Kyoto stays',
      },
      {
        id: 'goal-demo-3',
        name: 'MacBook Pro Upgrade',
        targetAmount: 210000,
        currentAmount: 145000,
        targetDate: futureDateInMonths(4, 20),
        color: '#8B5CF6',
        notes: 'Workstation fund',
      },
    ],
    settings: {
      displayName: 'Aarav Sharma',
      currency: 'INR',
      theme: 'light',
    },
    onboardingCompleted: true,
    isDemoData: true,
  };
}

export function createEmptyStore(existingSettings?: FinanceStore['settings']): FinanceStore {
  return {
    transactions: [],
    budgets: {
      overallMonthly: 0,
      categories: {},
    },
    recurring: [],
    goals: [],
    settings: existingSettings ?? {
      displayName: 'User',
      currency: 'INR',
      theme: 'light',
    },
    onboardingCompleted: false,
    isDemoData: false,
  };
}
