-- Latest-payment-wins subscription model (run once in Supabase SQL Editor)
-- One state on users; subscription_payments = event ledger.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS subscription_source TEXT
    CHECK (
      subscription_source IS NULL
      OR subscription_source IN ('upi', 'google_play', 'apple')
    );

COMMENT ON COLUMN users.subscription_source IS
  'Channel of the payment that set the current subscription_expiry (audit only; app gates on expiry).';

ALTER TABLE subscription_payments
  ADD COLUMN IF NOT EXISTS period_start TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS period_end TIMESTAMPTZ;

COMMENT ON COLUMN subscription_payments.period_end IS
  'Subscription access end date granted by this payment event.';
