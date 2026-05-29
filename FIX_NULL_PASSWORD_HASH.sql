-- ============================================
-- Fix: Users with NULL password_hash
-- ============================================
-- This SQL helps identify and fix users with missing password_hash
-- ============================================

-- Step 1: Check which users have NULL password_hash
SELECT 
  id,
  mobile, 
  name, 
  password_hash,
  pin,
  registered_at,
  CASE 
    WHEN password_hash IS NULL THEN '❌ PIN NOT SET - Cannot login'
    ELSE '✅ PIN SET - Can login'
  END as status
FROM users
ORDER BY registered_at DESC;

-- Step 2: Count users with missing password_hash
SELECT 
  COUNT(*) as total_users,
  COUNT(password_hash) as users_with_pin,
  COUNT(*) - COUNT(password_hash) as users_without_pin
FROM users;

-- ============================================
-- OPTION A: Users need to reset PIN via "Forgot PIN"
-- ============================================
-- If password_hash is NULL, the user should use "Forgot PIN" feature
-- This will create a new password_hash for them
-- 
-- The app's "Forgot PIN" flow will:
-- 1. Send OTP to mobile
-- 2. Verify OTP
-- 3. Allow setting new PIN
-- 4. Store hashed PIN in password_hash column

-- ============================================
-- OPTION B: Manual fix (ONLY if user cannot reset PIN)
-- ============================================
-- WARNING: This creates a plain-text hash for testing only
-- Users should reset their PIN properly via app instead
--
-- Replace '1234' with desired PIN and 'MOBILE_NUMBER' with actual mobile:
--
-- UPDATE users
-- SET password_hash = encode(digest('1234', 'sha256'), 'hex')
-- WHERE mobile = 'MOBILE_NUMBER' 
--   AND password_hash IS NULL;
--
-- Example for mobile 9825963117:
-- UPDATE users
-- SET password_hash = encode(digest('1234', 'sha256'), 'hex')
-- WHERE mobile = '9825963117' 
--   AND password_hash IS NULL;

-- ============================================
-- OPTION C: Check if users exist in auth.users
-- ============================================
-- Some users might be in auth.users but missing from public.users table
-- Run this to check (if you have access to auth schema):
--
-- SELECT au.email, au.phone, u.mobile, u.password_hash
-- FROM auth.users au
-- LEFT JOIN users u ON u.mobile = au.phone
-- WHERE u.password_hash IS NULL OR u.mobile IS NULL;

-- ============================================
-- RECOMMENDED: Fix via App Flow
-- ============================================
-- ✅ Best approach: Ask users to use "Forgot PIN"
-- ✅ App will handle hashing properly
-- ✅ Maintains security (no manual PIN setting)
-- ✅ Creates proper password_hash entry

-- ============================================
-- Verify after fix
-- ============================================
-- After users reset their PIN, verify:
--
-- SELECT mobile, name, 
--   CASE 
--     WHEN password_hash IS NULL THEN 'Needs PIN reset'
--     ELSE 'PIN set ✅'
--   END as status
-- FROM users
-- ORDER BY registered_at DESC;
