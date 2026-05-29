-- Scheduled milk price change (e.g. ₹70 now, ₹72 from 1st of next month)
ALTER TABLE customers
ADD COLUMN IF NOT EXISTS scheduled_price_per_ltr DECIMAL(10, 2);

ALTER TABLE customers
ADD COLUMN IF NOT EXISTS scheduled_price_from DATE;
