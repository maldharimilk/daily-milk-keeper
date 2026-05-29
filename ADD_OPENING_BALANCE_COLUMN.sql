-- Add opening_balance column to customers table
-- This stores "Baki Rakam" (remaining balance from old notebook) that gets included in total bill

ALTER TABLE customers ADD COLUMN IF NOT EXISTS opening_balance NUMERIC DEFAULT 0;

COMMENT ON COLUMN customers.opening_balance IS 'Baki Rakam - Remaining balance from old notebook, included in total bill calculations';
