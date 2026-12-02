import { db } from './db.mjs';
import { generateId } from './security.mjs';

function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function dateInMonthOffset(monthsAgo, day) {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1);
  const maxDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  const safeDay = Math.min(day, Math.max(1, maxDay));
  if (monthsAgo === 0 && safeDay > now.getDate()) {
    return toISODate(now);
  }
  return toISODate(new Date(target.getFullYear(), target.getMonth(), safeDay));
}

function futureDateInMonths(monthsAhead, day) {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth() + monthsAhead, 1);
  const maxDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  return toISODate(new Date(target.getFullYear(), target.getMonth(), Math.min(day, maxDay)));
}

export function clearUserFinancialData(userId) {
  db.exec('BEGIN');
  try {
    db.prepare('DELETE FROM transactions WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM category_budgets WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM recurring_transactions WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM savings_goals WHERE user_id = ?').run(userId);
    db.prepare('UPDATE users SET overall_budget = 0, is_demo_data = 0 WHERE id = ?').run(userId);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function seedDemoDataForUser(userId) {
  const nowIso = new Date().toISOString();

  const transactions = [
    { title: 'Monthly Tech Salary', amount: 125000, type: 'income', category: 'Salary', date: dateInMonthOffset(0, 1), notes: 'Primary salary credit via NEFT' },
    { title: 'Apartment Rent — Indiranagar', amount: 24500, type: 'expense', category: 'Rent', date: dateInMonthOffset(0, 3), notes: 'Monthly rent + society maintenance' },
    { title: 'UI Design Freelance Sprint', amount: 28000, type: 'income', category: 'Freelance', date: dateInMonthOffset(0, 6), notes: 'FinTech landing page milestone 2' },
    { title: 'BigBasket & Zepto Groceries', amount: 6450, type: 'expense', category: 'Food', date: dateInMonthOffset(0, 8), notes: 'Weekly essentials, fruits & coffee' },
    { title: 'BESCOM Electricity & ACT Fibernet', amount: 3420, type: 'expense', category: 'Bills', date: dateInMonthOffset(0, 10), notes: 'Power bill ₹2,220 + Fiber ₹1,200' },
    { title: 'Metro Card & Uber Commute', amount: 2850, type: 'expense', category: 'Travel', date: dateInMonthOffset(0, 12), notes: 'Office commute & airport cab' },
    { title: 'Swiggy Dinner & Specialty Coffee', amount: 4180, type: 'expense', category: 'Food', date: dateInMonthOffset(0, 15), notes: 'Team dinner + Third Wave Coffee' },
    { title: 'Myntra Winter Essentials', amount: 7600, type: 'expense', category: 'Shopping', date: dateInMonthOffset(0, 17), notes: 'Running shoes & jacket' },
    { title: 'Cult.fit Membership & Health Check', amount: 4200, type: 'expense', category: 'Health', date: dateInMonthOffset(0, 19), notes: 'Annual blood test + gym renewal' },
    { title: 'System Design Course Bundle', amount: 3999, type: 'expense', category: 'Education', date: dateInMonthOffset(0, 21), notes: 'Upskilling certification' },
    { title: 'IMAX Movie & Weekend Concert', amount: 2950, type: 'expense', category: 'Entertainment', date: dateInMonthOffset(0, 24), notes: 'Weekend outing with friends' },

    { title: 'Monthly Tech Salary', amount: 125000, type: 'income', category: 'Salary', date: dateInMonthOffset(1, 1), notes: 'Primary salary credit' },
    { title: 'Apartment Rent — Indiranagar', amount: 24500, type: 'expense', category: 'Rent', date: dateInMonthOffset(1, 3), notes: null },
    { title: 'SaaS Consulting Retainer', amount: 18500, type: 'income', category: 'Business', date: dateInMonthOffset(1, 9), notes: 'Monthly advisory invoice' },
    { title: 'Groceries & Dining Out', amount: 9200, type: 'expense', category: 'Food', date: dateInMonthOffset(1, 11), notes: null },
    { title: 'Weekend Coorg Road Trip', amount: 11400, type: 'expense', category: 'Travel', date: dateInMonthOffset(1, 15), notes: 'Fuel, homestay & tolls' },
    { title: 'Festive Gifts & Electronics', amount: 14800, type: 'expense', category: 'Shopping', date: dateInMonthOffset(1, 20), notes: null },
    { title: 'Utilities & Mobile Postpaid', amount: 3650, type: 'expense', category: 'Bills', date: dateInMonthOffset(1, 22), notes: null },

    { title: 'Monthly Tech Salary', amount: 120000, type: 'income', category: 'Salary', date: dateInMonthOffset(2, 1), notes: null },
    { title: 'Apartment Rent', amount: 24500, type: 'expense', category: 'Rent', date: dateInMonthOffset(2, 3), notes: null },
    { title: 'Groceries & Cafes', amount: 8400, type: 'expense', category: 'Food', date: dateInMonthOffset(2, 12), notes: null },
    { title: 'Utilities & Internet', amount: 3200, type: 'expense', category: 'Bills', date: dateInMonthOffset(2, 15), notes: null },
    { title: 'Flight Booking — Goa', amount: 9600, type: 'expense', category: 'Travel', date: dateInMonthOffset(2, 22), notes: null },

    { title: 'Monthly Tech Salary', amount: 120000, type: 'income', category: 'Salary', date: dateInMonthOffset(3, 1), notes: null },
    { title: 'Freelance Web Audit', amount: 22000, type: 'income', category: 'Freelance', date: dateInMonthOffset(3, 14), notes: null },
    { title: 'Rent & Housing', amount: 24500, type: 'expense', category: 'Rent', date: dateInMonthOffset(3, 3), notes: null },
    { title: 'Food & Entertainment', amount: 11200, type: 'expense', category: 'Food', date: dateInMonthOffset(3, 18), notes: null },
    { title: 'Books & Online Courses', amount: 4500, type: 'expense', category: 'Education', date: dateInMonthOffset(3, 25), notes: null },
  ];

  const categoryBudgets = {
    Food: 10000,
    Rent: 25000,
    Shopping: 7000,
    Bills: 4500,
    Travel: 6000,
    Entertainment: 4000,
    Health: 5000,
    Education: 5000,
  };

  const recurring = [
    { title: 'Monthly Tech Salary', amount: 125000, type: 'income', category: 'Salary', frequency: 'monthly', nextDueDate: futureDateInMonths(1, 1), notes: 'Auto-credited on 1st of every month' },
    { title: 'Apartment Rent — Indiranagar', amount: 24500, type: 'expense', category: 'Rent', frequency: 'monthly', nextDueDate: futureDateInMonths(1, 3), notes: 'Monthly rent transfer' },
    { title: 'ACT Fibernet Broadband', amount: 1200, type: 'expense', category: 'Bills', frequency: 'monthly', nextDueDate: futureDateInMonths(1, 10), notes: '300 Mbps plan' },
    { title: 'Spotify & YouTube Premium', amount: 349, type: 'expense', category: 'Entertainment', frequency: 'monthly', nextDueDate: futureDateInMonths(1, 18), notes: 'Subscriptions' },
  ];

  const goals = [
    { name: 'Emergency Fund (6 Months)', targetAmount: 350000, currentAmount: 245000, targetDate: futureDateInMonths(6, 15), color: '#10B981', notes: 'High-yield liquid fund reserve' },
    { name: 'Japan Autumn Trip', targetAmount: 180000, currentAmount: 82000, targetDate: futureDateInMonths(10, 1), color: '#0EA5E9', notes: 'Flights, JR Pass & Tokyo/Kyoto stays' },
    { name: 'MacBook Pro Upgrade', targetAmount: 210000, currentAmount: 145000, targetDate: futureDateInMonths(4, 20), color: '#8B5CF6', notes: 'Workstation fund' },
  ];

  db.exec('BEGIN');
  try {
    db.prepare('DELETE FROM transactions WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM category_budgets WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM recurring_transactions WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM savings_goals WHERE user_id = ?').run(userId);

    const insertTx = db.prepare(
      `INSERT INTO transactions (id, user_id, title, amount, type, category, date, notes, recurring_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)`
    );
    for (const tx of transactions) {
      insertTx.run(generateId('tx'), userId, tx.title, tx.amount, tx.type, tx.category, tx.date, tx.notes, nowIso);
    }

    const insertBudget = db.prepare(
      `INSERT INTO category_budgets (user_id, category, amount) VALUES (?, ?, ?)`
    );
    for (const [cat, amt] of Object.entries(categoryBudgets)) {
      insertBudget.run(userId, cat, amt);
    }

    const insertRec = db.prepare(
      `INSERT INTO recurring_transactions (id, user_id, title, amount, type, category, frequency, next_due_date, notes, active, last_run_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NULL)`
    );
    for (const r of recurring) {
      insertRec.run(generateId('rec'), userId, r.title, r.amount, r.type, r.category, r.frequency, r.nextDueDate, r.notes);
    }

    const insertGoal = db.prepare(
      `INSERT INTO savings_goals (id, user_id, name, target_amount, current_amount, target_date, color, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const g of goals) {
      insertGoal.run(generateId('goal'), userId, g.name, g.targetAmount, g.currentAmount, g.targetDate, g.color, g.notes);
    }

    db.prepare('UPDATE users SET overall_budget = 65000, is_demo_data = 1 WHERE id = ?').run(userId);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
