-- Ledger: Supabase PostgreSQL Schema & Storage Setup
-- Run this in your Supabase SQL Editor (https://supabase.com/dashboard/project/_/sql)

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Users
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL DEFAULT '',
  is_admin BOOLEAN NOT NULL DEFAULT FALSE,
  is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
  last_login_at TIMESTAMPTZ NULL,
  failed_login_count INTEGER NOT NULL DEFAULT 0 CHECK (failed_login_count >= 0),
  lock_until TIMESTAMPTZ NULL,
  password_reset_token_hash TEXT NULL,
  password_changed_at TIMESTAMPTZ NULL,
  password_reset_expires_at TIMESTAMPTZ NULL,
  ai_daily_limit INTEGER NOT NULL DEFAULT 100 CHECK (ai_daily_limit >= 0 AND ai_daily_limit <= 10000),
  monthly_budget NUMERIC(14, 2) NOT NULL DEFAULT 50000 CHECK (monthly_budget >= 0),
  currency TEXT NOT NULL DEFAULT 'PKR' CHECK (currency IN ('PKR', 'USD', 'EUR', 'GBP', 'INR')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_created_at ON public.users (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_users_is_admin ON public.users (is_admin);
CREATE INDEX IF NOT EXISTS idx_users_is_suspended ON public.users (is_suspended);
CREATE INDEX IF NOT EXISTS idx_users_last_login_at ON public.users (last_login_at);

-- 2. Categories
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT '#00A19B',
  icon TEXT NOT NULL DEFAULT '📦',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, name)
);

CREATE INDEX IF NOT EXISTS idx_categories_user_id ON public.categories (user_id);

-- 3. Expenses
CREATE TABLE IF NOT EXISTS public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  category_ref UUID NULL REFERENCES public.categories(id) ON DELETE SET NULL,
  amount_minor BIGINT NOT NULL CHECK (amount_minor >= 0),
  note TEXT NOT NULL DEFAULT '',
  date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_expenses_user_date ON public.expenses (user_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_expenses_created_at ON public.expenses (created_at DESC);

-- 4. Bills
CREATE TABLE IF NOT EXISTS public.bills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  expense_id UUID NULL REFERENCES public.expenses(id) ON DELETE SET NULL,
  vendor TEXT NOT NULL,
  invoice_number TEXT NULL,
  issue_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  due_date TIMESTAMPTZ NULL,
  currency TEXT NOT NULL DEFAULT 'PKR' CHECK (currency IN ('PKR', 'USD', 'EUR', 'GBP', 'INR')),
  subtotal_minor BIGINT NULL,
  tax_minor BIGINT NOT NULL DEFAULT 0,
  tax_rate_percent NUMERIC(6, 2) NULL CHECK (tax_rate_percent IS NULL OR (tax_rate_percent >= 0 AND tax_rate_percent <= 100)),
  discount_minor BIGINT NOT NULL DEFAULT 0,
  total_minor BIGINT NOT NULL CHECK (total_minor >= 0),
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  category TEXT NOT NULL,
  category_ref UUID NULL REFERENCES public.categories(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('paid', 'unpaid', 'overdue')),
  paid_at TIMESTAMPTZ NULL,
  file JSONB NOT NULL DEFAULT '{}'::jsonb,
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('scanned', 'manual')),
  confidence NUMERIC(4, 3) NULL CHECK (confidence IS NULL OR (confidence >= 0 AND confidence <= 1)),
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bills_user_issue_date ON public.bills (user_id, issue_date DESC);
CREATE INDEX IF NOT EXISTS idx_bills_status ON public.bills (status);
CREATE UNIQUE INDEX IF NOT EXISTS idx_bills_user_vendor_invoice_unique
  ON public.bills (user_id, vendor, invoice_number)
  WHERE invoice_number IS NOT NULL;

-- 5. Counters (atomic per-user, per-year invoice sequence)
CREATE TABLE IF NOT EXISTS public.counters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  year INTEGER NOT NULL,
  seq INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, year)
);

-- 6. Conversations (Ledger AI chat history)
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'New chat',
  messages JSONB NOT NULL DEFAULT '[]'::jsonb,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conversations_user_last_msg ON public.conversations (user_id, last_message_at DESC);

-- 7. AI Usage
CREATE TABLE IF NOT EXISTS public.ai_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('scan', 'insight', 'chat')),
  model TEXT NOT NULL DEFAULT 'gemini-3.5-flash',
  tokens INTEGER NULL CHECK (tokens IS NULL OR tokens >= 0),
  success BOOLEAN NOT NULL,
  latency_ms INTEGER NOT NULL CHECK (latency_ms >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_usage_created_at ON public.ai_usage (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_usage_user_created_at ON public.ai_usage (user_id, created_at DESC);

-- 8. AI Daily Counters
CREATE TABLE IF NOT EXISTS public.ai_daily_counters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL UNIQUE,
  scope TEXT NOT NULL CHECK (scope IN ('user', 'global', 'claude')),
  user_id UUID NULL REFERENCES public.users(id) ON DELETE CASCADE,
  day TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0 CHECK (count >= 0),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_daily_counters_day ON public.ai_daily_counters (day);
CREATE INDEX IF NOT EXISTS idx_ai_daily_counters_expires_at ON public.ai_daily_counters (expires_at);

-- 9. Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id UUID NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip TEXT NULL,
  user_agent TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_created_at ON public.audit_logs (actor_id, created_at DESC);

-- 10. Platform Settings
CREATE TABLE IF NOT EXISTS public.platform_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL UNIQUE DEFAULT 'default',
  allow_new_signups BOOLEAN NOT NULL DEFAULT TRUE,
  maintenance_mode BOOLEAN NOT NULL DEFAULT FALSE,
  default_ai_daily_limit INTEGER NOT NULL DEFAULT 10 CHECK (default_ai_daily_limit >= 0 AND default_ai_daily_limit <= 10000),
  max_upload_size_bytes INTEGER NOT NULL DEFAULT 4194304 CHECK (max_upload_size_bytes >= 1 AND max_upload_size_bytes <= 52428800),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.platform_settings (key)
VALUES ('default')
ON CONFLICT (key) DO NOTHING;

-- Atomic RPC: next_invoice_number
CREATE OR REPLACE FUNCTION public.next_invoice_number(p_user_id UUID, p_year INTEGER)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_seq INTEGER;
BEGIN
  INSERT INTO public.counters (user_id, year, seq)
  VALUES (p_user_id, p_year, 1)
  ON CONFLICT (user_id, year)
  DO UPDATE SET seq = public.counters.seq + 1, updated_at = NOW()
  RETURNING seq INTO v_seq;

  RETURN v_seq;
END;
$$;

-- Atomic RPC: reserve_ai_daily_counter
CREATE OR REPLACE FUNCTION public.reserve_ai_daily_counter(
  p_key TEXT,
  p_scope TEXT,
  p_user_id UUID,
  p_day TEXT,
  p_limit INTEGER,
  p_expires_at TIMESTAMPTZ
)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  IF p_limit <= 0 THEN
    RETURN FALSE;
  END IF;

  INSERT INTO public.ai_daily_counters (key, scope, user_id, day, count, expires_at)
  VALUES (p_key, p_scope, p_user_id, p_day, 1, p_expires_at)
  ON CONFLICT (key) DO UPDATE
    SET count = public.ai_daily_counters.count + 1,
        updated_at = NOW()
    WHERE public.ai_daily_counters.count < p_limit
  RETURNING count INTO v_count;

  RETURN v_count IS NOT NULL;
END;
$$;

-- Atomic RPC: release_ai_daily_counter
CREATE OR REPLACE FUNCTION public.release_ai_daily_counter(p_key TEXT)
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE public.ai_daily_counters
  SET count = GREATEST(0, count - 1),
      updated_at = NOW()
  WHERE key = p_key AND count > 0;
END;
$$;

-- Private Supabase Storage bucket for bill attachments (JPG, PNG, WEBP, PDF)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'bill-attachments',
  'bill-attachments',
  FALSE,
  4194304,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO NOTHING;

-- Enable RLS on all tables (backend uses service_role key which bypasses RLS,
-- while anonymous/public clients have zero direct table access by default).
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.counters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_daily_counters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
