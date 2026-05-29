-- Add vacation mode column to customers table
-- This allows marking customers as on vacation, which will default their daily entries to 0

ALTER TABLE customers ADD COLUMN IF NOT EXISTS is_on_vacation BOOLEAN DEFAULT FALSE;

COMMENT ON COLUMN customers.is_on_vacation IS 'When true, customer is on vacation and daily entries should default to 0';
