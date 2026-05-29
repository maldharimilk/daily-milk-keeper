-- ============================================
-- CHECK: Does User Exist in Users Table?
-- ============================================
-- Run this to verify a user exists before testing RLS
-- Replace '9327383643' with the actual user mobile number
-- ============================================

-- Check if user exists
SELECT 
  mobile,
  name,
  registered_at,
  created_at
FROM users
WHERE mobile = '9327383643';  -- Replace with actual mobile number

-- If this returns 0 rows, the user doesn't exist in the users table
-- This will cause validate_user_mobile() to fail, blocking RLS
