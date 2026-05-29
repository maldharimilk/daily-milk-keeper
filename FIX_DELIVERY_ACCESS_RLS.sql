-- Full delivery RLS fix (run all at once OR use PART1 + PART2 files)
-- Supabase SQL Editor: paste ONLY this SQL, not ``` marks

CREATE OR REPLACE FUNCTION get_current_user_mobile()
RETURNS TEXT AS $$
DECLARE
  headers_json json;
  raw_mobile TEXT;
  digits_mobile TEXT;
BEGIN
  BEGIN
    headers_json := current_setting('request.headers', true)::json;
  EXCEPTION WHEN OTHERS THEN
    headers_json := NULL;
  END;

  IF headers_json IS NOT NULL THEN
    raw_mobile := COALESCE(headers_json->>'x-user-mobile', headers_json->>'X-User-Mobile');
  END IF;

  IF raw_mobile IS NULL OR raw_mobile = '' THEN
    BEGIN
      raw_mobile := current_setting('request.headers.x-user-mobile', true);
    EXCEPTION WHEN OTHERS THEN
      raw_mobile := NULL;
    END;
  END IF;

  raw_mobile := NULLIF(TRIM(COALESCE(raw_mobile, '')), '');
  IF raw_mobile IS NULL THEN
    RETURN NULL;
  END IF;

  digits_mobile := NULLIF(TRIM(REGEXP_REPLACE(raw_mobile, '[^0-9]', '', 'g')), '');
  IF digits_mobile IS NOT NULL AND length(digits_mobile) >= 10 THEN
    RETURN digits_mobile;
  END IF;

  RETURN raw_mobile;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

GRANT EXECUTE ON FUNCTION get_current_user_mobile() TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION get_delivery_access_token()
RETURNS TEXT AS $$
DECLARE
  headers_json json;
  token TEXT;
BEGIN
  BEGIN
    headers_json := current_setting('request.headers', true)::json;
  EXCEPTION WHEN OTHERS THEN
    headers_json := NULL;
  END;
  IF headers_json IS NOT NULL THEN
    token := COALESCE(headers_json->>'x-access-token', headers_json->>'X-Access-Token');
  END IF;
  IF token IS NULL OR token = '' THEN
    BEGIN
      token := current_setting('request.headers.x-access-token', true);
    EXCEPTION WHEN OTHERS THEN
      token := NULL;
    END;
  END IF;
  RETURN NULLIF(TRIM(token), '');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

GRANT EXECUTE ON FUNCTION get_delivery_access_token() TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION get_delivery_owner_mobile()
RETURNS TEXT AS $$
  SELECT u.mobile
  FROM delivery_access da
  JOIN users u ON u.id = da.user_id
  WHERE da.access_token = get_delivery_access_token()
    AND CURRENT_DATE >= da.valid_from
    AND CURRENT_DATE <= da.valid_to
  LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

GRANT EXECUTE ON FUNCTION get_delivery_owner_mobile() TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION get_delivery_session_by_token(p_token TEXT)
RETURNS TABLE (
  owner_mobile TEXT,
  owner_name TEXT,
  valid_from DATE,
  valid_to DATE
) AS $$
  SELECT u.mobile, u.name, da.valid_from, da.valid_to
  FROM delivery_access da
  JOIN users u ON u.id = da.user_id
  WHERE da.access_token = NULLIF(TRIM(p_token), '')
  LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

GRANT EXECUTE ON FUNCTION get_delivery_session_by_token(TEXT) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION ensure_user_id_for_delivery()
RETURNS UUID AS $$
DECLARE
  mid TEXT := get_current_user_mobile();
  uid UUID;
BEGIN
  IF mid IS NULL OR mid = '' THEN
    RETURN NULL;
  END IF;

  SELECT id INTO uid FROM users WHERE mobile = mid LIMIT 1;
  IF uid IS NOT NULL THEN
    RETURN uid;
  END IF;

  INSERT INTO users (mobile, registered_at, language, subscription_status)
  VALUES (mid, NOW(), 'en', 'inactive')
  ON CONFLICT (mobile) DO UPDATE SET updated_at = NOW()
  RETURNING id INTO uid;

  RETURN uid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION ensure_user_id_for_delivery() TO anon, authenticated, service_role;

ALTER TABLE delivery_access ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Delivery access by token" ON delivery_access;
DROP POLICY IF EXISTS "Delivery access owner" ON delivery_access;
DROP POLICY IF EXISTS "Read delivery access by token" ON delivery_access;
DROP POLICY IF EXISTS "Allow read delivery access by token" ON delivery_access;
DROP POLICY IF EXISTS "Allow insert delivery access for own user" ON delivery_access;
DROP POLICY IF EXISTS "delivery_access select by token" ON delivery_access;
DROP POLICY IF EXISTS "delivery_access insert owner" ON delivery_access;
DROP POLICY IF EXISTS "delivery_access update owner" ON delivery_access;
DROP POLICY IF EXISTS "delivery_access delete owner" ON delivery_access;

CREATE POLICY "delivery_access select by token"
ON delivery_access FOR SELECT
USING (
  access_token = get_delivery_access_token()
  OR user_id IN (SELECT id FROM users WHERE mobile = get_current_user_mobile())
);

CREATE POLICY "delivery_access insert owner"
ON delivery_access FOR INSERT
WITH CHECK (
  user_id IN (SELECT id FROM users WHERE mobile = get_current_user_mobile())
);

CREATE POLICY "delivery_access update owner"
ON delivery_access FOR UPDATE
USING (
  user_id IN (SELECT id FROM users WHERE mobile = get_current_user_mobile())
)
WITH CHECK (
  user_id IN (SELECT id FROM users WHERE mobile = get_current_user_mobile())
);

CREATE POLICY "delivery_access delete owner"
ON delivery_access FOR DELETE
USING (
  user_id IN (SELECT id FROM users WHERE mobile = get_current_user_mobile())
);

DROP POLICY IF EXISTS "users delivery select by token" ON users;
CREATE POLICY "users delivery select by token"
ON users FOR SELECT
USING (
  id IN (
    SELECT da.user_id FROM delivery_access da
    WHERE da.access_token = get_delivery_access_token()
      AND CURRENT_DATE >= da.valid_from
      AND CURRENT_DATE <= da.valid_to
  )
);

DROP POLICY IF EXISTS "customers delivery select" ON customers;
CREATE POLICY "customers delivery select"
ON customers FOR SELECT
USING (user_id = get_delivery_owner_mobile());

DROP POLICY IF EXISTS "entries delivery select" ON daily_entries;
DROP POLICY IF EXISTS "entries delivery insert" ON daily_entries;
DROP POLICY IF EXISTS "entries delivery update" ON daily_entries;

CREATE POLICY "entries delivery select"
ON daily_entries FOR SELECT
USING (user_id = get_delivery_owner_mobile());

CREATE POLICY "entries delivery insert"
ON daily_entries FOR INSERT
WITH CHECK (user_id = get_delivery_owner_mobile());

CREATE POLICY "entries delivery update"
ON daily_entries FOR UPDATE
USING (user_id = get_delivery_owner_mobile())
WITH CHECK (user_id = get_delivery_owner_mobile());

SELECT 'FIX_DELIVERY_ACCESS_RLS complete' AS status;
