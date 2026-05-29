-- Add business_name column to users table
-- Run this SQL in your Supabase SQL Editor

ALTER TABLE users 
ADD COLUMN IF NOT EXISTS business_name TEXT;

-- Add comment
COMMENT ON COLUMN users.business_name IS 'Custom business/farm name for PDF bills';
