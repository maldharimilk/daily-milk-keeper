DROP POLICY IF EXISTS "Users can view own payments" ON subscription_payments;
DROP POLICY IF EXISTS "Users can insert own payments" ON subscription_payments;
DROP POLICY IF EXISTS "Admins can view all payments" ON subscription_payments;
DROP POLICY IF EXISTS "Admins can update payments" ON subscription_payments;
DROP POLICY IF EXISTS "Admins can delete payments" ON subscription_payments;
DROP POLICY IF EXISTS "Users can update payments" ON subscription_payments;
DROP POLICY IF EXISTS "Users can delete payments" ON subscription_payments;

CREATE POLICY "Users can view all payments" ON subscription_payments
  FOR SELECT USING (true);

CREATE POLICY "Users can insert own payments" ON subscription_payments
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can update payments" ON subscription_payments
  FOR UPDATE USING (true);

CREATE POLICY "Users can delete payments" ON subscription_payments
  FOR DELETE USING (true);
