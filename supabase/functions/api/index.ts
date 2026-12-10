// Ledger API — Supabase Edge Function entrypoint.
//
// Mirrors the Express backend's `/api` surface for the routes that have been
// ported (auth, profile, categories, expenses, bills). The runtime strips
// `/functions/v1` from the public URL but keeps the function name, so a request
// to `/functions/v1/api/health` reaches this handler as `/api/health`. Routes are
// therefore mounted under `/api`, which means the frontend keeps calling
// `/api/...` and only needs VITE_API_URL=https://<project-ref>.supabase.co/functions/v1.
//
// `verify_jwt = false` in config.toml: the platform gateway does not check the
// JWT, this function validates its own access tokens (lib/supabase.ts).

import { Hono } from 'hono';
import { cors } from 'hono/cors';
import authRouter from './routes/auth.ts';
import billsRouter from './routes/bills.ts';

const app = new Hono();

/**
 * CORS allowlist. The refresh token is an httpOnly cookie, so credentials must
 * be allowed and the origin can never be `*`. Any localhost port is accepted so
 * a second Vite instance keeps working in development.
 */
const configured = (Deno.env.get('FRONTEND_URL') || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const ALLOWED_ORIGINS = new Set([
  ...configured,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
]);

function isAllowedOrigin(origin: string): boolean {
  const normalized = origin.replace(/\/+$/, '');
  if (ALLOWED_ORIGINS.has(normalized)) return true;
  return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(normalized);
}

app.use(
  '*',
  cors({
    origin: (origin) => (origin && isAllowedOrigin(origin) ? origin : ''),
    credentials: true,
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
    maxAge: 86400,
  }),
);

const API_BASE = '/api';

app.get(`${API_BASE}/health`, (c) =>
  c.json({
    status: 'ok',
    server: 'Ledger API (Supabase Edge Function)',
  }),
);

const routes = app.route(API_BASE, authRouter).route(API_BASE, billsRouter);

routes.onError((err, c) => {
  console.error('[api] unhandled error:', err);
  return c.json({ error: 'Internal server error' }, 500);
});

routes.notFound((c) => c.json({ error: `Route not found: ${c.req.method} ${c.req.path}` }, 404));

Deno.serve(routes.fetch);
