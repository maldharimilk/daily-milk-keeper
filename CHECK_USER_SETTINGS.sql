-- Check user settings (business_name and upi_id) in Supabase
-- Run this in Supabase SQL Editor to verify if data is being saved correctly

-- 1. Check all users and their settings
SELECT 
  id,
  mobile,
  name,
  business_name,
  upi_id,
  updated_at
FROM users
ORDER BY updated_at DESC;

-- 2. Check specific user by mobile number (replace with your mobile)
SELECT 
  id,
  mobile,
  name,
  business_name,
  upi_id,
  updated_at
FROM users
WHERE mobile = 'YOUR_MOBILE_NUMBER';  -- Replace YOUR_MOBILE_NUMBER with your actual mobile

-- 3. Check if business_name and upi_id columns exist
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'users' 
  AND (column_name = 'business_name' OR column_name = 'upi_id');

-- 4. (Optional) Manually update business_name and upi_id for a specific user
-- Replace YOUR_MOBILE_NUMBER, 'Your Farm Name', and 'yourname@upi' with actual values
/*
UPDATE users
SET 
  business_name = 'Your Farm Name',
  upi_id = 'yourname@upi',
  updated_at = NOW()
WHERE mobile = 'YOUR_MOBILE_NUMBER';
*/
