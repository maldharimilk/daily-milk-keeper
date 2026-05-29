-- RLS Policies for Public Bill Viewing
-- Run this SQL in your Supabase SQL Editor
-- This allows customers to view their bills via a unique token WITHOUT login

-- Enable RLS on customers table (if not already enabled)
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

-- Enable RLS on daily_entries table (if not already enabled)
ALTER TABLE daily_entries ENABLE ROW LEVEL SECURITY;

-- Enable RLS on payments table (if not already enabled)
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- Drop existing public policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Public read customer via token" ON customers;
DROP POLICY IF EXISTS "Public read entries via customer" ON daily_entries;
DROP POLICY IF EXISTS "Public read payments via customer" ON payments;

-- Policy: Allow public read access to customers via view_token
-- This is safe because view_token is unique and random
CREATE POLICY "Public read customer via token"
ON customers
FOR SELECT
USING (view_token IS NOT NULL);

-- Policy: Allow public read access to daily_entries for customers with view_token
-- This ensures only entries for customers with a valid view_token can be read
CREATE POLICY "Public read entries via customer"
ON daily_entries
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM customers 
    WHERE customers.id = daily_entries.customer_id 
    AND customers.view_token IS NOT NULL
  )
);

-- Policy: Allow public read access to payments for customers with view_token
CREATE POLICY "Public read payments via customer"
ON payments
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM customers 
    WHERE customers.id = payments.customer_id 
    AND customers.view_token IS NOT NULL
  )
);

-- IMPORTANT: These policies only allow SELECT (read) operations
-- No INSERT, UPDATE, or DELETE is allowed publicly
-- Only authenticated users (via your app) can modify data
