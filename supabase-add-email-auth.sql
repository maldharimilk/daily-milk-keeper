-- Add email and auth_provider columns to users table
-- Run this SQL in your Supabase SQL Editor

-- Add email column
ALTER TABLE users ADD COLUMN IF NOT EXISTS email TEXT;

-- Add auth_provider column
ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_provider TEXT CHECK (auth_provider IN ('email', 'google', 'mobile'));

-- Create index on email for faster lookups
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email) WHERE email IS NOT NULL;

-- Add unique constraint on email (optional, if you want unique emails)
-- ALTER TABLE users ADD CONSTRAINT users_email_unique UNIQUE (email);
