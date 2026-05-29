-- ============================================
-- CHECK: Are Customers Actually in Database?
-- ============================================
-- This bypasses RLS to see if customers exist
-- Run this to verify if customers are being saved
-- ============================================

-- Check customers for user 9327383643 (bypassing RLS)
-- This will show ALL customers for this user, even if RLS blocks them
SET LOCAL role = 'postgres';  -- Temporarily bypass RLS

SELECT 
  id,
  name,
  user_id,
  phone,
  created_at,
  deleted_at
FROM customers
WHERE user_id = '9327383643'
ORDER BY created_at DESC
LIMIT 10;

RESET role;  -- Restore normal role

-- Check total count
SET LOCAL role = 'postgres';
SELECT 
  COUNT(*) as total_customers,
  COUNT(CASE WHEN deleted_at IS NULL THEN 1 END) as active_customers,
  COUNT(CASE WHEN deleted_at IS NOT NULL THEN 1 END) as deleted_customers
FROM customers
WHERE user_id = '9327383643';
RESET role;
