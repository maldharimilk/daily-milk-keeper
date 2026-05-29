-- ============================================
-- COMPREHENSIVE DATA CHECK - Verify All Data Exists
-- ============================================
-- Run this in Supabase SQL Editor to check if your data is still there
-- ============================================

-- 1. Check all users
SELECT 
  'USERS' as table_name,
  COUNT(*) as total_count,
  COUNT(DISTINCT mobile) as unique_users
FROM users;

-- 2. Check customers by user
SELECT 
  'CUSTOMERS BY USER' as report_type,
  user_id,
  COUNT(*) as customer_count,
  COUNT(CASE WHEN deleted_at IS NULL THEN 1 END) as active_customers,
  COUNT(CASE WHEN deleted_at IS NOT NULL THEN 1 END) as deleted_customers
FROM customers
GROUP BY user_id
ORDER BY customer_count DESC;

-- 3. Check daily entries by user
SELECT 
  'DAILY ENTRIES BY USER' as report_type,
  user_id,
  COUNT(*) as entry_count,
  MIN(date) as first_entry_date,
  MAX(date) as last_entry_date
FROM daily_entries
GROUP BY user_id
ORDER BY entry_count DESC;

-- 4. Check payments by user
SELECT 
  'PAYMENTS BY USER' as report_type,
  user_id,
  COUNT(*) as payment_count,
  SUM(amount) as total_amount,
  MIN(date) as first_payment_date,
  MAX(date) as last_payment_date
FROM payments
GROUP BY user_id
ORDER BY payment_count DESC;

-- 5. Check dairy purchases by user
SELECT 
  'DAIRY PURCHASES BY USER' as report_type,
  user_id,
  COUNT(*) as purchase_count,
  SUM(total_amount) as total_spent,
  MIN(date) as first_purchase_date,
  MAX(date) as last_purchase_date
FROM dairy_purchases
GROUP BY user_id
ORDER BY purchase_count DESC;

-- 6. Check income expenses by user
SELECT 
  'INCOME EXPENSES BY USER' as report_type,
  user_id,
  COUNT(*) as expense_count,
  SUM(amount) as total_amount,
  MIN(date) as first_expense_date,
  MAX(date) as last_expense_date
FROM income_expenses
GROUP BY user_id
ORDER BY expense_count DESC;

-- 7. Check subscription payments
SELECT 
  'SUBSCRIPTION PAYMENTS' as report_type,
  user_id,
  COUNT(*) as payment_count,
  SUM(amount) as total_amount,
  MIN(created_at) as first_payment,
  MAX(created_at) as last_payment
FROM subscription_payments
GROUP BY user_id
ORDER BY payment_count DESC;

-- 8. Check specific user (replace 'YOUR_MOBILE' with actual mobile)
-- Example: Check user 9624068240
SELECT 
  'USER DETAIL: 9624068240' as report_type,
  u.mobile,
  u.name,
  u.subscription_status,
  (SELECT COUNT(*) FROM customers WHERE user_id = u.mobile) as customer_count,
  (SELECT COUNT(*) FROM daily_entries WHERE user_id = u.mobile) as entry_count,
  (SELECT COUNT(*) FROM payments WHERE user_id = u.mobile) as payment_count,
  (SELECT COUNT(*) FROM dairy_purchases WHERE user_id = u.mobile) as dairy_purchase_count
FROM users u
WHERE u.mobile = '9624068240';

-- 9. Check admin user (if exists)
SELECT 
  'ADMIN USER CHECK' as report_type,
  u.mobile,
  u.name,
  u.subscription_status,
  (SELECT COUNT(*) FROM subscription_payments WHERE user_id = u.mobile) as subscription_payment_count
FROM users u
WHERE u.mobile IN ('9825963117', 'shyamjograna93@gmail.com', 'maldhari.in@gmail.com')
   OR u.email IN ('shyamjograna93@gmail.com', 'maldhari.in@gmail.com');

-- 10. Check RLS policies (verify they're not blocking)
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
WHERE tablename IN ('customers', 'daily_entries', 'payments', 'dairy_purchases', 'income_expenses', 'users')
ORDER BY tablename, policyname;

-- 11. Check if any tables are empty (should return 0 rows if all have data)
SELECT 
  'customers' as table_name,
  COUNT(*) as row_count
FROM customers
WHERE COUNT(*) = 0
UNION ALL
SELECT 
  'daily_entries' as table_name,
  COUNT(*) as row_count
FROM daily_entries
WHERE COUNT(*) = 0
UNION ALL
SELECT 
  'payments' as table_name,
  COUNT(*) as row_count
FROM payments
WHERE COUNT(*) = 0;

-- 12. Summary - Total data across all tables
SELECT 
  'SUMMARY' as report_type,
  (SELECT COUNT(*) FROM users) as total_users,
  (SELECT COUNT(*) FROM customers) as total_customers,
  (SELECT COUNT(*) FROM daily_entries) as total_entries,
  (SELECT COUNT(*) FROM payments) as total_payments,
  (SELECT COUNT(*) FROM dairy_purchases) as total_dairy_purchases,
  (SELECT COUNT(*) FROM income_expenses) as total_income_expenses,
  (SELECT COUNT(*) FROM subscription_payments) as total_subscription_payments;
