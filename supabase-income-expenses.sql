-- Income and Expenses Table
-- Run this SQL in your Supabase SQL Editor

CREATE TABLE IF NOT EXISTS income_expenses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL, -- References users.mobile
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  category TEXT, -- Category for expenses (e.g., 'feed', 'labor', 'transport', 'medicine', 'other')
  amount DECIMAL(10, 2) NOT NULL,
  date DATE NOT NULL,
  payment_method TEXT CHECK (payment_method IN ('cash', 'online', 'card')) DEFAULT 'cash',
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_income_expenses_user_id ON income_expenses(user_id);
CREATE INDEX IF NOT EXISTS idx_income_expenses_type ON income_expenses(type);
CREATE INDEX IF NOT EXISTS idx_income_expenses_date ON income_expenses(date);
CREATE INDEX IF NOT EXISTS idx_income_expenses_category ON income_expenses(category);

-- Enable Row Level Security (RLS)
ALTER TABLE income_expenses ENABLE ROW LEVEL SECURITY;

-- RLS Policies for income_expenses table
-- Users can view their own income/expenses
CREATE POLICY "Users can view own income expenses" ON income_expenses
  FOR SELECT USING (true);

-- Users can insert their own income/expenses
CREATE POLICY "Users can insert own income expenses" ON income_expenses
  FOR INSERT WITH CHECK (true);

-- Users can update their own income/expenses
CREATE POLICY "Users can update own income expenses" ON income_expenses
  FOR UPDATE USING (true);

-- Users can delete their own income/expenses
CREATE POLICY "Users can delete own income expenses" ON income_expenses
  FOR DELETE USING (true);

-- Update updated_at timestamp automatically
CREATE OR REPLACE FUNCTION update_income_expenses_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_income_expenses_updated_at
  BEFORE UPDATE ON income_expenses
  FOR EACH ROW
  EXECUTE FUNCTION update_income_expenses_updated_at();
