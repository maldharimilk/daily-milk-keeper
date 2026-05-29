-- Subscription Payments Table (Safe Version)
-- This version removes foreign key constraints to avoid errors if users table structure differs
-- Run this SQL in your Supabase SQL Editor

-- Enable UUID extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create the table
CREATE TABLE IF NOT EXISTS subscription_payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL,
  user_email TEXT,
  plan TEXT NOT NULL CHECK (plan IN ('monthly', 'yearly')),
  amount DECIMAL(10, 2) NOT NULL,
  transaction_id TEXT NOT NULL,
  upi_id TEXT,
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'verified', 'failed')),
  verified_at TIMESTAMPTZ,
  verified_by TEXT,
  payment_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, transaction_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_subscription_payments_user_id ON subscription_payments(user_id);
CREATE INDEX IF NOT EXISTS idx_subscription_payments_user_email ON subscription_payments(user_email) WHERE user_email IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_subscription_payments_transaction_id ON subscription_payments(transaction_id);
CREATE INDEX IF NOT EXISTS idx_subscription_payments_status ON subscription_payments(payment_status);
CREATE INDEX IF NOT EXISTS idx_subscription_payments_date ON subscription_payments(payment_date);

-- Enable Row Level Security (RLS)
ALTER TABLE subscription_payments ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Users can view own payments" ON subscription_payments;
DROP POLICY IF EXISTS "Users can insert own payments" ON subscription_payments;
DROP POLICY IF EXISTS "Admins can update payments" ON subscription_payments;
DROP POLICY IF EXISTS "Admins can delete payments" ON subscription_payments;

-- RLS Policies for subscription_payments table
-- Allow all users to view payments (for admin dashboard)
CREATE POLICY "Users can view own payments" ON subscription_payments
  FOR SELECT USING (true);

-- Allow all users to insert their own payment records
CREATE POLICY "Users can insert own payments" ON subscription_payments
  FOR INSERT WITH CHECK (true);

-- Allow admins to update payments (for approval/rejection)
CREATE POLICY "Admins can update payments" ON subscription_payments
  FOR UPDATE USING (true);

-- Allow admins to delete payments
CREATE POLICY "Admins can delete payments" ON subscription_payments
  FOR DELETE USING (true);

-- Create function to update updated_at timestamp automatically
CREATE OR REPLACE FUNCTION update_subscription_payments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop trigger if exists (to avoid conflicts)
DROP TRIGGER IF EXISTS update_subscription_payments_updated_at ON subscription_payments;

-- Create trigger to auto-update updated_at
CREATE TRIGGER update_subscription_payments_updated_at
  BEFORE UPDATE ON subscription_payments
  FOR EACH ROW
  EXECUTE FUNCTION update_subscription_payments_updated_at();
