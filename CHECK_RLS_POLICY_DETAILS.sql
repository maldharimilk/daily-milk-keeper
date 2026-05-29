-- ============================================
-- CHECK: Detailed RLS Policy Information
-- ============================================
-- This shows exactly what the RLS policies are checking
-- ============================================

-- Check all policies for customers table with full details
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd as "Command (SELECT/INSERT/UPDATE/DELETE)",
  qual as "USING clause (for SELECT/UPDATE/DELETE)",
  with_check as "WITH CHECK clause (for INSERT/UPDATE)"
FROM pg_policies 
WHERE schemaname = 'public'
  AND tablename = 'customers'
ORDER BY cmd, policyname;

-- Check if RLS is enabled
SELECT 
  tablename,
  rowsecurity as "RLS Enabled"
FROM pg_tables 
WHERE schemaname = 'public' 
  AND tablename = 'customers';

-- Check function definitions
SELECT 
  routine_name,
  routine_definition
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name IN ('get_current_user_mobile', 'validate_user_mobile', 'is_admin_user')
ORDER BY routine_name;
