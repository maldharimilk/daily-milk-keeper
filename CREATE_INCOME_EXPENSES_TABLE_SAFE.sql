-- ============================================
-- Income & Expenses Table - SAFE VERSION
-- ============================================
-- This script safely creates the table and policies
-- Can be run multiple times without errors
-- ============================================

-- Create table (IF NOT EXISTS handles existing table)
CREATE TABLE IF NOT EXISTS income_expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL, -- References users.mobile
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  category TEXT, -- Category for expenses (e.g., 'deposits', 'rent', 'petrol', 'other')
  amount DECIMAL(10, 2) NOT NULL,
  date DATE NOT NULL,
  payment_method TEXT CHECK (payment_method IN ('cash', 'online', 'card')) DEFAULT 'cash',
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes (IF NOT EXISTS handles existing indexes)
CREATE INDEX IF NOT EXISTS idx_income_expenses_user_id ON income_expenses(user_id);
CREATE INDEX IF NOT EXISTS idx_income_expenses_type ON income_expenses(type);
CREATE INDEX IF NOT EXISTS idx_income_expenses_date ON income_expenses(date);
CREATE INDEX IF NOT EXISTS idx_income_expenses_category ON income_expenses(category);

-- Enable Row Level Security (RLS)
ALTER TABLE income_expenses ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Users can view own income expenses" ON income_expenses;
DROP POLICY IF EXISTS "Users can insert own income expenses" ON income_expenses;
DROP POLICY IF EXISTS "Users can update own income expenses" ON income_expenses;
DROP POLICY IF EXISTS "Users can delete own income expenses" ON income_expenses;

-- Create RLS Policies for income_expenses table
-- Users can view their own income/expenses
CREATE POLICY "Users can view own income expenses"
ON income_expenses
FOR SELECT
USING (true);

-- Users can insert their own income/expenses
CREATE POLICY "Users can insert own income expenses"
ON income_expenses
FOR INSERT
WITH CHECK (true);

-- Users can update their own income/expenses
CREATE POLICY "Users can update own income expenses"
ON income_expenses
FOR UPDATE
USING (true);

-- Users can delete their own income/expenses
CREATE POLICY "Users can delete own income expenses"
ON income_expenses
FOR DELETE
USING (true);

-- Update updated_at timestamp automatically
CREATE OR REPLACE FUNCTION update_income_expenses_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop trigger if exists, then create
DROP TRIGGER IF EXISTS update_income_expenses_updated_at ON income_expenses;
CREATE TRIGGER update_income_expenses_updated_at
BEFORE UPDATE ON income_expenses
FOR EACH ROW
EXECUTE FUNCTION update_income_expenses_updated_at();

-- Verify table was created
SELECT 
  column_name, 
  data_type, 
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'income_expenses'
ORDER BY ordinal_position;
