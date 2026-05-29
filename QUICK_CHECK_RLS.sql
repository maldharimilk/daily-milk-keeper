-- ============================================
-- QUICK CHECK: Is RLS Enabled for Customers?
-- ============================================
-- Copy and paste this ENTIRE query into Supabase SQL Editor
-- ============================================

-- Check if RLS is enabled for customers table
SELECT 
  tablename,
  rowsecurity as "RLS Enabled"
FROM pg_tables 
WHERE schemaname = 'public' 
  AND tablename = 'customers';
