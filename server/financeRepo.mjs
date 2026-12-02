import { db } from './db.mjs';
import { generateId } from './security.mjs';

function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function advanceRecurringDate(dateStr, frequency) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  switch (frequency) {
    case 'weekly':
      date.setDate(date.getDate() + 7);
      break;
    case 'monthly':
      date.setMonth(date.getMonth() + 1);
      break;
    case 'quarterly':
      date.setMonth(date.getMonth() + 3);
      break;
    case 'yearly':
      date.setFullYear(date.getFullYear() + 1);
      break;
  }
  return toISODate(date);
}

export function processDueRecurringForUser(userId) {
  const today = toISODate(new Date());
  const dueRows = db
    .prepare(
      `SELECT * FROM recurring_transactions
       WHERE user_id = ? AND active = 1 AND next_due_date <= ?`
    )
    .all(userId, today);

  if (dueRows.length === 0) return;

  db.exec('BEGIN');
  try {
    const insertTx = db.prepare(
      `INSERT INTO transactions (id, user_id, title, amount, type, category, date, notes, recurring_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const updateRec = db.prepare(
      `UPDATE recurring_transactions SET next_due_date = ?, last_run_date = ? WHERE id = ? AND user_id = ?`
    );

    for (const rec of dueRows) {
      let nextDate = rec.next_due_date;
      let lastRunDate = rec.last_run_date;
      let guard = 0;

      while (nextDate <= today && guard < 12) {
        guard += 1;
        insertTx.run(
          generateId('tx'),
          userId,
          rec.title,
          rec.amount,
          rec.type,
          rec.category,
          nextDate,
          rec.notes ? `${rec.notes} (Recurring)` : 'Auto-logged recurring transaction',
          rec.id,
          new Date().toISOString()
        );
        lastRunDate = nextDate;
        nextDate = advanceRecurringDate(nextDate, rec.frequency);
      }

      if (guard > 0) {
        updateRec.run(nextDate, lastRunDate, rec.id, userId);
      }
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function getUserFinanceStore(userId) {
  processDueRecurringForUser(userId);

  const user = db
    .prepare(
      `SELECT id, email, display_name, currency, theme, overall_budget, onboarding_completed, is_demo_data
       FROM users WHERE id = ?`
    )
    .get(userId);

  if (!user) return null;

  const txRows = db
    .prepare(
      `SELECT id, title, amount, type, category, date, notes, recurring_id, created_at
       FROM transactions WHERE user_id = ? ORDER BY date DESC, created_at DESC`
    )
    .all(userId);

  const budgetRows = db
    .prepare(`SELECT category, amount FROM category_budgets WHERE user_id = ?`)
    .all(userId);

  const recRows = db
    .prepare(`SELECT * FROM recurring_transactions WHERE user_id = ? ORDER BY next_due_date ASC`)
    .all(userId);

  const goalRows = db
    .prepare(`SELECT * FROM savings_goals WHERE user_id = ?`)
    .all(userId);

  const categories = {};
  for (const row of budgetRows) {
    categories[row.category] = row.amount;
  }

  return {
    user: {
      id: user.id,
      email: user.email,
      displayName: user.display_name,
    },
    store: {
      transactions: txRows.map((r) => ({
        id: r.id,
        title: r.title,
        amount: r.amount,
        type: r.type,
        category: r.category,
        date: r.date,
        notes: r.notes ?? undefined,
        recurringId: r.recurring_id ?? undefined,
        createdAt: r.created_at,
      })),
      budgets: {
        overallMonthly: user.overall_budget,
        categories,
      },
      recurring: recRows.map((r) => ({
        id: r.id,
        title: r.title,
        amount: r.amount,
        type: r.type,
        category: r.category,
        frequency: r.frequency,
        nextDueDate: r.next_due_date,
        notes: r.notes ?? undefined,
        active: Boolean(r.active),
        lastRunDate: r.last_run_date ?? undefined,
      })),
      goals: goalRows.map((g) => ({
        id: g.id,
        name: g.name,
        targetAmount: g.target_amount,
        currentAmount: g.current_amount,
        targetDate: g.target_date,
        color: g.color,
        notes: g.notes ?? undefined,
      })),
      settings: {
        displayName: user.display_name,
        currency: user.currency,
        theme: user.theme,
      },
      onboardingCompleted: Boolean(user.onboarding_completed),
      isDemoData: Boolean(user.is_demo_data),
    },
  };
}

export function createTransaction(userId, tx) {
  const id = generateId('tx');
  const createdAt = new Date().toISOString();

  db.exec('BEGIN');
  try {
    db.prepare(
      `INSERT INTO transactions (id, user_id, title, amount, type, category, date, notes, recurring_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      userId,
      tx.title,
      tx.amount,
      tx.type,
      tx.category,
      tx.date,
      tx.notes ?? null,
      tx.recurringId ?? null,
      createdAt
    );
    db.prepare('UPDATE users SET is_demo_data = 0 WHERE id = ?').run(userId);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return {
    id,
    title: tx.title,
    amount: tx.amount,
    type: tx.type,
    category: tx.category,
    date: tx.date,
    notes: tx.notes ?? undefined,
    recurringId: tx.recurringId ?? undefined,
    createdAt,
  };
}

export function updateTransaction(userId, id, updates) {
  const existing = db
    .prepare('SELECT * FROM transactions WHERE id = ? AND user_id = ?')
    .get(id, userId);
  if (!existing) return null;

  const next = {
    title: updates.title ?? existing.title,
    amount: updates.amount ?? existing.amount,
    type: updates.type ?? existing.type,
    category: updates.category ?? existing.category,
    date: updates.date ?? existing.date,
    notes: updates.notes !== undefined ? updates.notes || null : existing.notes,
  };

  db.prepare(
    `UPDATE transactions
     SET title = ?, amount = ?, type = ?, category = ?, date = ?, notes = ?
     WHERE id = ? AND user_id = ?`
  ).run(next.title, next.amount, next.type, next.category, next.date, next.notes, id, userId);

  return {
    id: existing.id,
    ...next,
    notes: next.notes ?? undefined,
    recurringId: existing.recurring_id ?? undefined,
    createdAt: existing.created_at,
  };
}

export function deleteTransaction(userId, id) {
  const result = db
    .prepare('DELETE FROM transactions WHERE id = ? AND user_id = ?')
    .run(id, userId);
  return result.changes > 0;
}

export function setOverallBudget(userId, amount) {
  db.prepare('UPDATE users SET overall_budget = ? WHERE id = ?').run(
    Math.max(0, amount),
    userId
  );
}

export function setCategoryBudget(userId, category, amount) {
  if (amount <= 0) {
    db.prepare('DELETE FROM category_budgets WHERE user_id = ? AND category = ?').run(
      userId,
      category
    );
  } else {
    db.prepare(
      `INSERT INTO category_budgets (user_id, category, amount)
       VALUES (?, ?, ?)
       ON CONFLICT(user_id, category) DO UPDATE SET amount = excluded.amount`
    ).run(userId, category, amount);
  }
}

export function createRecurring(userId, rec) {
  const id = generateId('rec');
  db.exec('BEGIN');
  try {
    db.prepare(
      `INSERT INTO recurring_transactions (id, user_id, title, amount, type, category, frequency, next_due_date, notes, active, last_run_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`
    ).run(
      id,
      userId,
      rec.title,
      rec.amount,
      rec.type,
      rec.category,
      rec.frequency,
      rec.nextDueDate,
      rec.notes ?? null,
      rec.active ? 1 : 0
    );
    db.prepare('UPDATE users SET is_demo_data = 0 WHERE id = ?').run(userId);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  processDueRecurringForUser(userId);
  return id;
}

export function updateRecurring(userId, id, updates) {
  const existing = db
    .prepare('SELECT * FROM recurring_transactions WHERE id = ? AND user_id = ?')
    .get(id, userId);
  if (!existing) return false;

  db.prepare(
    `UPDATE recurring_transactions
     SET title = ?, amount = ?, type = ?, category = ?, frequency = ?, next_due_date = ?, notes = ?, active = ?
     WHERE id = ? AND user_id = ?`
  ).run(
    updates.title ?? existing.title,
    updates.amount ?? existing.amount,
    updates.type ?? existing.type,
    updates.category ?? existing.category,
    updates.frequency ?? existing.frequency,
    updates.nextDueDate ?? existing.next_due_date,
    updates.notes !== undefined ? updates.notes || null : existing.notes,
    updates.active !== undefined ? (updates.active ? 1 : 0) : existing.active,
    id,
    userId
  );
  return true;
}

export function deleteRecurring(userId, id) {
  const result = db
    .prepare('DELETE FROM recurring_transactions WHERE id = ? AND user_id = ?')
    .run(id, userId);
  return result.changes > 0;
}

export function runRecurringNow(userId, id) {
  const rec = db
    .prepare('SELECT * FROM recurring_transactions WHERE id = ? AND user_id = ?')
    .get(id, userId);
  if (!rec) return false;

  const today = toISODate(new Date());
  const nextDue = advanceRecurringDate(rec.next_due_date, rec.frequency);

  db.exec('BEGIN');
  try {
    db.prepare(
      `INSERT INTO transactions (id, user_id, title, amount, type, category, date, notes, recurring_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      generateId('tx'),
      userId,
      rec.title,
      rec.amount,
      rec.type,
      rec.category,
      today,
      rec.notes ? `${rec.notes} (Recurring)` : 'Logged from recurring rule',
      rec.id,
      new Date().toISOString()
    );
    db.prepare(
      `UPDATE recurring_transactions SET last_run_date = ?, next_due_date = ? WHERE id = ? AND user_id = ?`
    ).run(today, nextDue, id, userId);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  return true;
}

export function createGoal(userId, goal) {
  const id = generateId('goal');
  db.exec('BEGIN');
  try {
    db.prepare(
      `INSERT INTO savings_goals (id, user_id, name, target_amount, current_amount, target_date, color, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      userId,
      goal.name,
      goal.targetAmount,
      goal.currentAmount ?? 0,
      goal.targetDate,
      goal.color,
      goal.notes ?? null
    );
    db.prepare('UPDATE users SET is_demo_data = 0 WHERE id = ?').run(userId);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  return id;
}

export function updateGoal(userId, id, updates) {
  const existing = db
    .prepare('SELECT * FROM savings_goals WHERE id = ? AND user_id = ?')
    .get(id, userId);
  if (!existing) return false;

  db.prepare(
    `UPDATE savings_goals
     SET name = ?, target_amount = ?, current_amount = ?, target_date = ?, color = ?, notes = ?
     WHERE id = ? AND user_id = ?`
  ).run(
    updates.name ?? existing.name,
    updates.targetAmount ?? existing.target_amount,
    updates.currentAmount ?? existing.current_amount,
    updates.targetDate ?? existing.target_date,
    updates.color ?? existing.color,
    updates.notes !== undefined ? updates.notes || null : existing.notes,
    id,
    userId
  );
  return true;
}

export function adjustGoalFunds(userId, id, delta) {
  const existing = db
    .prepare('SELECT current_amount FROM savings_goals WHERE id = ? AND user_id = ?')
    .get(id, userId);
  if (!existing) return false;

  const nextAmount = Math.max(0, Number(existing.current_amount) + delta);
  db.prepare('UPDATE savings_goals SET current_amount = ? WHERE id = ? AND user_id = ?').run(
    nextAmount,
    id,
    userId
  );
  return true;
}

export function deleteGoal(userId, id) {
  const result = db
    .prepare('DELETE FROM savings_goals WHERE id = ? AND user_id = ?')
    .run(id, userId);
  return result.changes > 0;
}

export function updateUserSettings(userId, updates) {
  const existing = db
    .prepare('SELECT display_name, currency, theme, onboarding_completed FROM users WHERE id = ?')
    .get(userId);
  if (!existing) return false;

  db.prepare(
    `UPDATE users SET display_name = ?, currency = ?, theme = ?, onboarding_completed = ? WHERE id = ?`
  ).run(
    updates.displayName ?? existing.display_name,
    updates.currency ?? existing.currency,
    updates.theme ?? existing.theme,
    updates.onboardingCompleted !== undefined
      ? updates.onboardingCompleted
        ? 1
        : 0
      : existing.onboarding_completed,
    userId
  );
  return true;
}
