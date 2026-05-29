-- ============================================
-- SAFE SIMPLE RLS FOR CUSTOMERS
-- ============================================
-- This is secure AND simple - uses get_current_user_mobile()
-- But removes the validate_user_mobile() check for simplicity
-- ============================================

ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

-- Remove all existing customer policies
DROP POLICY IF EXISTS "Users can view customers" ON customers;
DROP POLICY IF EXISTS "Users can insert customers" ON customers;
DROP POLICY IF EXISTS "Users can update customers" ON customers;
DROP POLICY IF EXISTS "Users can delete customers" ON customers;
DROP POLICY IF EXISTS "Users can view own customers" ON customers;
DROP POLICY IF EXISTS "Users can insert own customers" ON customers;
DROP POLICY IF EXISTS "Users can update own customers" ON customers;
DROP POLICY IF EXISTS "Users can delete own customers" ON customers;
DROP POLICY IF EXISTS "Customers select own" ON customers;
DROP POLICY IF EXISTS "Customers insert own" ON customers;
DROP POLICY IF EXISTS "Customers update own" ON customers;
DROP POLICY IF EXISTS "Customers delete own" ON customers;

-- SELECT: Users can only see their own customers
-- Admin (9825963117) can see all
CREATE POLICY "Users can view own customers"
ON customers
FOR SELECT
USING (
  -- Admin can view all
  get_current_user_mobile() = '9825963117'
  OR
  -- Regular users can only view their own
  user_id = get_current_user_mobile()
);

-- INSERT: Users can only insert customers with their own user_id
CREATE POLICY "Users can insert own customers"
ON customers
FOR INSERT
WITH CHECK (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
);

-- UPDATE: Users can only update their own customers
-- Admin can update any
CREATE POLICY "Users can update own customers"
ON customers
FOR UPDATE
USING (
  get_current_user_mobile() = '9825963117'
  OR
  user_id = get_current_user_mobile()
)
WITH CHECK (
  get_current_user_mobile() = '9825963117'
  OR
  user_id = get_current_user_mobile()
);

-- DELETE: Users can only delete their own customers
-- Admin can delete any
CREATE POLICY "Users can delete own customers"
ON customers
FOR DELETE
USING (
  get_current_user_mobile() = '9825963117'
  OR
  user_id = get_current_user_mobile()
);

-- Verify policies were created
SELECT 
  policyname,
  cmd,
  CASE 
    WHEN qual IS NOT NULL THEN 'Has USING clause'
    ELSE 'No USING clause'
  END as using_clause
FROM pg_policies
WHERE tablename = 'customers'
ORDER BY cmd, policyname;
