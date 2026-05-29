-- ============================================
-- CHECK: Are RLS Policies Set for Customers?
-- ============================================
-- Copy and paste this ENTIRE query into Supabase SQL Editor
-- ============================================

-- Check existing RLS policies for customers table
SELECT 
  policyname,
  cmd as "Command",
  CASE 
    WHEN qual IS NOT NULL THEN 'Has USING clause'
    ELSE 'No USING clause'
  END as "Using Clause",
  CASE 
    WHEN with_check IS NOT NULL THEN 'Has WITH CHECK clause'
    ELSE 'No WITH CHECK clause'
  END as "With Check Clause"
FROM pg_policies 
WHERE schemaname = 'public'
  AND tablename = 'customers'
ORDER BY policyname;
