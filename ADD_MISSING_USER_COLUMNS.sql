-- Add missing columns to users table
-- Run this in Supabase SQL Editor to add all required columns

-- Add email column (if not exists)
ALTER TABLE users ADD COLUMN IF NOT EXISTS email TEXT;

-- Add auth_provider column (if not exists)
ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_provider TEXT CHECK (auth_provider IN ('email', 'google', 'mobile'));

-- Add business_name column (if not exists)
ALTER TABLE users ADD COLUMN IF NOT EXISTS business_name TEXT;

-- Add upi_id column (if not exists)
ALTER TABLE users ADD COLUMN IF NOT EXISTS upi_id TEXT;

-- Add password_hash column (if not exists)
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;

-- Create index on email for faster lookups (if not exists)
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email) WHERE email IS NOT NULL;

-- Add comments for documentation
COMMENT ON COLUMN users.email IS 'Email address for email/Google auth users';
COMMENT ON COLUMN users.auth_provider IS 'Authentication method: email, google, or mobile';
COMMENT ON COLUMN users.business_name IS 'Custom business/farm name for PDF bills';
COMMENT ON COLUMN users.upi_id IS 'User UPI ID for payment QR codes in bills';
COMMENT ON COLUMN users.password_hash IS 'Hashed password/MPIN (for mobile OTP users only)';
