-- Speed up daily entry / billing queries (run once in Supabase SQL Editor)
-- Required for billing RPC + monthly summary refresh at scale.

CREATE INDEX IF NOT EXISTS idx_daily_entries_user_date
  ON daily_entries (user_id, date);

CREATE INDEX IF NOT EXISTS idx_daily_entries_user_customer_date
  ON daily_entries (user_id, customer_id, date);

CREATE INDEX IF NOT EXISTS idx_daily_entries_customer_date
  ON daily_entries (customer_id, date);

CREATE INDEX IF NOT EXISTS idx_customers_user_id
  ON customers (user_id);

CREATE INDEX IF NOT EXISTS idx_payments_user_customer_date
  ON payments (user_id, customer_id, date);