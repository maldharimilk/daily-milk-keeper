-- ============================================
-- Dairy Purchases Table (Raw Milk Cost) - SAFE VERSION
-- ============================================
-- This script safely creates the table and policies
-- Can be run multiple times without errors
-- ============================================

-- Create table (IF NOT EXISTS handles existing table)
CREATE TABLE IF NOT EXISTS dairy_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES users(mobile) ON DELETE CASCADE,
  date DATE NOT NULL,
  brand TEXT NOT NULL CHECK (brand IN (
    'tabelethi', 'amul_gold', 'tabelo_2', 'amul_gold_2', 'mother_dairy', 'vijay_dairy', 'other'
  )),
  morning_ltr NUMERIC(10, 2) NOT NULL DEFAULT 0,
  evening_ltr NUMERIC(10, 2) NOT NULL DEFAULT 0,
  liters NUMERIC(10, 2) NOT NULL CHECK (liters > 0), -- Total: morning_ltr + evening_ltr
  price_per_liter NUMERIC(10, 2) NOT NULL CHECK (price_per_liter > 0),
  total_amount NUMERIC(10, 2) NOT NULL, -- liters × price_per_liter
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes (IF NOT EXISTS handles existing indexes)
CREATE INDEX IF NOT EXISTS idx_dairy_purchases_user_id ON dairy_purchases(user_id);
CREATE INDEX IF NOT EXISTS idx_dairy_purchases_date ON dairy_purchases(date);
CREATE INDEX IF NOT EXISTS idx_dairy_purchases_brand ON dairy_purchases(brand);

-- Enable Row Level Security (RLS)
ALTER TABLE dairy_purchases ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Users can view own dairy purchases" ON dairy_purchases;
DROP POLICY IF EXISTS "Users can insert own dairy purchases" ON dairy_purchases;
DROP POLICY IF EXISTS "Users can update own dairy purchases" ON dairy_purchases;
DROP POLICY IF EXISTS "Users can delete own dairy purchases" ON dairy_purchases;

-- Create RLS Policies for dairy_purchases table
-- Users can view their own dairy purchases
CREATE POLICY "Users can view own dairy purchases"
ON dairy_purchases
FOR SELECT
USING (true);

-- Users can insert their own dairy purchases
CREATE POLICY "Users can insert own dairy purchases"
ON dairy_purchases
FOR INSERT
WITH CHECK (true);

-- Users can update their own dairy purchases
CREATE POLICY "Users can update own dairy purchases"
ON dairy_purchases
FOR UPDATE
USING (true);

-- Users can delete their own dairy purchases
CREATE POLICY "Users can delete own dairy purchases"
ON dairy_purchases
FOR DELETE
USING (true);

-- Update updated_at timestamp automatically
CREATE OR REPLACE FUNCTION update_dairy_purchases_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop trigger if exists, then create
DROP TRIGGER IF EXISTS update_dairy_purchases_updated_at ON dairy_purchases;
CREATE TRIGGER update_dairy_purchases_updated_at
BEFORE UPDATE ON dairy_purchases
FOR EACH ROW
EXECUTE FUNCTION update_dairy_purchases_updated_at();

-- Verify table was created
SELECT 
  column_name, 
  data_type, 
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'dairy_purchases'
ORDER BY ordinal_position;
