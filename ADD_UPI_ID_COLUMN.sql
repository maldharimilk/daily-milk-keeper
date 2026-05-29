-- Add upi_id column to users table
-- Run this SQL in your Supabase SQL Editor

-- Add the column first
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS upi_id TEXT;

-- Add comment (this is safe - column will exist after ALTER TABLE)
COMMENT ON COLUMN users.upi_id IS 'User UPI ID for payment QR codes in bills';
