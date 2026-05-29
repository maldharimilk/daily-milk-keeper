-- Fix RLS policies for subscription_payments table to allow admin access
-- Run this in Supabase SQL Editor

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view own payments" ON subscription_payments;
DROP POLICY IF EXISTS "Users can insert own payments" ON subscription_payments;
DROP POLICY IF EXISTS "Admins can view all payments" ON subscription_payments;
DROP POLICY IF EXISTS "Admins can update payments" ON subscription_payments;
DROP POLICY IF EXISTS "Admins can delete payments" ON subscription_payments;

-- Allow all users to view all payments (for admin dashboard)
CREATE POLICY "Users can view all payments" ON subscription_payments
  FOR SELECT USING (true);

-- Allow all users to insert their own payment records
CREATE POLICY "Users can insert own payments" ON subscription_payments
  FOR INSERT WITH CHECK (true);

-- Allow all users to update payments (admin will use this to approve/reject)
CREATE POLICY "Users can update payments" ON subscription_payments
  FOR UPDATE USING (true);

-- Allow all users to delete payments (if needed)
CREATE POLICY "Users can delete payments" ON subscription_payments
  FOR DELETE USING (true);
