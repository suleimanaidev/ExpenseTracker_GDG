import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import type { Context, Next } from 'hono';

export const BILL_BUCKET = Deno.env.get('SUPABASE_STORAGE_BUCKET') || 'bill-attachments';

let _client: SupabaseClient | null = null;
export function getSupabase(): SupabaseClient {
  if (_client) return _client;
  const url = Deno.env.get('SUPABASE_URL')?.trim();
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.trim();
  if (!url || !key) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  }
  _client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return _client;
}

const DEV_ACCESS = 'ledger_access_secret_key_development_32chars_long_123';
const DEV_REFRESH = 'ledger_refresh_secret_key_development_32chars_long_456';

function getAccessSecret(): Uint8Array {
  return new TextEncoder().encode(Deno.env.get('JWT_ACCESS_SECRET') || DEV_ACCESS);
}

function getRefreshSecret(): Uint8Array {
  return new TextEncoder().encode(Deno.env.get('JWT_REFRESH_SECRET') || DEV_REFRESH);
}

export async function signAccessToken(user: { id: string; email: string; is_admin: boolean }): Promise<string> {
  return await new SignJWT({ sub: user.id, email: user.email, isAdmin: Boolean(user.is_admin) })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('15m')
    .sign(getAccessSecret());
}

export async function signRefreshToken(user: { id: string }): Promise<string> {
  return await new SignJWT({ sub: user.id })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getRefreshSecret());
}

export async function verifyAccessToken(token: string) {
  const { payload } = await jwtVerify(token, getAccessSecret());
  return payload;
}

export async function verifyRefreshToken(token: string) {
  const { payload } = await jwtVerify(token, getRefreshSecret());
  return payload;
}

export async function hashPassword(plain: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return await bcrypt.hash(plain, salt);
}

export async function comparePassword(plain: string, hash: string): Promise<boolean> {
  return await bcrypt.compare(plain, hash);
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Hono environment shared by the routers: `requireAuth` puts the row on `user`. */
export type AppEnv = {
  Variables: {
    user: Record<string, unknown>;
  };
};

export function serializeUser(u: Record<string, unknown>) {
  return {
    id: u.id,
    _id: u.id,
    email: u.email,
    fullName: u.full_name ?? '',
    isAdmin: Boolean(u.is_admin),
    isSuspended: Boolean(u.is_suspended),
    aiDailyLimit: u.ai_daily_limit ?? 100,
    monthlyBudget: Number(u.monthly_budget ?? 50000),
    currency: u.currency ?? 'PKR',
    lastLoginAt: u.last_login_at ?? null,
    createdAt: u.created_at,
  };
}

export async function requireAuth(c: Context<AppEnv>, next: Next) {
  const header = c.req.header('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return c.json({ error: 'Authentication required' }, 401);

  try {
    const payload = await verifyAccessToken(token);
    const userId = String(payload.sub || '');
    if (!UUID_RE.test(userId)) return c.json({ error: 'Invalid token' }, 401);

    const db = getSupabase();
    const { data: user, error } = await db.from('users').select('*').eq('id', userId).single();
    if (error || !user) return c.json({ error: 'Account not found' }, 401);
    if (user.is_suspended) return c.json({ error: 'Account suspended' }, 403);

    if (user.password_changed_at && payload.iat) {
      const changedSec = Math.floor(new Date(user.password_changed_at).getTime() / 1000);
      if (payload.iat < changedSec) {
        return c.json({ error: 'Session expired after password change' }, 401);
      }
    }

    c.set('user', user);
    await next();
  } catch {
    return c.json({ error: 'Invalid or expired token' }, 401);
  }
}

export async function requireAdmin(c: Context<AppEnv>, next: Next) {
  const user = c.get('user');
  if (!user || !user.is_admin) {
    return c.json({ error: 'Admin access required' }, 403);
  }
  await next();
}

export async function writeAuditLog(
  actorId: string,
  action: string,
  targetType: string,
  targetId: string | null = null,
  metadata: Record<string, unknown> = {},
) {
  try {
    const db = getSupabase();
    await db.from('audit_logs').insert({
      actor_id: actorId,
      action,
      target_type: targetType,
      target_id: targetId,
      metadata,
    });
  } catch {
    // Non-fatal
  }
}
