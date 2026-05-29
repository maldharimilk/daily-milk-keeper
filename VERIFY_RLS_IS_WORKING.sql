-- ============================================
-- VERIFY RLS IS WORKING FOR CUSTOMERS TABLE
-- ============================================
-- Run this in Supabase SQL Editor to check if RLS is properly configured
-- ============================================

-- Check if RLS is enabled
SELECT 
  schemaname,
  tablename,
  rowsecurity as "RLS Enabled"
FROM pg_tables 
WHERE tablename = 'customers';

-- Check existing RLS policies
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
WHERE tablename = 'customers';

-- Check if helper functions exist
SELECT 
  routine_name,
  routine_type
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name IN ('get_current_user_mobile', 'validate_user_mobile', 'is_admin_user');

-- Test: Check customers for a specific user (replace with actual mobile number)
-- This should only return customers for that user if RLS is working
SELECT 
  id,
  name,
  user_id,
  created_at
FROM customers
WHERE user_id = '9327383643'  -- Replace with the user's mobile number
ORDER BY created_at DESC
LIMIT 10;

-- Check: Count customers per user (admin can see all)
SELECT 
  user_id,
  COUNT(*) as customer_count
FROM customers
GROUP BY user_id
ORDER BY customer_count DESC;
