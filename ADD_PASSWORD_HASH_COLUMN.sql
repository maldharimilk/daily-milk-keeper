-- Add password_hash column to users table if it doesn't exist
-- This is required for PIN-based login

-- Step 1: Check if password_hash column exists
-- Run this first to see if the column already exists:
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'users' 
AND column_name = 'password_hash';

-- Step 2: Add password_hash column (if it doesn't exist)
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS password_hash TEXT;

-- Step 3: Create index for faster PIN lookups
CREATE INDEX IF NOT EXISTS idx_users_mobile_password 
ON users(mobile, password_hash) 
WHERE password_hash IS NOT NULL;

-- Step 4: Verify the column was added
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'users' 
AND column_name = 'password_hash';
