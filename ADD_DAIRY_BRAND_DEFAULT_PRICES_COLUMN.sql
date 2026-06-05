-- Per-user default ₹/L for each dairy purchase brand (Income/Expense → Dairy Purchase)
-- Run in Supabase SQL Editor

ALTER TABLE users
ADD COLUMN IF NOT EXISTS dairy_brand_default_prices JSONB DEFAULT '{}'::jsonb;

COMMENT ON COLUMN users.dairy_brand_default_prices IS 'User default price per dairy brand, e.g. {"tabelethi":70,"cow":68}';
