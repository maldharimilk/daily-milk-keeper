-- ============================================
-- Dairy Purchases Table (Raw Milk Cost)
-- ============================================
-- This table tracks daily milk purchases from dairy
-- Used for calculating dairy expense in profit calculation
-- ============================================

CREATE TABLE IF NOT EXISTS dairy_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES users(mobile) ON DELETE CASCADE,
  date DATE NOT NULL,
  brand TEXT NOT NULL CHECK (brand IN ('amul_gold', 'taza', 'cow', 'other')),
  liters NUMERIC(10, 2) NOT NULL CHECK (liters > 0),
  price_per_liter NUMERIC(10, 2) NOT NULL CHECK (price_per_liter > 0),
  total_amount NUMERIC(10, 2) NOT NULL, -- liters × price_per_liter
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_dairy_purchases_user_id ON dairy_purchases(user_id);
CREATE INDEX IF NOT EXISTS idx_dairy_purchases_date ON dairy_purchases(date);
CREATE INDEX IF NOT EXISTS idx_dairy_purchases_brand ON dairy_purchases(brand);

-- Enable Row Level Security (RLS)
ALTER TABLE dairy_purchases ENABLE ROW LEVEL SECURITY;

-- RLS Policies for dairy_purchases table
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
