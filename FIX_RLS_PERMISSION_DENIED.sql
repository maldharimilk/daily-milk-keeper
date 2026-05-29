-- =============================================================================
-- FIX: "Permission denied" on save (customers, daily entries, payments)
-- Run once in Supabase SQL Editor (new project: diecyoipuluervmwbwsx)
-- =============================================================================
-- Problem: get_current_user_mobile() returned NULL because headers must be
-- read from request.headers JSON, not request.headers.x-user-mobile
-- =============================================================================

CREATE OR REPLACE FUNCTION get_current_user_mobile()
RETURNS TEXT AS $$
DECLARE
  headers_json json;
  mobile TEXT;
BEGIN
  BEGIN
    headers_json := current_setting('request.headers', true)::json;
  EXCEPTION
    WHEN OTHERS THEN
      headers_json := NULL;
  END;

  IF headers_json IS NOT NULL THEN
    mobile := headers_json->>'x-user-mobile';
    IF mobile IS NULL OR mobile = '' THEN
      mobile := headers_json->>'X-User-Mobile';
    END IF;
  END IF;

  -- Fallback (older PostgREST style)
  IF mobile IS NULL OR mobile = '' THEN
    BEGIN
      mobile := current_setting('request.headers.x-user-mobile', true);
    EXCEPTION
      WHEN OTHERS THEN
        mobile := NULL;
    END;
  END IF;

  RETURN NULLIF(TRIM(REGEXP_REPLACE(COALESCE(mobile, ''), '[^0-9]', '', 'g')), '');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;

GRANT EXECUTE ON FUNCTION get_current_user_mobile() TO anon, authenticated, service_role;

-- Re-apply policies (safe to re-run)
DO $$
DECLARE
  t text;
  p text;
BEGIN
  FOR t, p IN SELECT * FROM (VALUES
    ('customers', 'Customers'),
    ('daily_entries', 'Entries'),
    ('payments', 'Payments'),
    ('bill_items', 'Bill items'),
    ('dairy_purchases', 'Dairy'),
    ('income_expenses', 'Income')
  ) AS x(tbl, prefix)
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', p || ' select own', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', p || ' insert own', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', p || ' update own', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', p || ' delete own', t);
    EXECUTE format(
      'CREATE POLICY %I ON %I FOR SELECT USING (user_id = get_current_user_mobile())',
      p || ' select own', t
    );
    EXECUTE format(
      'CREATE POLICY %I ON %I FOR INSERT WITH CHECK (user_id = get_current_user_mobile())',
      p || ' insert own', t
    );
    EXECUTE format(
      'CREATE POLICY %I ON %I FOR UPDATE USING (user_id = get_current_user_mobile()) WITH CHECK (user_id = get_current_user_mobile())',
      p || ' update own', t
    );
    EXECUTE format(
      'CREATE POLICY %I ON %I FOR DELETE USING (user_id = get_current_user_mobile())',
      p || ' delete own', t
    );
  END LOOP;
END $$;

-- users table policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users select own" ON users;
DROP POLICY IF EXISTS "Users insert own" ON users;
DROP POLICY IF EXISTS "Users update own" ON users;
CREATE POLICY "Users select own" ON users FOR SELECT
  USING (mobile = get_current_user_mobile());
CREATE POLICY "Users insert own" ON users FOR INSERT
  WITH CHECK (mobile = get_current_user_mobile());
CREATE POLICY "Users update own" ON users FOR UPDATE
  USING (mobile = get_current_user_mobile())
  WITH CHECK (mobile = get_current_user_mobile());

SELECT 'RLS header fix applied' AS status;
