-- =============================================================================
-- MALDHARI / DAILY MILK KEEPER — ONE-TIME SETUP FOR A **NEW** SUPABASE PROJECT
-- =============================================================================
-- 1. Supabase Dashboard → your NEW project → SQL Editor → New query
-- 2. Paste this ENTIRE file → Run
-- 3. Update .env + Vercel keys (see comments at bottom)
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- CORE TABLES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  mobile TEXT UNIQUE NOT NULL,
  email TEXT,
  name TEXT,
  password_hash TEXT,
  business_name TEXT,
  upi_id TEXT,
  registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  language TEXT CHECK (language IN ('en', 'gu')) DEFAULT 'en',
  subscription_status TEXT CHECK (subscription_status IN ('active', 'inactive', 'expired')) DEFAULT 'inactive',
  subscription_plan TEXT CHECK (subscription_plan IN ('monthly', 'yearly')),
  subscription_expiry TIMESTAMPTZ,
  subscription_start_date TIMESTAMPTZ,
  auth_provider TEXT DEFAULT 'mobile',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email) WHERE email IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_users_mobile_password ON users(mobile, password_hash) WHERE password_hash IS NOT NULL;

CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL REFERENCES users(mobile) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  default_morning_ltr DECIMAL(10, 2) NOT NULL DEFAULT 0,
  default_evening_ltr DECIMAL(10, 2) NOT NULL DEFAULT 0,
  price_per_ltr DECIMAL(10, 2) NOT NULL DEFAULT 60,
  view_token TEXT,
  is_on_vacation BOOLEAN DEFAULT FALSE,
  opening_balance DECIMAL(10, 2) DEFAULT 0,
  "order" INTEGER,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS daily_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL REFERENCES users(mobile) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  morning_ltr DECIMAL(10, 2) NOT NULL DEFAULT 0,
  evening_ltr DECIMAL(10, 2) NOT NULL DEFAULT 0,
  total_ltr DECIMAL(10, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, customer_id, date)
);

CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL REFERENCES users(mobile) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  amount DECIMAL(10, 2) NOT NULL,
  date DATE NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bill_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES users(mobile) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  item_name TEXT NOT NULL,
  quantity DECIMAL(10, 2) NOT NULL,
  unit TEXT NOT NULL DEFAULT 'kg',
  price_per_unit DECIMAL(10, 2) NOT NULL,
  total_amount DECIMAL(10, 2) NOT NULL,
  date DATE NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dairy_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES users(mobile) ON DELETE CASCADE,
  date DATE NOT NULL,
  brand TEXT NOT NULL,
  morning_ltr NUMERIC(10, 2) NOT NULL DEFAULT 0,
  evening_ltr NUMERIC(10, 2) NOT NULL DEFAULT 0,
  liters NUMERIC(10, 2) NOT NULL DEFAULT 0,
  price_per_liter NUMERIC(10, 2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS income_expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES users(mobile) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  category TEXT,
  amount DECIMAL(10, 2) NOT NULL,
  date DATE NOT NULL,
  payment_method TEXT DEFAULT 'cash',
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subscription_payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL,
  user_email TEXT,
  plan TEXT NOT NULL CHECK (plan IN ('monthly', 'yearly')),
  amount DECIMAL(10, 2) NOT NULL,
  transaction_id TEXT NOT NULL,
  upi_id TEXT,
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'verified', 'failed')),
  verified_at TIMESTAMPTZ,
  verified_by TEXT,
  payment_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, transaction_id)
);

CREATE TABLE IF NOT EXISTS delivery_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  access_token TEXT UNIQUE NOT NULL,
  valid_from DATE NOT NULL,
  valid_to DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_customers_user_id ON customers(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_entries_user_id ON daily_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_entries_customer_id ON daily_entries(customer_id);
CREATE INDEX IF NOT EXISTS idx_daily_entries_date ON daily_entries(date);
CREATE INDEX IF NOT EXISTS idx_payments_user_id ON payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_customer_id ON payments(customer_id);
CREATE INDEX IF NOT EXISTS idx_bill_items_user_id ON bill_items(user_id);
CREATE INDEX IF NOT EXISTS idx_dairy_purchases_user_id ON dairy_purchases(user_id);
CREATE INDEX IF NOT EXISTS idx_income_expenses_user_id ON income_expenses(user_id);
CREATE INDEX IF NOT EXISTS idx_subscription_payments_user_id ON subscription_payments(user_id);
CREATE INDEX IF NOT EXISTS idx_delivery_access_token ON delivery_access(access_token);

-- updated_at trigger for users
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- -----------------------------------------------------------------------------
-- RLS: read mobile from app header x-user-mobile
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION get_current_user_mobile()
RETURNS TEXT AS $$
DECLARE
  headers_json json;
  mobile TEXT;
BEGIN
  BEGIN
    headers_json := current_setting('request.headers', true)::json;
  EXCEPTION WHEN OTHERS THEN
    headers_json := NULL;
  END;
  IF headers_json IS NOT NULL THEN
    mobile := COALESCE(headers_json->>'x-user-mobile', headers_json->>'X-User-Mobile');
  END IF;
  IF mobile IS NULL OR mobile = '' THEN
    BEGIN
      mobile := current_setting('request.headers.x-user-mobile', true);
    EXCEPTION WHEN OTHERS THEN
      mobile := NULL;
    END;
  END IF;
  RETURN NULLIF(TRIM(REGEXP_REPLACE(COALESCE(mobile, ''), '[^0-9]', '', 'g')), '');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

GRANT EXECUTE ON FUNCTION get_current_user_mobile() TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION validate_user_mobile(mobile TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (SELECT 1 FROM users WHERE users.mobile = validate_user_mobile.mobile);
EXCEPTION WHEN OTHERS THEN RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

CREATE OR REPLACE FUNCTION is_admin_user()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN get_current_user_mobile() IN ('9825963117');
EXCEPTION WHEN OTHERS THEN RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

GRANT EXECUTE ON FUNCTION validate_user_mobile(TEXT) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION is_admin_user() TO anon, authenticated, service_role;

-- Helper: apply standard own-data policies to a table
CREATE OR REPLACE FUNCTION _apply_user_rls(p_table regclass, p_prefix text)
RETURNS void AS $$
DECLARE
  t text := p_table::text;
BEGIN
  EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
  EXECUTE format('DROP POLICY IF EXISTS %I ON %I', p_prefix || ' select own', t);
  EXECUTE format('DROP POLICY IF EXISTS %I ON %I', p_prefix || ' insert own', t);
  EXECUTE format('DROP POLICY IF EXISTS %I ON %I', p_prefix || ' update own', t);
  EXECUTE format('DROP POLICY IF EXISTS %I ON %I', p_prefix || ' delete own', t);
  EXECUTE format(
    'CREATE POLICY %I ON %I FOR SELECT USING (user_id = get_current_user_mobile())',
    p_prefix || ' select own', t
  );
  EXECUTE format(
    'CREATE POLICY %I ON %I FOR INSERT WITH CHECK (user_id = get_current_user_mobile())',
    p_prefix || ' insert own', t
  );
  EXECUTE format(
    'CREATE POLICY %I ON %I FOR UPDATE USING (user_id = get_current_user_mobile()) WITH CHECK (user_id = get_current_user_mobile())',
    p_prefix || ' update own', t
  );
  EXECUTE format(
    'CREATE POLICY %I ON %I FOR DELETE USING (user_id = get_current_user_mobile())',
    p_prefix || ' delete own', t
  );
END;
$$ LANGUAGE plpgsql;

SELECT _apply_user_rls('customers'::regclass, 'Customers');
SELECT _apply_user_rls('daily_entries'::regclass, 'Entries');
SELECT _apply_user_rls('payments'::regclass, 'Payments');
SELECT _apply_user_rls('bill_items'::regclass, 'Bill items');
SELECT _apply_user_rls('dairy_purchases'::regclass, 'Dairy');
SELECT _apply_user_rls('income_expenses'::regclass, 'Income');

-- users + subscription_payments: REQUIRED next step
-- Run FIX_ADMIN_PANEL_RLS.sql (admin sees all users + pending payments)

-- delivery_access (owner + token header)
ALTER TABLE delivery_access ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Delivery access by token" ON delivery_access;
DROP POLICY IF EXISTS "Delivery access owner" ON delivery_access;
CREATE POLICY "Delivery access by token" ON delivery_access FOR SELECT
  USING (access_token = current_setting('request.headers.x-access-token', true));
CREATE POLICY "Delivery access owner" ON delivery_access FOR ALL
  USING (
    user_id IN (SELECT id FROM users WHERE mobile = get_current_user_mobile())
  )
  WITH CHECK (
    user_id IN (SELECT id FROM users WHERE mobile = get_current_user_mobile())
  );

-- Done
SELECT 'NEW_SUPABASE_SETUP complete' AS status;
SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;

-- =============================================================================
-- AFTER SQL: update keys (Settings → API in Supabase)
--
-- Local .env:
--   VITE_SUPABASE_URL=https://YOUR-NEW-PROJECT.supabase.co
--   VITE_SUPABASE_ANON_KEY=your_anon_or_publishable_key
--
-- Vercel (Project → Settings → Environment Variables) — redeploy after:
--   VITE_SUPABASE_URL
--   VITE_SUPABASE_ANON_KEY
--   SUPABASE_URL              (same URL as above)
--   SUPABASE_SERVICE_ROLE_KEY (secret / service_role — for login OTP APIs)
--
-- Old paused project data cannot move automatically — register again & re-add customers.
-- =============================================================================
