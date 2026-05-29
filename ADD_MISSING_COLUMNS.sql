-- ============================================
-- ADD MISSING COLUMNS TO USERS TABLE
-- ============================================
-- Copy and paste this entire code into Supabase SQL Editor
-- Then click "Run" to execute

-- Add auth_provider column if it doesn't exist
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS auth_provider TEXT DEFAULT 'mobile';

-- Add registered_at column if it doesn't exist
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS registered_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Add language column if it doesn't exist
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS language TEXT DEFAULT 'en';

-- Add subscription_status column if it doesn't exist
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS subscription_status TEXT DEFAULT 'inactive';

-- Add subscription_plan column if it doesn't exist
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS subscription_plan TEXT;

-- Add subscription_expiry column if it doesn't exist
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS subscription_expiry TIMESTAMP WITH TIME ZONE;

-- Add subscription_start_date column if it doesn't exist
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS subscription_start_date TIMESTAMP WITH TIME ZONE;

-- Add business_name column if it doesn't exist
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS business_name TEXT;

-- Add updated_at column if it doesn't exist
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Verify columns were added
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'users' 
AND column_name IN (
  'auth_provider',
  'registered_at',
  'language',
  'subscription_status',
  'subscription_plan',
  'subscription_expiry',
  'subscription_start_date',
  'business_name',
  'updated_at'
)
ORDER BY column_name;

-- ✅ If you see all columns listed, the setup is complete!
