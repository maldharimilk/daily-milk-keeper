-- =============================================================================
-- FIX: Admin panel cannot see other users or pending subscription payments
-- Run in Supabase SQL Editor AFTER FIX_RLS_PERMISSION_DENIED.sql
-- Admin mobile (must match AuthContext.tsx ADMIN_MOBILES): 9825963117
-- =============================================================================

-- Prerequisite: get_current_user_mobile() from FIX_RLS_PERMISSION_DENIED.sql

CREATE OR REPLACE FUNCTION validate_user_mobile(mobile TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM users WHERE users.mobile = validate_user_mobile.mobile
  );
EXCEPTION
  WHEN OTHERS THEN
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

CREATE OR REPLACE FUNCTION is_admin_user()
RETURNS BOOLEAN AS $$
DECLARE
  current_mobile TEXT;
BEGIN
  current_mobile := get_current_user_mobile();
  RETURN current_mobile IN ('9825963117');
EXCEPTION
  WHEN OTHERS THEN
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

GRANT EXECUTE ON FUNCTION validate_user_mobile(TEXT) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION is_admin_user() TO anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- subscription_payments: admin sees all + can approve; users see/insert own
-- -----------------------------------------------------------------------------
ALTER TABLE subscription_payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Sub pay select own" ON subscription_payments;
DROP POLICY IF EXISTS "Sub pay insert own" ON subscription_payments;
DROP POLICY IF EXISTS "Users can view own subscription payments" ON subscription_payments;
DROP POLICY IF EXISTS "Users can insert own subscription payments" ON subscription_payments;
DROP POLICY IF EXISTS "Users can update own subscription payments" ON subscription_payments;
DROP POLICY IF EXISTS "Users can delete own subscription payments" ON subscription_payments;
DROP POLICY IF EXISTS "Admins can view all subscription payments" ON subscription_payments;
DROP POLICY IF EXISTS "Admins can update all subscription payments" ON subscription_payments;
DROP POLICY IF EXISTS "Users can view own payments" ON subscription_payments;
DROP POLICY IF EXISTS "Users can insert own payments" ON subscription_payments;
DROP POLICY IF EXISTS "Admins can update payments" ON subscription_payments;

CREATE POLICY "Admins can view all subscription payments"
ON subscription_payments FOR SELECT
USING (is_admin_user());

CREATE POLICY "Users can view own subscription payments"
ON subscription_payments FOR SELECT
USING (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
);

CREATE POLICY "Users can insert own subscription payments"
ON subscription_payments FOR INSERT
WITH CHECK (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
);

CREATE POLICY "Admins can update all subscription payments"
ON subscription_payments FOR UPDATE
USING (is_admin_user())
WITH CHECK (is_admin_user());

CREATE POLICY "Users can update own subscription payments"
ON subscription_payments FOR UPDATE
USING (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
)
WITH CHECK (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
);

-- -----------------------------------------------------------------------------
-- users: admin sees all + can update subscriptions on approve
-- -----------------------------------------------------------------------------
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users select own" ON users;
DROP POLICY IF EXISTS "Users insert own" ON users;
DROP POLICY IF EXISTS "Users update own" ON users;
DROP POLICY IF EXISTS "Users can view own data" ON users;
DROP POLICY IF EXISTS "Users can insert own data" ON users;
DROP POLICY IF EXISTS "Users can update own data" ON users;
DROP POLICY IF EXISTS "Admins can view all users" ON users;
DROP POLICY IF EXISTS "Admins can update all users" ON users;

CREATE POLICY "Admins can view all users"
ON users FOR SELECT
USING (is_admin_user());

CREATE POLICY "Users can view own data"
ON users FOR SELECT
USING (
  mobile = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
);

CREATE POLICY "Users can insert own data"
ON users FOR INSERT
WITH CHECK (
  mobile = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
);

CREATE POLICY "Admins can update all users"
ON users FOR UPDATE
USING (is_admin_user())
WITH CHECK (is_admin_user());

CREATE POLICY "Users can update own data"
ON users FOR UPDATE
USING (
  mobile = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
)
WITH CHECK (
  mobile = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
);

-- Verify
SELECT 'FIX_ADMIN_PANEL_RLS complete' AS status;

SELECT tablename, policyname, cmd
FROM pg_policies
WHERE tablename IN ('users', 'subscription_payments')
ORDER BY tablename, cmd, policyname;
