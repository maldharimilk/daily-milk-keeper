-- ============================================
-- CRITICAL SECURITY FIX: Proper RLS for dairy_purchases
-- ============================================
-- System uses mobile numbers (TEXT) as user_id, not UUID auth
-- This creates SECURE RLS policies that prevent cross-user data access
-- ============================================

-- Drop existing insecure policies
DROP POLICY IF EXISTS "Users can view own dairy purchases" ON dairy_purchases;
DROP POLICY IF EXISTS "Users can insert own dairy purchases" ON dairy_purchases;
DROP POLICY IF EXISTS "Users can update own dairy purchases" ON dairy_purchases;
DROP POLICY IF EXISTS "Users can delete own dairy purchases" ON dairy_purchases;

-- Create function to get current user mobile from request header
-- This function reads the x-user-mobile header set by the application
CREATE OR REPLACE FUNCTION get_current_user_mobile()
RETURNS TEXT AS $$
BEGIN
  -- Get mobile from custom header (set by Supabase client)
  RETURN current_setting('request.headers.x-user-mobile', true);
EXCEPTION
  WHEN OTHERS THEN
    -- If header not set, return NULL (will deny access)
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Create SECURE RLS Policies
-- Users can ONLY view their own dairy purchases
CREATE POLICY "Users can view own dairy purchases"
ON dairy_purchases
FOR SELECT
USING (user_id = get_current_user_mobile());

-- Users can ONLY insert their own dairy purchases
CREATE POLICY "Users can insert own dairy purchases"
ON dairy_purchases
FOR INSERT
WITH CHECK (user_id = get_current_user_mobile());

-- Users can ONLY update their own dairy purchases
CREATE POLICY "Users can update own dairy purchases"
ON dairy_purchases
FOR UPDATE
USING (user_id = get_current_user_mobile())
WITH CHECK (user_id = get_current_user_mobile());

-- Users can ONLY delete their own dairy purchases
CREATE POLICY "Users can delete own dairy purchases"
ON dairy_purchases
FOR DELETE
USING (user_id = get_current_user_mobile());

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

-- Test the function (optional - remove after testing)
-- SELECT get_current_user_mobile();
