-- ============================================
-- SUPABASE SETUP: Add password_hash Column
-- ============================================
-- Copy and paste this entire code into Supabase SQL Editor
-- Then click "Run" to execute

-- Step 1: Add password_hash column (if it doesn't exist)
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS password_hash TEXT;

-- Step 2: Create index for faster PIN lookups
CREATE INDEX IF NOT EXISTS idx_users_mobile_password 
ON users(mobile, password_hash) 
WHERE password_hash IS NOT NULL;

-- Step 3: Verify the column was added successfully
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'users' 
AND column_name = 'password_hash';

-- ✅ If you see a row with password_hash, the setup is complete!
