-- Cow + Buffalo milk per customer (run in Supabase SQL Editor)
-- SAFE: adds columns only, does not delete data

ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS milk_mode TEXT NOT NULL DEFAULT 'standard',
  ADD COLUMN IF NOT EXISTS cow_default_morning_ltr DECIMAL(10, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS cow_default_evening_ltr DECIMAL(10, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS cow_price_per_ltr DECIMAL(10, 2),
  ADD COLUMN IF NOT EXISTS buffalo_default_morning_ltr DECIMAL(10, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS buffalo_default_evening_ltr DECIMAL(10, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS buffalo_price_per_ltr DECIMAL(10, 2);

ALTER TABLE daily_entries
  ADD COLUMN IF NOT EXISTS cow_morning_ltr DECIMAL(10, 2),
  ADD COLUMN IF NOT EXISTS cow_evening_ltr DECIMAL(10, 2),
  ADD COLUMN IF NOT EXISTS buffalo_morning_ltr DECIMAL(10, 2),
  ADD COLUMN IF NOT EXISTS buffalo_evening_ltr DECIMAL(10, 2);

SELECT 'ADD_COW_BUFFALO_MILK_COLUMNS complete' AS status;
