-- Add delivery access token column to users table
-- This allows generating temporary access links for delivery boys/helpers
-- They can only add daily entries, no access to bills, payments, or customer details

ALTER TABLE users ADD COLUMN IF NOT EXISTS delivery_access_token TEXT UNIQUE;

COMMENT ON COLUMN users.delivery_access_token IS 'Unique token for delivery boy/helper access - allows only daily entry updates, no bills/payments access';
