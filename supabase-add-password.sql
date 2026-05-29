-- Add password_hash column to users table
-- Run this in Supabase SQL Editor

ALTER TABLE users 
ADD COLUMN IF NOT EXISTS password_hash TEXT;

-- Add index for faster lookups (optional)
CREATE INDEX IF NOT EXISTS idx_users_mobile_password ON users(mobile, password_hash) WHERE password_hash IS NOT NULL;
