-- Fix: Check and add password_hash column if missing
-- Run this if you're getting "PIN not set" error

-- Step 1: Ensure password_hash column exists
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;

-- Step 2: Check which users have missing password_hash
SELECT 
  mobile, 
  name, 
  password_hash,
  CASE 
    WHEN password_hash IS NULL THEN 'PIN NOT SET - Use Forgot PIN to set it'
    ELSE 'PIN SET'
  END as status
FROM users
ORDER BY registered_at DESC;

-- Step 3: If you see users with password_hash = NULL, they need to:
-- Option A: Use "Forgot PIN" feature to reset their PIN
-- Option B: Delete the user and register again
-- Option C: Manually set a password_hash (NOT RECOMMENDED - use reset PIN instead)

-- Step 4: Create index for faster PIN lookups (if not exists)
CREATE INDEX IF NOT EXISTS idx_users_mobile_password 
ON users(mobile, password_hash) 
WHERE password_hash IS NOT NULL;

-- ✅ After running this, users with missing password_hash need to use "Forgot PIN" to set their PIN
