-- PART 2 of 2: Run this AFTER Part 1 succeeds
-- (Do not copy markdown ``` lines - only SQL)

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

SELECT 'PART 2 complete' AS status;
