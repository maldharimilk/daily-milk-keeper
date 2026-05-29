-- ============================================
-- DIAGNOSTIC: Check customer data for user 9624068240
-- ============================================
-- This will help us understand what happened to the customer data
-- ============================================

-- Check if user exists
SELECT 
  id,
  mobile,
  name,
  created_at,
  updated_at
FROM users
WHERE mobile = '9624068240';

-- Check ALL customers for this user (including deleted)
SELECT 
  id,
  user_id,
  name,
  phone,
  address,
  deleted_at,
  created_at,
  CASE 
    WHEN deleted_at IS NOT NULL THEN 'DELETED (Soft Delete)'
    ELSE 'ACTIVE'
  END AS status
FROM customers
WHERE user_id = '9624068240'
ORDER BY created_at DESC;

-- Count customers by status
SELECT 
  CASE 
    WHEN deleted_at IS NOT NULL THEN 'DELETED'
    ELSE 'ACTIVE'
  END AS status,
  COUNT(*) as count
FROM customers
WHERE user_id = '9624068240'
GROUP BY 
  CASE 
    WHEN deleted_at IS NOT NULL THEN 'DELETED'
    ELSE 'ACTIVE'
  END;

-- Check if customers exist with different user_id format
SELECT 
  id,
  user_id,
  name,
  phone,
  deleted_at,
  created_at
FROM customers
WHERE user_id LIKE '%9624068240%'
   OR phone LIKE '%9624068240%'
ORDER BY created_at DESC;

-- Check daily entries for this user
SELECT 
  COUNT(*) as total_entries,
  MIN(date) as first_entry,
  MAX(date) as last_entry
FROM daily_entries
WHERE user_id = '9624068240';

-- Check payments for this user's customers
SELECT 
  COUNT(*) as total_payments,
  SUM(amount) as total_amount
FROM payments p
INNER JOIN customers c ON p.customer_id = c.id
WHERE c.user_id = '9624068240';
