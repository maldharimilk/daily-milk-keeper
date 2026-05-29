-- ============================================
-- TEST: Are RLS Helper Functions Working?
-- ============================================
-- Run this to test if RLS functions can read headers
-- ============================================

-- Test 1: Check if get_current_user_mobile() function exists and works
-- Note: This will return NULL when run directly (no header in SQL Editor)
-- But it should work when called from the app
SELECT get_current_user_mobile() as current_user_mobile;

-- Test 2: Check if validate_user_mobile() function works
SELECT validate_user_mobile('9327383643') as user_exists;
-- Should return: true (if user exists) or false (if user doesn't exist)

-- Test 3: Check if is_admin_user() function works
SELECT is_admin_user() as is_admin;
-- Should return: false (when run from SQL Editor, no header)

-- Test 4: Check if user exists in users table
SELECT 
  mobile,
  name,
  registered_at,
  CASE 
    WHEN mobile = '9327383643' THEN '✅ User exists'
    ELSE '❌ User not found'
  END as status
FROM users
WHERE mobile = '9327383643';

-- Test 5: Try to query customers directly (bypassing RLS)
-- This will show ALL customers (admin view)
-- If RLS is working, regular users won't see this
SET LOCAL role = 'postgres';  -- Temporarily bypass RLS
SELECT 
  id,
  name,
  user_id,
  created_at
FROM customers
WHERE user_id = '9327383643'
LIMIT 5;
RESET role;  -- Restore normal role
