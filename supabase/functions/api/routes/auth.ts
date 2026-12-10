import { Hono } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { z } from 'zod';
import {
  getSupabase,
  hashPassword,
  comparePassword,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  serializeUser,
  requireAuth,
  UUID_RE,
  type AppEnv,
} from '../lib/supabase.ts';

const DEFAULT_CATEGORIES = [
  { name: 'Food & Dining', color: '#F97316', icon: '🍽️' },
  { name: 'Transport', color: '#3B82F6', icon: '🚗' },
  { name: 'Utilities', color: '#EAB308', icon: '⚡' },
  { name: 'Housing & Rent', color: '#8B5CF6', icon: '🏠' },
  { name: 'Healthcare', color: '#EF4444', icon: '🏥' },
  { name: 'Entertainment', color: '#EC4899', icon: '🎬' },
  { name: 'Shopping', color: '#14B8A6', icon: '🛍️' },
  { name: 'Education', color: '#6366F1', icon: '📚' },
  { name: 'Other', color: '#6B7280', icon: '📦' },
];

const authRouter = new Hono<AppEnv>();

const registerSchema = z.object({
  email: z.string().email().trim().toLowerCase(),
  password: z.string().min(8).max(128),
  fullName: z.string().max(120).optional().default(''),
});

const loginSchema = z.object({
  email: z.string().email().trim().toLowerCase(),
  password: z.string().min(1).max(128),
});

function setRefreshCookie(c: any, token: string) {
  setCookie(c, 'refreshToken', token, {
    httpOnly: true,
    secure: true,
    sameSite: 'None',
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  });
}

authRouter.post('/auth/register', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message || 'Invalid registration data' }, 400);
  }

  const db = getSupabase();
  const { data: settings } = await db.from('platform_settings').select('*').eq('key', 'default').single();
  if (settings && settings.allow_new_signups === false) {
    return c.json({ error: 'New registrations are currently disabled' }, 403);
  }

  const { email, password, fullName } = parsed.data;
  const { data: existing } = await db.from('users').select('id').eq('email', email).maybeSingle();
  if (existing) return c.json({ error: 'An account with this email already exists' }, 409);

  const passwordHash = await hashPassword(password);
  const aiDailyLimit = settings?.default_ai_daily_limit ?? 100;

  const { data: user, error } = await db
    .from('users')
    .insert({ email, password_hash: passwordHash, full_name: fullName, ai_daily_limit: aiDailyLimit })
    .select('*')
    .single();

  if (error || !user) return c.json({ error: error?.message || 'Unable to create account' }, 500);

  await db.from('categories').insert(
    DEFAULT_CATEGORIES.map((cat) => ({
      user_id: user.id,
      name: cat.name,
      color: cat.color,
      icon: cat.icon,
    })),
  );

  const accessToken = await signAccessToken(user);
  const refreshToken = await signRefreshToken(user);
  setRefreshCookie(c, refreshToken);

  return c.json({ accessToken, user: serializeUser(user) }, 201);
});

authRouter.post('/auth/login', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return c.json({ error: 'Invalid email or password' }, 400);

  const db = getSupabase();
  const { email, password } = parsed.data;
  const { data: user } = await db.from('users').select('*').eq('email', email).maybeSingle();

  if (!user) return c.json({ error: 'Invalid email or password' }, 401);
  if (user.is_suspended) return c.json({ error: 'Account suspended' }, 403);
  if (user.lock_until && new Date(user.lock_until).getTime() > Date.now()) {
    return c.json({ error: 'Too many failed login attempts. Please try again later.' }, 429);
  }

  const valid = await comparePassword(password, user.password_hash);
  if (!valid) {
    const nextFails = (user.failed_login_count || 0) + 1;
    const lockUntil = nextFails >= 10 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null;
    await db
      .from('users')
      .update({ failed_login_count: nextFails, lock_until: lockUntil })
      .eq('id', user.id);
    if (lockUntil) return c.json({ error: 'Too many failed login attempts. Account locked for 15 minutes.' }, 429);
    return c.json({ error: 'Invalid email or password' }, 401);
  }

  const { data: updated } = await db
    .from('users')
    .update({ failed_login_count: 0, lock_until: null, last_login_at: new Date().toISOString() })
    .eq('id', user.id)
    .select('*')
    .single();

  const current = updated || user;
  const accessToken = await signAccessToken(current);
  const refreshToken = await signRefreshToken(current);
  setRefreshCookie(c, refreshToken);

  return c.json({ accessToken, user: serializeUser(current) });
});

authRouter.post('/auth/refresh', async (c) => {
  const token = getCookie(c, 'refreshToken');
  if (!token) return c.json({ error: 'Refresh token missing' }, 401);

  try {
    const payload = await verifyRefreshToken(token);
    const userId = String(payload.sub || '');
    const db = getSupabase();
    const { data: user } = await db.from('users').select('*').eq('id', userId).maybeSingle();
    if (!user || user.is_suspended) return c.json({ error: 'Invalid session' }, 401);

    if (user.password_changed_at && payload.iat) {
      const changedSec = Math.floor(new Date(user.password_changed_at).getTime() / 1000);
      if (payload.iat < changedSec) return c.json({ error: 'Session expired' }, 401);
    }

    const accessToken = await signAccessToken(user);
    return c.json({ accessToken, user: serializeUser(user) });
  } catch {
    return c.json({ error: 'Invalid refresh token' }, 401);
  }
});

authRouter.post('/auth/logout', (c) => {
  deleteCookie(c, 'refreshToken', { path: '/' });
  return c.json({ ok: true });
});

authRouter.post('/auth/forgot-password', async (c) => {
  const body = await c.req.json().catch(() => null);
  const email = z.string().email().trim().toLowerCase().safeParse(body?.email);
  if (!email.success) return c.json({ error: 'Valid email is required' }, 400);

  const db = getSupabase();
  const { data: user } = await db.from('users').select('id').eq('email', email.data).maybeSingle();
  if (user) {
    const rawToken = crypto.randomUUID() + crypto.randomUUID().replace(/-/g, '');
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(rawToken));
    const hashHex = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
    const expires = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    await db
      .from('users')
      .update({ password_reset_token_hash: hashHex, password_reset_expires_at: expires })
      .eq('id', user.id);
    console.warn(`[password-reset] Reset token generated for ${email.data}: ?token=${rawToken}`);
  }
  return c.json({ message: 'If an account exists for that email, a reset link has been sent.' });
});

authRouter.post('/auth/reset-password', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = z.object({ token: z.string().min(10), password: z.string().min(8).max(128) }).safeParse(body);
  if (!parsed.success) return c.json({ error: 'Valid token and password (8+ chars) required' }, 400);

  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(parsed.data.token));
  const hashHex = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');

  const db = getSupabase();
  const { data: user } = await db
    .from('users')
    .select('*')
    .eq('password_reset_token_hash', hashHex)
    .gt('password_reset_expires_at', new Date().toISOString())
    .maybeSingle();

  if (!user) return c.json({ error: 'Reset token is invalid or expired' }, 400);

  const passwordHash = await hashPassword(parsed.data.password);
  await db
    .from('users')
    .update({
      password_hash: passwordHash,
      password_changed_at: new Date().toISOString(),
      password_reset_token_hash: null,
      password_reset_expires_at: null,
      failed_login_count: 0,
      lock_until: null,
    })
    .eq('id', user.id);

  return c.json({ message: 'Password updated successfully' });
});

// ── Profile ──
authRouter.get('/profile', requireAuth, (c) => {
  const user = c.get('user') as Record<string, unknown>;
  return c.json({ user: serializeUser(user) });
});

authRouter.put('/profile', requireAuth, async (c) => {
  const user = c.get('user') as Record<string, unknown>;
  const body = await c.req.json().catch(() => null);
  const parsed = z
    .object({
      fullName: z.string().max(120).optional(),
      monthlyBudget: z.number().min(0).optional(),
      currency: z.enum(['PKR', 'USD', 'EUR', 'GBP', 'INR']).optional(),
    })
    .safeParse(body);
  if (!parsed.success) return c.json({ error: 'Invalid profile update' }, 400);

  const patch: Record<string, unknown> = {};
  if (parsed.data.fullName !== undefined) patch.full_name = parsed.data.fullName;
  if (parsed.data.monthlyBudget !== undefined) patch.monthly_budget = parsed.data.monthlyBudget;
  if (parsed.data.currency !== undefined) patch.currency = parsed.data.currency;

  const db = getSupabase();
  const { data: updated, error } = await db
    .from('users')
    .update(patch)
    .eq('id', user.id)
    .select('*')
    .single();
  if (error) return c.json({ error: error.message }, 500);
  return c.json({ user: serializeUser(updated) });
});

// ── Categories ──
function serializeCategory(cat: Record<string, unknown>) {
  return {
    id: cat.id,
    _id: cat.id,
    name: cat.name,
    color: cat.color,
    icon: cat.icon,
    createdAt: cat.created_at,
  };
}

authRouter.get('/categories', requireAuth, async (c) => {
  const user = c.get('user') as Record<string, unknown>;
  const db = getSupabase();
  const { data, error } = await db
    .from('categories')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: true });
  if (error) return c.json({ error: error.message }, 500);
  return c.json({ categories: (data || []).map(serializeCategory) });
});

authRouter.post('/categories', requireAuth, async (c) => {
  const user = c.get('user') as Record<string, unknown>;
  const body = await c.req.json().catch(() => null);
  const parsed = z
    .object({
      name: z.string().trim().min(1).max(60),
      color: z.string().max(20).optional().default('#00A19B'),
      icon: z.string().max(16).optional().default('📦'),
    })
    .safeParse(body);
  if (!parsed.success) return c.json({ error: 'Invalid category' }, 400);

  const db = getSupabase();
  const { data, error } = await db
    .from('categories')
    .insert({ user_id: user.id, ...parsed.data })
    .select('*')
    .single();
  if (error) {
    if (error.code === '23505') return c.json({ error: 'Category already exists' }, 409);
    return c.json({ error: error.message }, 500);
  }
  return c.json({ category: serializeCategory(data) }, 201);
});

authRouter.put('/categories/:id', requireAuth, async (c) => {
  const user = c.get('user') as Record<string, unknown>;
  const id = c.req.param('id') ?? '';
  if (!UUID_RE.test(id)) return c.json({ error: 'Invalid category id' }, 400);

  const body = await c.req.json().catch(() => null);
  const parsed = z
    .object({
      name: z.string().trim().min(1).max(60).optional(),
      color: z.string().max(20).optional(),
      icon: z.string().max(16).optional(),
    })
    .safeParse(body);
  if (!parsed.success) return c.json({ error: 'Invalid category update' }, 400);

  const db = getSupabase();
  const { data, error } = await db
    .from('categories')
    .update(parsed.data)
    .eq('id', id)
    .eq('user_id', user.id)
    .select('*')
    .maybeSingle();
  if (error) return c.json({ error: error.message }, 500);
  if (!data) return c.json({ error: 'Category not found' }, 404);
  return c.json({ category: serializeCategory(data) });
});

authRouter.delete('/categories/:id', requireAuth, async (c) => {
  const user = c.get('user') as Record<string, unknown>;
  const id = c.req.param('id') ?? '';
  if (!UUID_RE.test(id)) return c.json({ error: 'Invalid category id' }, 400);

  const db = getSupabase();
  const { data: existing } = await db.from('categories').select('id').eq('id', id).eq('user_id', user.id).maybeSingle();
  if (!existing) return c.json({ error: 'Category not found' }, 404);

  await db.from('categories').delete().eq('id', id).eq('user_id', user.id);
  return c.json({ ok: true });
});

// ── Expenses ──
function serializeExpense(e: Record<string, unknown>) {
  const amountMinor = Number(e.amount_minor ?? 0);
  return {
    id: e.id,
    _id: e.id,
    category: e.category,
    categoryRef: e.category_ref ?? null,
    amountMinor,
    amount: Math.round(amountMinor) / 100,
    note: e.note ?? '',
    date: e.date,
    createdAt: e.created_at,
  };
}

authRouter.get('/expenses', requireAuth, async (c) => {
  const user = c.get('user') as Record<string, unknown>;
  const db = getSupabase();
  const category = c.req.query('category');
  const search = c.req.query('search');
  const from = c.req.query('from');
  const to = c.req.query('to');
  const sortParam = c.req.query('sort') || '-date';

  let q = db.from('expenses').select('*').eq('user_id', user.id);
  if (category && category !== 'All') q = q.eq('category', category);
  if (search) q = q.ilike('note', `%${search}%`);
  if (from) q = q.gte('date', from);
  if (to) q = q.lte('date', to);

  const desc = sortParam.startsWith('-');
  const rawCol = desc ? sortParam.slice(1) : sortParam;
  const col = rawCol === 'amount' || rawCol === 'amountMinor' ? 'amount_minor' : rawCol === 'createdAt' ? 'created_at' : 'date';
  q = q.order(col, { ascending: !desc });

  const { data, error } = await q;
  if (error) return c.json({ error: error.message }, 500);
  return c.json({ expenses: (data || []).map(serializeExpense) });
});

authRouter.post('/expenses', requireAuth, async (c) => {
  const user = c.get('user') as Record<string, unknown>;
  const body = await c.req.json().catch(() => null);
  const parsed = z
    .object({
      category: z.string().trim().min(1).max(80),
      amount: z.number().min(0),
      note: z.string().max(500).optional().default(''),
      date: z.string().optional(),
    })
    .safeParse(body);
  if (!parsed.success) return c.json({ error: 'Invalid expense data' }, 400);

  const db = getSupabase();
  const amountMinor = Math.round(parsed.data.amount * 100);
  const { data, error } = await db
    .from('expenses')
    .insert({
      user_id: user.id,
      category: parsed.data.category,
      amount_minor: amountMinor,
      note: parsed.data.note,
      date: parsed.data.date || new Date().toISOString(),
    })
    .select('*')
    .single();
  if (error) return c.json({ error: error.message }, 500);
  return c.json({ expense: serializeExpense(data) }, 201);
});

authRouter.put('/expenses/:id', requireAuth, async (c) => {
  const user = c.get('user') as Record<string, unknown>;
  const id = c.req.param('id') ?? '';
  if (!UUID_RE.test(id)) return c.json({ error: 'Invalid expense id' }, 400);

  const body = await c.req.json().catch(() => null);
  const parsed = z
    .object({
      category: z.string().trim().min(1).max(80).optional(),
      amount: z.number().min(0).optional(),
      note: z.string().max(500).optional(),
      date: z.string().optional(),
    })
    .safeParse(body);
  if (!parsed.success) return c.json({ error: 'Invalid expense update' }, 400);

  const patch: Record<string, unknown> = {};
  if (parsed.data.category !== undefined) patch.category = parsed.data.category;
  if (parsed.data.amount !== undefined) patch.amount_minor = Math.round(parsed.data.amount * 100);
  if (parsed.data.note !== undefined) patch.note = parsed.data.note;
  if (parsed.data.date !== undefined) patch.date = parsed.data.date;

  const db = getSupabase();
  const { data, error } = await db
    .from('expenses')
    .update(patch)
    .eq('id', id)
    .eq('user_id', user.id)
    .select('*')
    .maybeSingle();
  if (error) return c.json({ error: error.message }, 500);
  if (!data) return c.json({ error: 'Expense not found' }, 404);
  return c.json({ expense: serializeExpense(data) });
});

authRouter.delete('/expenses/:id', requireAuth, async (c) => {
  const user = c.get('user') as Record<string, unknown>;
  const id = c.req.param('id') ?? '';
  if (!UUID_RE.test(id)) return c.json({ error: 'Invalid expense id' }, 400);

  const db = getSupabase();
  const { data: existing } = await db.from('expenses').select('id').eq('id', id).eq('user_id', user.id).maybeSingle();
  if (!existing) return c.json({ error: 'Expense not found' }, 404);

  await db.from('expenses').delete().eq('id', id).eq('user_id', user.id);
  return c.json({ ok: true });
});

export default authRouter;
