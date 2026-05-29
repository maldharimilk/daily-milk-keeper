-- ============================================
-- FIX: RLS Functions Not Reading Headers
-- ============================================
-- If get_current_user_mobile() returns NULL, this might fix it
-- ============================================

-- Drop and recreate get_current_user_mobile() with better error handling
CREATE OR REPLACE FUNCTION get_current_user_mobile()
RETURNS TEXT AS $$
DECLARE
  header_value TEXT;
BEGIN
  -- Try to get header value
  BEGIN
    header_value := current_setting('request.headers.x-user-mobile', true);
  EXCEPTION
    WHEN OTHERS THEN
      -- If header doesn't exist, return NULL
      RETURN NULL;
  END;
  
  -- Return the header value (or NULL if not set)
  RETURN header_value;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Verify the function was created
SELECT 
  routine_name,
  routine_type,
  data_type as return_type
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name = 'get_current_user_mobile';

-- Test the function (will return NULL in SQL Editor, but should work from app)
SELECT get_current_user_mobile() as test_result;
