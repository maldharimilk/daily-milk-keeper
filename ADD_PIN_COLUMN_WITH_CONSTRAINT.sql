-- ============================================
-- Add PIN Column with 4-6 Digit Constraint
-- ============================================
-- This SQL ensures the users table has both:
-- 1. password_hash (used by app for hashed PIN storage)
-- 2. pin (optional plain text, with validation constraint)
-- ============================================

-- Step 1: Ensure password_hash column exists (REQUIRED - app uses this)
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS password_hash TEXT;

COMMENT ON COLUMN users.password_hash IS 'Hashed PIN/Password (SHA-256) - Used by app for login';

-- Step 2: Add plain text PIN column (OPTIONAL - for validation/backup)
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS pin TEXT;

COMMENT ON COLUMN users.pin IS '4-6 digit MPIN (plain text) - Optional backup, can be removed if not needed';

-- Step 3: Add constraint to enforce 4-6 digit numeric PIN format
-- This prevents invalid PINs even if frontend validation fails
DO $$
BEGIN
  -- Drop existing constraint if it exists
  IF EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'pin_length_check'
  ) THEN
    ALTER TABLE users DROP CONSTRAINT pin_length_check;
  END IF;
  
  -- Add new constraint (only applies when pin is NOT NULL)
  ALTER TABLE users 
  ADD CONSTRAINT pin_length_check 
  CHECK (
    pin IS NULL OR pin ~ '^[0-9]{4,6}$'
  );
END $$;

-- Step 4: Create index for faster PIN lookups (optional, improves performance)
CREATE INDEX IF NOT EXISTS idx_users_mobile_password 
ON users(mobile, password_hash) 
WHERE password_hash IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_users_mobile_pin 
ON users(mobile, pin) 
WHERE pin IS NOT NULL;

-- Step 5: Verify columns were added
SELECT 
  column_name, 
  data_type, 
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'users' 
  AND column_name IN ('pin', 'password_hash')
ORDER BY column_name;

-- ============================================
-- OPTIONAL: Set PIN for existing users
-- ============================================
-- Uncomment and update the mobile number if you need to set a PIN:
--
-- UPDATE users
-- SET pin = '1234'  -- Replace with your actual PIN
-- WHERE mobile = 'YOUR_MOBILE_NUMBER';
--
-- Note: The app uses password_hash for authentication, not pin.
-- The pin column is optional and can be used for validation/backup.
