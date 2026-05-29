-- ============================================
-- DIAGNOSTIC: Check dairy_purchases RLS and data isolation
-- ============================================
-- Run this to see if RLS is working correctly
-- ============================================

-- 1. Check current RLS policies
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'dairy_purchases'
ORDER BY policyname;

-- 2. Check if get_current_user_mobile function exists
SELECT 
  proname as function_name,
  prosrc as function_body
FROM pg_proc
WHERE proname = 'get_current_user_mobile';

-- 3. Check if validate_user_mobile function exists
SELECT 
  proname as function_name,
  prosrc as function_body
FROM pg_proc
WHERE proname = 'validate_user_mobile';

-- 4. Check dairy purchases by user (to see data isolation)
SELECT 
  user_id,
  COUNT(*) as purchase_count,
  MIN(date) as first_purchase,
  MAX(date) as last_purchase,
  SUM(total_amount) as total_spent
FROM dairy_purchases
GROUP BY user_id
ORDER BY purchase_count DESC;

-- 5. Check specific users' data
SELECT 
  'User 9825963117' as user_check,
  COUNT(*) as purchase_count
FROM dairy_purchases
WHERE user_id = '9825963117';

SELECT 
  'User 9327383643' as user_check,
  COUNT(*) as purchase_count
FROM dairy_purchases
WHERE user_id = '9327383643';

-- 6. Check if RLS is enabled
SELECT 
  schemaname,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables
WHERE tablename = 'dairy_purchases';
