-- ============================================
-- ENHANCED SECURITY FIX: Multi-layer RLS for dairy_purchases
-- ============================================
-- This adds multiple security layers to prevent cross-user access
-- Works with mobile-based authentication (TEXT user_id)
-- ============================================

-- Drop existing insecure policies
DROP POLICY IF EXISTS "Users can view own dairy purchases" ON dairy_purchases;
DROP POLICY IF EXISTS "Users can insert own dairy purchases" ON dairy_purchases;
DROP POLICY IF EXISTS "Users can update own dairy purchases" ON dairy_purchases;
DROP POLICY IF EXISTS "Users can delete own dairy purchases" ON dairy_purchases;

-- Create function to get current user mobile from request header
CREATE OR REPLACE FUNCTION get_current_user_mobile()
RETURNS TEXT AS $$
BEGIN
  -- Get mobile from custom header (set by Supabase client)
  RETURN current_setting('request.headers.x-user-mobile', true);
EXCEPTION
  WHEN OTHERS THEN
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Create function to validate user exists (additional security layer)
CREATE OR REPLACE FUNCTION validate_user_mobile(mobile TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  -- Verify the mobile number exists in users table
  RETURN EXISTS (
    SELECT 1 FROM users WHERE users.mobile = validate_user_mobile.mobile
  );
EXCEPTION
  WHEN OTHERS THEN
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Create SECURE RLS Policies with multiple validation layers
-- Users can ONLY view their own dairy purchases
CREATE POLICY "Users can view own dairy purchases"
ON dairy_purchases
FOR SELECT
USING (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

-- Users can ONLY insert their own dairy purchases
CREATE POLICY "Users can insert own dairy purchases"
ON dairy_purchases
FOR INSERT
WITH CHECK (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
  -- Prevent inserting with wrong user_id
  AND user_id = get_current_user_mobile()
);

-- Users can ONLY update their own dairy purchases
CREATE POLICY "Users can update own dairy purchases"
ON dairy_purchases
FOR UPDATE
USING (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
)
WITH CHECK (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
  -- Prevent changing user_id to another user
  AND user_id = get_current_user_mobile()
);

-- Users can ONLY delete their own dairy purchases
CREATE POLICY "Users can delete own dairy purchases"
ON dairy_purchases
FOR DELETE
USING (
  user_id = get_current_user_mobile()
  AND get_current_user_mobile() IS NOT NULL
  AND validate_user_mobile(get_current_user_mobile())
);

-- Verify policies were created
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE tablename = 'dairy_purchases'
ORDER BY policyname;
