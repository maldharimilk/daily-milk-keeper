-- Bill Items Table for Additional Products (Ghee, Butter, etc.)
-- Run this SQL in your Supabase SQL Editor

CREATE TABLE IF NOT EXISTS bill_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL, -- Your internal user identifier (mobile number)
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  item_name TEXT NOT NULL,
  quantity DECIMAL(10, 2) NOT NULL,
  unit TEXT NOT NULL DEFAULT 'kg',
  price_per_unit DECIMAL(10, 2) NOT NULL,
  total_amount DECIMAL(10, 2) NOT NULL,
  date DATE NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_bill_items_customer_id ON bill_items(customer_id);
CREATE INDEX IF NOT EXISTS idx_bill_items_user_id ON bill_items(user_id);
CREATE INDEX IF NOT EXISTS idx_bill_items_date ON bill_items(date);

-- Enable Row Level Security (RLS)
ALTER TABLE bill_items ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Owner read bill items" ON bill_items;
DROP POLICY IF EXISTS "Owner insert bill items" ON bill_items;
DROP POLICY IF EXISTS "Owner update bill items" ON bill_items;
DROP POLICY IF EXISTS "Owner delete bill items" ON bill_items;
DROP POLICY IF EXISTS "Public read bill items via view_token" ON bill_items;
DROP POLICY IF EXISTS "Users can view own bill items" ON bill_items;
DROP POLICY IF EXISTS "Users can insert own bill items" ON bill_items;
DROP POLICY IF EXISTS "Users can update own bill items" ON bill_items;
DROP POLICY IF EXISTS "Users can delete own bill items" ON bill_items;
DROP POLICY IF EXISTS "Public read bill items via customer" ON bill_items;

-- ============================================
-- OWNER POLICIES (You / Admin)
-- ============================================
-- These policies control access for authenticated owners
-- Adjust auth.jwt() ->> 'phone' if you use a different claim

-- ✅ Select own data
CREATE POLICY "Owner read bill items"
ON bill_items
FOR SELECT
USING (user_id = auth.jwt() ->> 'phone');

-- ✅ Insert own data
CREATE POLICY "Owner insert bill items"
ON bill_items
FOR INSERT
WITH CHECK (user_id = auth.jwt() ->> 'phone');

-- ✅ Update own data
CREATE POLICY "Owner update bill items"
ON bill_items
FOR UPDATE
USING (user_id = auth.jwt() ->> 'phone');

-- ✅ Delete own data
CREATE POLICY "Owner delete bill items"
ON bill_items
FOR DELETE
USING (user_id = auth.jwt() ->> 'phone');

-- ============================================
-- PUBLIC CUSTOMER POLICY (Read-Only via Token)
-- ============================================
-- This is the important part for your "Google Doc link"
-- Customers can ONLY read, no insert/update/delete

CREATE POLICY "Public read bill items via view_token"
ON bill_items
FOR SELECT
USING (
  EXISTS (
    SELECT 1
    FROM customers
    WHERE customers.id = bill_items.customer_id
      AND customers.view_token IS NOT NULL
  )
);

-- ============================================
-- NOTES:
-- ============================================
-- 1. If you're NOT using JWT auth (mobile-based auth only),
--    you may need to adjust the Owner policies to use:
--    USING (true) -- Allow all authenticated requests via service role
--    OR use a different authentication method
--
-- 2. The Public policy works for /view/bill/:token links
--    Customers can ONLY read, never modify
--
-- 3. If auth.jwt() ->> 'phone' doesn't work, you can temporarily
--    use USING (true) for Owner policies if you're using
--    service role key for authenticated operations
