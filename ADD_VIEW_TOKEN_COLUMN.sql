-- Add view_token column to customers table for public bill viewing
-- Run this SQL in your Supabase SQL Editor

-- Add view_token column (unique, nullable initially)
ALTER TABLE customers 
ADD COLUMN IF NOT EXISTS view_token TEXT UNIQUE;

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_customers_view_token ON customers(view_token) WHERE view_token IS NOT NULL;

-- Generate view_token for existing customers (if they don't have one)
-- This uses a simple UUID-based token
UPDATE customers 
SET view_token = gen_random_uuid()::text
WHERE view_token IS NULL;

-- Note: For new customers, the view_token will be generated in the application code
-- when a customer is created.
--
-- Revoke a leaked link (old links stop working):
--   UPDATE customers SET view_token = gen_random_uuid()::text WHERE id = '<customer-id>';
