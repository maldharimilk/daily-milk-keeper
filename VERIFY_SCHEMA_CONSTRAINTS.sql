-- Run in Supabase SQL Editor — confirms indexes, FKs, and unique daily entry rules.
-- Safe to run anytime (read-only checks).

-- =============================================================================
-- 1. INDEXES (should exist after ADD_PERFORMANCE_INDEXES.sql)
-- =============================================================================
SELECT
  schemaname,
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN ('daily_entries', 'customers', 'payments', 'bill_items')
ORDER BY tablename, indexname;

-- =============================================================================
-- 2. FOREIGN KEYS on daily_entries, customers, payments
-- =============================================================================
SELECT
  tc.table_name,
  tc.constraint_name,
  pg_get_constraintdef(c.oid) AS definition
FROM information_schema.table_constraints tc
JOIN pg_constraint c ON c.conname = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'public'
  AND tc.table_name IN ('customers', 'daily_entries', 'payments', 'bill_items')
ORDER BY tc.table_name, tc.constraint_name;

-- =============================================================================
-- 3. UNIQUE constraint on daily_entries (user_id + customer_id + date)
-- =============================================================================
SELECT
  conname AS constraint_name,
  pg_get_constraintdef(oid) AS definition
FROM pg_constraint
WHERE conrelid = 'public.daily_entries'::regclass
  AND contype = 'u';

-- =============================================================================
-- 4. DUPLICATE daily rows (should return ZERO rows)
-- =============================================================================
SELECT
  user_id,
  customer_id,
  date,
  COUNT(*) AS row_count
FROM daily_entries
GROUP BY user_id, customer_id, date
HAVING COUNT(*) > 1
ORDER BY row_count DESC
LIMIT 50;

-- =============================================================================
-- 5. ORPHAN entries (customer_id not in customers) — should be ZERO
-- =============================================================================
SELECT e.id, e.user_id, e.customer_id, e.date
FROM daily_entries e
LEFT JOIN customers c ON c.id = e.customer_id
WHERE c.id IS NULL
LIMIT 50;

-- =============================================================================
-- 6. ORPHAN customers (user_id not in users.mobile) — should be ZERO
-- =============================================================================
SELECT c.id, c.user_id, c.name
FROM customers c
LEFT JOIN users u ON u.mobile = c.user_id
WHERE u.mobile IS NULL
LIMIT 50;

-- =============================================================================
-- 7. REQUIRED INDEXES for billing (run ADD_PERFORMANCE_INDEXES.sql if missing)
-- =============================================================================
SELECT tablename, indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN ('daily_entries', 'payments')
  AND indexname LIKE 'idx_%'
ORDER BY tablename, indexname;
