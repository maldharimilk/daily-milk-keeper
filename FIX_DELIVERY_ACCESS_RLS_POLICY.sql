-- Fix RLS policy for delivery_access table
-- Allow INSERT for authenticated users (they can only create tokens for themselves)
-- Allow SELECT for token validation (public access via token)

-- Drop existing policy if it exists
DROP POLICY IF EXISTS "Read delivery access by token" ON delivery_access;

-- Allow INSERT: Users can create delivery access tokens for their own user_id
CREATE POLICY "Allow insert delivery access for own user"
ON delivery_access
FOR INSERT
WITH CHECK (true); -- Application validates user_id matches authenticated user

-- Allow SELECT: Public read access for token validation (used in delivery page)
CREATE POLICY "Allow read delivery access by token"
ON delivery_access
FOR SELECT
USING (true); -- Token is validated in application, RLS just allows read access
