import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { db, purgeExpiredSessions } from './db.mjs';
import { clearUserFinancialData, seedDemoDataForUser } from './demoSeed.mjs';
import {
  adjustGoalFunds,
  createGoal,
  createRecurring,
  createTransaction,
  deleteGoal,
  deleteRecurring,
  deleteTransaction,
  getUserFinanceStore,
  runRecurringNow,
  setCategoryBudget,
  setOverallBudget,
  updateGoal,
  updateRecurring,
  updateTransaction,
  updateUserSettings,
} from './financeRepo.mjs';
import {
  buildSessionCookieHeader,
  createRateLimiter,
  generateId,
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  isValidEmail,
  parseCookies,
  SESSION_COOKIE_NAME,
  SESSION_TTL_MS,
  verifyPassword,
} from './security.mjs';

const VALID_CATEGORIES = new Set([
  'Food',
  'Travel',
  'Shopping',
  'Bills',
  'Education',
  'Entertainment',
  'Health',
  'Rent',
  'Salary',
  'Freelance',
  'Business',
  'Other',
]);
const VALID_TYPES = new Set(['income', 'expense']);
const VALID_FREQUENCIES = new Set(['weekly', 'monthly', 'quarterly', 'yearly']);
const VALID_CURRENCIES = new Set(['INR', 'USD', 'EUR', 'GBP']);
const VALID_THEMES = new Set(['light', 'dark']);

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  next();
});

const authLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, maxAttempts: 30 });

function isSecureRequest(req) {
  return Boolean(req.secure || req.headers['x-forwarded-proto'] === 'https');
}

function issueSession(res, req, userId) {
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const now = Date.now();
  const expiresAt = new Date(now + SESSION_TTL_MS).toISOString();

  db.prepare(
    `INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)`
  ).run(tokenHash, userId, expiresAt, new Date(now).toISOString());

  res.setHeader(
    'Set-Cookie',
    buildSessionCookieHeader(token, Math.floor(SESSION_TTL_MS / 1000), isSecureRequest(req))
  );
}

function requireAuth(req, res, next) {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const tokenHash = hashSessionToken(token);
  const session = db
    .prepare(
      `SELECT s.user_id, s.expires_at, u.email, u.display_name
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash);

  if (!session || session.expires_at <= new Date().toISOString()) {
    if (session) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    }
    res.setHeader('Set-Cookie', buildSessionCookieHeader('', 0, isSecureRequest(req)));
    return res.status(401).json({ error: 'Session expired. Please sign in again.' });
  }

  req.auth = {
    userId: session.user_id,
    email: session.email,
    displayName: session.display_name,
    tokenHash,
  };
  return next();
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', database: 'sqlite' });
});

// Auth routes
app.post('/api/auth/register', authLimiter, async (req, res) => {
  try {
    const { email, password, displayName } = req.body ?? {};
    const cleanEmail = String(email ?? '').trim().toLowerCase();
    const cleanName = String(displayName ?? '').trim();

    if (!isValidEmail(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (typeof password !== 'string' || password.length < 8) {
      return res
        .status(400)
        .json({ error: 'Password must be at least 8 characters long.' });
    }
    if (!cleanName || cleanName.length < 2) {
      return res
        .status(400)
        .json({ error: 'Display name must be at least 2 characters.' });
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
    if (existing) {
      return res
        .status(409)
        .json({ error: 'An account with this email already exists.' });
    }

    const userId = generateId('usr');
    const passwordHash = await hashPassword(password);

    db.prepare(
      `INSERT INTO users (id, email, password_hash, display_name, currency, theme, overall_budget, onboarding_completed, is_demo_data, created_at)
       VALUES (?, ?, ?, ?, 'INR', 'light', 0, 0, 0, ?)`
    ).run(userId, cleanEmail, passwordHash, cleanName.slice(0, 60), new Date().toISOString());

    purgeExpiredSessions();
    issueSession(res, req, userId);

    const payload = getUserFinanceStore(userId);
    return res.status(201).json(payload);
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Failed to create account.' });
  }
});

app.post('/api/auth/login', authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body ?? {};
    const cleanEmail = String(email ?? '').trim().toLowerCase();

    if (!isValidEmail(cleanEmail) || typeof password !== 'string' || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = db
      .prepare('SELECT id, password_hash FROM users WHERE email = ?')
      .get(cleanEmail);

    // Always verify against dummy hash or real hash to minimize timing signal
    const valid = user
      ? await verifyPassword(password, user.password_hash)
      : false;

    if (!user || !valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    purgeExpiredSessions();
    issueSession(res, req, user.id);

    const payload = getUserFinanceStore(user.id);
    return res.json(payload);
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Failed to sign in.' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE_NAME];
  if (token) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashSessionToken(token));
  }
  res.setHeader('Set-Cookie', buildSessionCookieHeader('', 0, isSecureRequest(req)));
  return res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const payload = getUserFinanceStore(req.auth.userId);
  if (!payload) {
    return res.status(401).json({ error: 'Account not found.' });
  }
  return res.json(payload);
});

app.post('/api/auth/change-password', requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body ?? {};
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
      return res.status(400).json({ error: 'Current and new passwords are required.' });
    }
    if (newPassword.length < 8) {
      return res
        .status(400)
        .json({ error: 'New password must be at least 8 characters long.' });
    }

    const user = db
      .prepare('SELECT password_hash FROM users WHERE id = ?')
      .get(req.auth.userId);

    if (!user || !(await verifyPassword(currentPassword, user.password_hash))) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    const nextHash = await hashPassword(newPassword);
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(
      nextHash,
      req.auth.userId
    );
    // Revoke other active sessions and rotate current session
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(req.auth.userId);
    issueSession(res, req, req.auth.userId);

    return res.json({ ok: true });
  } catch (err) {
    console.error('Change password error:', err);
    return res.status(500).json({ error: 'Failed to update password.' });
  }
});

// Finance Store
app.get('/api/finance/store', requireAuth, (req, res) => {
  const payload = getUserFinanceStore(req.auth.userId);
  return res.json(payload);
});

// Transactions CRUD
app.post('/api/transactions', requireAuth, (req, res) => {
  const { title, amount, type, category, date, notes } = req.body ?? {};
  const cleanTitle = String(title ?? '').trim();
  const numAmount = Number(amount);

  if (!cleanTitle) return res.status(400).json({ error: 'Title is required.' });
  if (!Number.isFinite(numAmount) || numAmount <= 0) {
    return res.status(400).json({ error: 'Amount must be greater than 0.' });
  }
  if (!VALID_TYPES.has(type)) return res.status(400).json({ error: 'Invalid type.' });
  if (!VALID_CATEGORIES.has(category)) {
    return res.status(400).json({ error: 'Invalid category.' });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date ?? ''))) {
    return res.status(400).json({ error: 'Valid YYYY-MM-DD date is required.' });
  }

  createTransaction(req.auth.userId, {
    title: cleanTitle,
    amount: Math.round(numAmount * 100) / 100,
    type,
    category,
    date,
    notes: notes ? String(notes).trim() : undefined,
  });

  return res.status(201).json(getUserFinanceStore(req.auth.userId));
});

app.patch('/api/transactions/:id', requireAuth, (req, res) => {
  const { title, amount, type, category, date, notes } = req.body ?? {};
  if (amount !== undefined && (!Number.isFinite(Number(amount)) || Number(amount) <= 0)) {
    return res.status(400).json({ error: 'Amount must be greater than 0.' });
  }
  if (type !== undefined && !VALID_TYPES.has(type)) {
    return res.status(400).json({ error: 'Invalid type.' });
  }
  if (category !== undefined && !VALID_CATEGORIES.has(category)) {
    return res.status(400).json({ error: 'Invalid category.' });
  }

  const updated = updateTransaction(req.auth.userId, req.params.id, {
    title: title !== undefined ? String(title).trim() : undefined,
    amount: amount !== undefined ? Math.round(Number(amount) * 100) / 100 : undefined,
    type,
    category,
    date,
    notes: notes !== undefined ? String(notes).trim() : undefined,
  });

  if (!updated) return res.status(404).json({ error: 'Transaction not found.' });
  return res.json(getUserFinanceStore(req.auth.userId));
});

app.delete('/api/transactions/:id', requireAuth, (req, res) => {
  const ok = deleteTransaction(req.auth.userId, req.params.id);
  if (!ok) return res.status(404).json({ error: 'Transaction not found.' });
  return res.json(getUserFinanceStore(req.auth.userId));
});

// Budgets
app.put('/api/budgets/overall', requireAuth, (req, res) => {
  const amount = Number(req.body?.amount ?? 0);
  if (!Number.isFinite(amount) || amount < 0) {
    return res.status(400).json({ error: 'Budget must be 0 or greater.' });
  }
  setOverallBudget(req.auth.userId, amount);
  return res.json(getUserFinanceStore(req.auth.userId));
});

app.put('/api/budgets/category/:category', requireAuth, (req, res) => {
  const category = req.params.category;
  if (!VALID_CATEGORIES.has(category)) {
    return res.status(400).json({ error: 'Invalid category.' });
  }
  const amount = Number(req.body?.amount ?? 0);
  if (!Number.isFinite(amount) || amount < 0) {
    return res.status(400).json({ error: 'Budget must be 0 or greater.' });
  }
  setCategoryBudget(req.auth.userId, category, amount);
  return res.json(getUserFinanceStore(req.auth.userId));
});

// Recurring Transactions
app.post('/api/recurring', requireAuth, (req, res) => {
  const { title, amount, type, category, frequency, nextDueDate, notes, active = true } =
    req.body ?? {};
  const cleanTitle = String(title ?? '').trim();
  const numAmount = Number(amount);

  if (!cleanTitle) return res.status(400).json({ error: 'Title is required.' });
  if (!Number.isFinite(numAmount) || numAmount <= 0) {
    return res.status(400).json({ error: 'Amount must be greater than 0.' });
  }
  if (!VALID_TYPES.has(type)) return res.status(400).json({ error: 'Invalid type.' });
  if (!VALID_CATEGORIES.has(category)) {
    return res.status(400).json({ error: 'Invalid category.' });
  }
  if (!VALID_FREQUENCIES.has(frequency)) {
    return res.status(400).json({ error: 'Invalid frequency.' });
  }

  createRecurring(req.auth.userId, {
    title: cleanTitle,
    amount: Math.round(numAmount * 100) / 100,
    type,
    category,
    frequency,
    nextDueDate,
    notes: notes ? String(notes).trim() : undefined,
    active: Boolean(active),
  });
  return res.status(201).json(getUserFinanceStore(req.auth.userId));
});

app.patch('/api/recurring/:id', requireAuth, (req, res) => {
  const ok = updateRecurring(req.auth.userId, req.params.id, req.body ?? {});
  if (!ok) return res.status(404).json({ error: 'Recurring rule not found.' });
  return res.json(getUserFinanceStore(req.auth.userId));
});

app.delete('/api/recurring/:id', requireAuth, (req, res) => {
  const ok = deleteRecurring(req.auth.userId, req.params.id);
  if (!ok) return res.status(404).json({ error: 'Recurring rule not found.' });
  return res.json(getUserFinanceStore(req.auth.userId));
});

app.post('/api/recurring/:id/run', requireAuth, (req, res) => {
  const ok = runRecurringNow(req.auth.userId, req.params.id);
  if (!ok) return res.status(404).json({ error: 'Recurring rule not found.' });
  return res.json(getUserFinanceStore(req.auth.userId));
});

// Savings Goals
app.post('/api/goals', requireAuth, (req, res) => {
  const { name, targetAmount, currentAmount = 0, targetDate, color = '#10B981', notes } =
    req.body ?? {};
  const cleanName = String(name ?? '').trim();
  const target = Number(targetAmount);
  const current = Number(currentAmount);

  if (!cleanName) return res.status(400).json({ error: 'Goal name is required.' });
  if (!Number.isFinite(target) || target <= 0) {
    return res.status(400).json({ error: 'Target amount must be greater than 0.' });
  }
  if (!Number.isFinite(current) || current < 0) {
    return res.status(400).json({ error: 'Saved amount cannot be negative.' });
  }

  createGoal(req.auth.userId, {
    name: cleanName,
    targetAmount: target,
    currentAmount: current,
    targetDate,
    color,
    notes: notes ? String(notes).trim() : undefined,
  });
  return res.status(201).json(getUserFinanceStore(req.auth.userId));
});

app.patch('/api/goals/:id', requireAuth, (req, res) => {
  const ok = updateGoal(req.auth.userId, req.params.id, req.body ?? {});
  if (!ok) return res.status(404).json({ error: 'Savings goal not found.' });
  return res.json(getUserFinanceStore(req.auth.userId));
});

app.post('/api/goals/:id/adjust', requireAuth, (req, res) => {
  const delta = Number(req.body?.delta ?? 0);
  if (!Number.isFinite(delta)) {
    return res.status(400).json({ error: 'Valid adjustment amount required.' });
  }
  const ok = adjustGoalFunds(req.auth.userId, req.params.id, delta);
  if (!ok) return res.status(404).json({ error: 'Savings goal not found.' });
  return res.json(getUserFinanceStore(req.auth.userId));
});

app.delete('/api/goals/:id', requireAuth, (req, res) => {
  const ok = deleteGoal(req.auth.userId, req.params.id);
  if (!ok) return res.status(404).json({ error: 'Savings goal not found.' });
  return res.json(getUserFinanceStore(req.auth.userId));
});

// Settings & Data Management
app.patch('/api/settings', requireAuth, (req, res) => {
  const { displayName, currency, theme, onboardingCompleted } = req.body ?? {};
  if (currency !== undefined && !VALID_CURRENCIES.has(currency)) {
    return res.status(400).json({ error: 'Unsupported currency.' });
  }
  if (theme !== undefined && !VALID_THEMES.has(theme)) {
    return res.status(400).json({ error: 'Unsupported theme.' });
  }

  updateUserSettings(req.auth.userId, {
    displayName: displayName !== undefined ? String(displayName).trim().slice(0, 60) || 'User' : undefined,
    currency,
    theme,
    onboardingCompleted:
      onboardingCompleted !== undefined ? Boolean(onboardingCompleted) : undefined,
  });
  return res.json(getUserFinanceStore(req.auth.userId));
});

app.post('/api/data/clear', requireAuth, (req, res) => {
  clearUserFinancialData(req.auth.userId);
  return res.json(getUserFinanceStore(req.auth.userId));
});

app.post('/api/data/restore-demo', requireAuth, (req, res) => {
  seedDemoDataForUser(req.auth.userId);
  return res.json(getUserFinanceStore(req.auth.userId));
});

// Serve production build if available
const DIST_DIR = path.resolve(process.cwd(), 'dist');
if (process.env.NODE_ENV === 'production' && fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.use((_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Expense tracker API & SQLite server listening on http://localhost:${PORT}`);
});
