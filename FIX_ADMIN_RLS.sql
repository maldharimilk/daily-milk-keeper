-- Fix RLS Policies for Admin Dashboard
-- Run this SQL in Supabase SQL Editor

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view own payments" ON users;
DROP POLICY IF EXISTS "Admins can view all users" ON users;
DROP POLICY IF EXISTS "Users can view all users" ON users;

CREATE POLICY "Admins can view all users" ON users
  FOR SELECT USING (
    (auth.jwt() ->> 'email') IN ('shyamjograna93@gmail.com', 'maldhari.in@gmail.com')
    OR
    auth.role() = 'authenticated'
  );

DROP POLICY IF EXISTS "Admins can update all users" ON users;
CREATE POLICY "Admins can update all users" ON users
  FOR UPDATE USING (
    (auth.jwt() ->> 'email') IN ('shyamjograna93@gmail.com', 'maldhari.in@gmail.com')
    OR
    auth.role() = 'authenticated'
  );

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view own payments" ON subscription_payments;
DROP POLICY IF EXISTS "Users can insert own payments" ON subscription_payments;
DROP POLICY IF EXISTS "Admins can update payments" ON subscription_payments;
DROP POLICY IF EXISTS "Admins can delete payments" ON subscription_payments;
DROP POLICY IF EXISTS "Admins can view all payments" ON subscription_payments;

CREATE POLICY "Admins can view all payments" ON subscription_payments
  FOR SELECT USING (
    (auth.jwt() ->> 'email') IN ('shyamjograna93@gmail.com', 'maldhari.in@gmail.com')
    OR
    auth.role() = 'authenticated'
  );

CREATE POLICY "Users can insert own payments" ON subscription_payments
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Admins can update payments" ON subscription_payments
  FOR UPDATE USING (
    (auth.jwt() ->> 'email') IN ('shyamjograna93@gmail.com', 'maldhari.in@gmail.com')
    OR
    auth.role() = 'authenticated'
  );

CREATE POLICY "Admins can delete payments" ON subscription_payments
  FOR DELETE USING (
    (auth.jwt() ->> 'email') IN ('shyamjograna93@gmail.com', 'maldhari.in@gmail.com')
    OR
    auth.role() = 'authenticated'
  );
