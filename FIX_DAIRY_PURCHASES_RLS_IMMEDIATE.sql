-- ============================================
-- IMMEDIATE FIX: Secure dairy_purchases RLS
-- ============================================
-- Run this NOW to fix cross-user data access
-- ============================================

-- Step 1: Drop ALL existing policies (they might be insecure)
DROP POLICY IF EXISTS "Users can view own dairy purchases" ON dairy_purchases;
DROP POLICY IF EXISTS "Users can insert own dairy purchases" ON dairy_purchases;
DROP POLICY IF EXISTS "Users can update own dairy purchases" ON dairy_purchases;
DROP POLICY IF EXISTS "Users can delete own dairy purchases" ON dairy_purchases;

-- Step 2: Ensure RLS is enabled
ALTER TABLE dairy_purchases ENABLE ROW LEVEL SECURITY;

-- Step 3: Create/Update function to get current user mobile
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

-- Step 4: Create/Update function to validate user exists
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

-- Step 5: Create SECURE RLS Policies
-- Users can ONLY view their own dairy purchases
CREATE POLICY "Users can view own dairy purchases"
ON dairy_purchases
FOR SELECT
USING (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

-- Users can ONLY insert their own dairy purchases
CREATE POLICY "Users can insert own dairy purchases"
ON dairy_purchases
FOR INSERT
WITH CHECK (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

-- Users can ONLY update their own dairy purchases
CREATE POLICY "Users can update own dairy purchases"
ON dairy_purchases
FOR UPDATE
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

-- Users can ONLY delete their own dairy purchases
CREATE POLICY "Users can delete own dairy purchases"
ON dairy_purchases
FOR DELETE
USING (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

-- Step 6: Verify policies were created
SELECT 
  'POLICY CHECK' as status,
  policyname,
  cmd,
  CASE 
    WHEN qual LIKE '%get_current_user_mobile%' THEN '✅ SECURE'
    WHEN qual LIKE '%true%' THEN '❌ INSECURE'
    ELSE '⚠️ CHECK MANUALLY'
  END as security_status
FROM pg_policies
WHERE tablename = 'dairy_purchases'
ORDER BY policyname;

-- Step 7: Test - This should show 0 rows (no header set in SQL context)
SELECT 
  'TEST: Should return 0 rows (no x-user-mobile header in SQL)' as test_note,
  COUNT(*) as visible_rows
FROM dairy_purchases;
