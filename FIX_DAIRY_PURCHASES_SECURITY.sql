-- ============================================
-- CRITICAL SECURITY FIX: Fix RLS policies for dairy_purchases
-- ============================================
-- The current policies allow ALL users to see ALL data (USING (true))
-- This is a CRITICAL security breach - must be fixed immediately!
-- ============================================

-- Drop existing insecure policies
DROP POLICY IF EXISTS "Users can view own dairy purchases" ON dairy_purchases;
DROP POLICY IF EXISTS "Users can insert own dairy purchases" ON dairy_purchases;
DROP POLICY IF EXISTS "Users can update own dairy purchases" ON dairy_purchases;
DROP POLICY IF EXISTS "Users can delete own dairy purchases" ON dairy_purchases;

-- Create a function to get current user mobile from request header
-- This allows RLS to check user_id against the current user
CREATE OR REPLACE FUNCTION get_current_user_mobile()
RETURNS TEXT AS $$
BEGIN
  -- Try to get from custom header (set by application)
  RETURN current_setting('request.headers.x-user-mobile', true);
EXCEPTION
  WHEN OTHERS THEN
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create SECURE RLS Policies for dairy_purchases table
-- Users can ONLY view their own dairy purchases (user_id must match their mobile)
CREATE POLICY "Users can view own dairy purchases"
ON dairy_purchases
FOR SELECT
USING (
  user_id = get_current_user_mobile()
  OR user_id = (SELECT mobile FROM users WHERE id::text = current_setting('request.jwt.claims', true)::json->>'sub' LIMIT 1)
);

-- Users can ONLY insert their own dairy purchases
CREATE POLICY "Users can insert own dairy purchases"
ON dairy_purchases
FOR INSERT
WITH CHECK (
  user_id = get_current_user_mobile()
  OR user_id = (SELECT mobile FROM users WHERE id::text = current_setting('request.jwt.claims', true)::json->>'sub' LIMIT 1)
);

-- Users can ONLY update their own dairy purchases
CREATE POLICY "Users can update own dairy purchases"
ON dairy_purchases
FOR UPDATE
USING (
  user_id = get_current_user_mobile()
  OR user_id = (SELECT mobile FROM users WHERE id::text = current_setting('request.jwt.claims', true)::json->>'sub' LIMIT 1)
)
WITH CHECK (
  user_id = get_current_user_mobile()
  OR user_id = (SELECT mobile FROM users WHERE id::text = current_setting('request.jwt.claims', true)::json->>'sub' LIMIT 1)
);

-- Users can ONLY delete their own dairy purchases
CREATE POLICY "Users can delete own dairy purchases"
ON dairy_purchases
FOR DELETE
USING (
  user_id = get_current_user_mobile()
  OR user_id = (SELECT mobile FROM users WHERE id::text = current_setting('request.jwt.claims', true)::json->>'sub' LIMIT 1)
);

-- Verify policies were created
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'dairy_purchases'
ORDER BY policyname;
