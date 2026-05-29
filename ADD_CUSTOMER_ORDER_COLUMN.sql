-- Add order column to customers table
-- This stores the location/delivery route position number (1, 2, 3...)
-- When inserting at position N, all customers with order >= N will shift to order + 1

ALTER TABLE customers ADD COLUMN IF NOT EXISTS "order" INTEGER;

COMMENT ON COLUMN customers."order" IS 'Location order/number (1, 2, 3...) for delivery route sorting';
