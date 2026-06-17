-- Store billing columns for Google Play / Apple IAP (run once in Supabase SQL Editor)

ALTER TABLE subscription_payments
  ADD COLUMN IF NOT EXISTS payment_channel TEXT
    CHECK (payment_channel IS NULL OR payment_channel IN ('upi', 'google_play', 'apple'));

ALTER TABLE subscription_payments
  ADD COLUMN IF NOT EXISTS store_product_id TEXT;

COMMENT ON COLUMN subscription_payments.payment_channel IS
  'upi = website manual UPI, google_play = Play Billing, apple = App Store IAP';

CREATE INDEX IF NOT EXISTS idx_subscription_payments_channel
  ON subscription_payments(payment_channel)
  WHERE payment_channel IS NOT NULL;
