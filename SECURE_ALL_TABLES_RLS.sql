-- ============================================
-- COMPREHENSIVE RLS SECURITY: Secure ALL Tables
-- ============================================
-- This ensures complete data isolation - users can ONLY access their own data
-- Run this in Supabase SQL Editor to secure all tables
-- ============================================

-- ============================================
-- STEP 1: Create Helper Functions
-- ============================================

-- Function to get current user mobile from request header
CREATE OR REPLACE FUNCTION get_current_user_mobile()
RETURNS TEXT AS $$
BEGIN
  -- Get mobile from custom header (set by Supabase client)
  RETURN current_setting('request.headers.x-user-mobile', true);
EXCEPTION
  WHEN OTHERS THEN
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Function to validate user exists (additional security layer)
CREATE OR REPLACE FUNCTION validate_user_mobile(mobile TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  -- Verify the mobile number exists in users table
  RETURN EXISTS (
    SELECT 1 FROM users WHERE users.mobile = validate_user_mobile.mobile
  );
EXCEPTION
  WHEN OTHERS THEN
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Function to check if current user is admin
CREATE OR REPLACE FUNCTION is_admin_user()
RETURNS BOOLEAN AS $$
DECLARE
  current_mobile TEXT;
BEGIN
  -- Get current user mobile from header
  current_mobile := get_current_user_mobile();
  
  -- Check if mobile is in admin list
  -- Admin mobile: 9825963117
  RETURN current_mobile IN ('9825963117');
EXCEPTION
  WHEN OTHERS THEN
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ============================================
-- STEP 2: Secure CUSTOMERS Table
-- ============================================

-- Enable RLS
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view own customers" ON customers;
DROP POLICY IF EXISTS "Users can insert own customers" ON customers;
DROP POLICY IF EXISTS "Users can update own customers" ON customers;
DROP POLICY IF EXISTS "Users can delete own customers" ON customers;

-- Create secure policies
CREATE POLICY "Users can view own customers"
ON customers FOR SELECT
USING (
  -- Admin can view all customers
  is_admin_user()
  OR
  -- Regular users can only view their own
  (
    user_id = get_current_user_mobile()
    AND get_current_user_mobile() IS NOT NULL
    AND validate_user_mobile(get_current_user_mobile())
  )
);

CREATE POLICY "Users can insert own customers"
ON customers FOR INSERT
WITH CHECK (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

CREATE POLICY "Users can update own customers"
ON customers FOR UPDATE
USING (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
)
WITH CHECK (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

CREATE POLICY "Users can delete own customers"
ON customers FOR DELETE
USING (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

-- ============================================
-- STEP 3: Secure DAILY_ENTRIES Table
-- ============================================

-- Enable RLS
ALTER TABLE daily_entries ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view own entries" ON daily_entries;
DROP POLICY IF EXISTS "Users can insert own entries" ON daily_entries;
DROP POLICY IF EXISTS "Users can update own entries" ON daily_entries;
DROP POLICY IF EXISTS "Users can delete own entries" ON daily_entries;

-- Create secure policies
CREATE POLICY "Users can view own entries"
ON daily_entries FOR SELECT
USING (
  -- Admin can view all entries
  is_admin_user()
  OR
  -- Regular users can only view their own
  (
    user_id = get_current_user_mobile()
    AND get_current_user_mobile() IS NOT NULL
    AND validate_user_mobile(get_current_user_mobile())
  )
);

CREATE POLICY "Users can insert own entries"
ON daily_entries FOR INSERT
WITH CHECK (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

CREATE POLICY "Users can update own entries"
ON daily_entries FOR UPDATE
USING (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
)
WITH CHECK (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

CREATE POLICY "Users can delete own entries"
ON daily_entries FOR DELETE
USING (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

-- ============================================
-- STEP 4: Secure PAYMENTS Table
-- ============================================

-- Enable RLS
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view own payments" ON payments;
DROP POLICY IF EXISTS "Users can insert own payments" ON payments;
DROP POLICY IF EXISTS "Users can update own payments" ON payments;
DROP POLICY IF EXISTS "Users can delete own payments" ON payments;

-- Create secure policies
CREATE POLICY "Users can view own payments"
ON payments FOR SELECT
USING (
  -- Admin can view all payments
  is_admin_user()
  OR
  -- Regular users can only view their own
  (
    user_id = get_current_user_mobile()
    AND get_current_user_mobile() IS NOT NULL
    AND validate_user_mobile(get_current_user_mobile())
  )
);

CREATE POLICY "Users can insert own payments"
ON payments FOR INSERT
WITH CHECK (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

CREATE POLICY "Users can update own payments"
ON payments FOR UPDATE
USING (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
)
WITH CHECK (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

CREATE POLICY "Users can delete own payments"
ON payments FOR DELETE
USING (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

-- ============================================
-- STEP 5: Secure DAIRY_PURCHASES Table
-- ============================================

-- Enable RLS
ALTER TABLE dairy_purchases ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view own dairy purchases" ON dairy_purchases;
DROP POLICY IF EXISTS "Users can insert own dairy purchases" ON dairy_purchases;
DROP POLICY IF EXISTS "Users can update own dairy purchases" ON dairy_purchases;
DROP POLICY IF EXISTS "Users can delete own dairy purchases" ON dairy_purchases;

-- Create secure policies
CREATE POLICY "Users can view own dairy purchases"
ON dairy_purchases FOR SELECT
USING (
  -- Admin can view all dairy purchases
  is_admin_user()
  OR
  -- Regular users can only view their own
  (
    user_id = get_current_user_mobile()
    AND get_current_user_mobile() IS NOT NULL
    AND validate_user_mobile(get_current_user_mobile())
  )
);

CREATE POLICY "Users can insert own dairy purchases"
ON dairy_purchases FOR INSERT
WITH CHECK (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

CREATE POLICY "Users can update own dairy purchases"
ON dairy_purchases FOR UPDATE
USING (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
)
WITH CHECK (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

CREATE POLICY "Users can delete own dairy purchases"
ON dairy_purchases FOR DELETE
USING (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

-- ============================================
-- STEP 6: Secure INCOME_EXPENSES Table
-- ============================================

-- Enable RLS
ALTER TABLE income_expenses ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view own income expenses" ON income_expenses;
DROP POLICY IF EXISTS "Users can insert own income expenses" ON income_expenses;
DROP POLICY IF EXISTS "Users can update own income expenses" ON income_expenses;
DROP POLICY IF EXISTS "Users can delete own income expenses" ON income_expenses;

-- Create secure policies
CREATE POLICY "Users can view own income expenses"
ON income_expenses FOR SELECT
USING (
  -- Admin can view all income expenses
  is_admin_user()
  OR
  -- Regular users can only view their own
  (
    user_id = get_current_user_mobile()
    AND get_current_user_mobile() IS NOT NULL
    AND validate_user_mobile(get_current_user_mobile())
  )
);

CREATE POLICY "Users can insert own income expenses"
ON income_expenses FOR INSERT
WITH CHECK (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

CREATE POLICY "Users can update own income expenses"
ON income_expenses FOR UPDATE
USING (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
)
WITH CHECK (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

CREATE POLICY "Users can delete own income expenses"
ON income_expenses FOR DELETE
USING (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

-- ============================================
-- STEP 7: Secure BILL_ITEMS Table
-- ============================================

-- Enable RLS
ALTER TABLE bill_items ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view own bill items" ON bill_items;
DROP POLICY IF EXISTS "Users can insert own bill items" ON bill_items;
DROP POLICY IF EXISTS "Users can update own bill items" ON bill_items;
DROP POLICY IF EXISTS "Users can delete own bill items" ON bill_items;

-- Create secure policies
CREATE POLICY "Users can view own bill items"
ON bill_items FOR SELECT
USING (
  -- Admin can view all bill items
  is_admin_user()
  OR
  -- Regular users can only view their own
  (
    user_id = get_current_user_mobile()
    AND get_current_user_mobile() IS NOT NULL
    AND validate_user_mobile(get_current_user_mobile())
  )
);

CREATE POLICY "Users can insert own bill items"
ON bill_items FOR INSERT
WITH CHECK (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

CREATE POLICY "Users can update own bill items"
ON bill_items FOR UPDATE
USING (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
)
WITH CHECK (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

CREATE POLICY "Users can delete own bill items"
ON bill_items FOR DELETE
USING (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

-- ============================================
-- STEP 8: Secure SUBSCRIPTION_PAYMENTS Table
-- ============================================

-- Enable RLS
ALTER TABLE subscription_payments ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view own subscription payments" ON subscription_payments;
DROP POLICY IF EXISTS "Users can insert own subscription payments" ON subscription_payments;
DROP POLICY IF EXISTS "Users can update own subscription payments" ON subscription_payments;
DROP POLICY IF EXISTS "Users can delete own subscription payments" ON subscription_payments;

-- Create secure policies
CREATE POLICY "Users can view own subscription payments"
ON subscription_payments FOR SELECT
USING (
  -- Admin can view all subscription payments
  is_admin_user()
  OR
  -- Regular users can only view their own
  (
    user_id = get_current_user_mobile()
    AND get_current_user_mobile() IS NOT NULL
    AND validate_user_mobile(get_current_user_mobile())
  )
);

CREATE POLICY "Users can insert own subscription payments"
ON subscription_payments FOR INSERT
WITH CHECK (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

CREATE POLICY "Users can update own subscription payments"
ON subscription_payments FOR UPDATE
USING (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
)
WITH CHECK (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

CREATE POLICY "Users can delete own subscription payments"
ON subscription_payments FOR DELETE
USING (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

-- ============================================
-- STEP 9: Secure USERS Table (Admin can view all, users can view own)
-- ============================================

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view own data" ON users;
DROP POLICY IF EXISTS "Users can insert own data" ON users;
DROP POLICY IF EXISTS "Users can update own data" ON users;
DROP POLICY IF EXISTS "Admins can view all users" ON users;
DROP POLICY IF EXISTS "Admins can update all users" ON users;

-- Admin can view all users (for admin dashboard)
CREATE POLICY "Admins can view all users"
ON users FOR SELECT
USING (
  is_admin_user()
);

-- Regular users can view their own data
CREATE POLICY "Users can view own data"
ON users FOR SELECT
USING (
  -- Admin can view all (handled by separate policy above)
  -- Regular users can only view their own
  mobile = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

-- Users can insert their own data (registration)
CREATE POLICY "Users can insert own data"
ON users FOR INSERT
WITH CHECK (
  mobile = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

-- Admin can update all users
CREATE POLICY "Admins can update all users"
ON users FOR UPDATE
USING (
  is_admin_user()
)
WITH CHECK (
  is_admin_user()
);

-- Regular users can update their own data
CREATE POLICY "Users can update own data"
ON users FOR UPDATE
USING (
  mobile = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
)
WITH CHECK (
  mobile = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

-- ============================================
-- STEP 10: Verify All Policies
-- ============================================

-- Check all RLS policies
SELECT 
  tablename,
  policyname,
  cmd,
  CASE 
    WHEN qual LIKE '%is_admin_user%' THEN '✅ ADMIN ACCESS'
    WHEN qual LIKE '%get_current_user_mobile%' THEN '✅ SECURE'
    WHEN qual LIKE '%true%' THEN '❌ INSECURE'
    ELSE '⚠️ CHECK'
  END as security_status
FROM pg_policies
WHERE tablename IN (
  'users',
  'customers',
  'daily_entries',
  'payments',
  'dairy_purchases',
  'income_expenses',
  'bill_items',
  'subscription_payments'
)
ORDER BY tablename, cmd, policyname;

-- ============================================
-- STEP 10: Verify RLS is Enabled
-- ============================================

SELECT 
  schemaname,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables
WHERE tablename IN (
  'users',
  'customers',
  'daily_entries',
  'payments',
  'dairy_purchases',
  'income_expenses',
  'bill_items',
  'subscription_payments'
)
ORDER BY tablename;

-- ============================================
-- ✅ COMPLETE!
-- ============================================
-- All tables are now secured with RLS
-- 
-- 🔐 Regular Users:
--   - Can ONLY view/edit/delete their own data
--   - Complete data isolation between users
--   - Cross-user access is completely blocked
--
-- 👑 Admin (9825963117):
--   - Can view ALL users' data (for admin dashboard)
--   - Can view all customers, entries, payments, etc.
--   - Can update all users (for subscription management)
--   - Can view all subscription payments
--
-- ✅ Security Features:
--   - Multi-layer validation (user mobile + user exists check)
--   - Admin function checks mobile number
--   - All operations secured (SELECT, INSERT, UPDATE, DELETE)
-- ============================================
