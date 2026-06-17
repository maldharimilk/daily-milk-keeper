-- Instant billing SUPPORT tables (cache layer — NOT primary accounting).
-- Run BEFORE: CREATE_CUSTOMER_PERIOD_SUMMARY.sql (primary writer + triggers live there)
--
-- PRIMARY accounting: customer_period_summary
-- CACHE: customer_day_summary (daily UI), customer_balance (pending list)

-- =============================================================================
-- 1. Per-day summary (dashboard / daily billing — one row per customer per day)
-- =============================================================================
CREATE TABLE IF NOT EXISTS customer_day_summary (
  user_id TEXT NOT NULL,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  total_liters DECIMAL(12, 2) NOT NULL DEFAULT 0,
  milk_amount DECIMAL(14, 2) NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, customer_id, date)
);

CREATE INDEX IF NOT EXISTS idx_customer_day_summary_user_date
  ON customer_day_summary (user_id, date);

-- =============================================================================
-- 2. Live ledger balance (pending list / customer detail — instant SELECT)
-- =============================================================================
CREATE TABLE IF NOT EXISTS customer_balance (
  user_id TEXT NOT NULL,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  total_bill DECIMAL(14, 2) NOT NULL DEFAULT 0,
  total_paid DECIMAL(14, 2) NOT NULL DEFAULT 0,
  remaining_amount DECIMAL(14, 2) NOT NULL DEFAULT 0,
  jama_amount DECIMAL(14, 2) NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, customer_id)
);

CREATE INDEX IF NOT EXISTS idx_customer_balance_user_remaining
  ON customer_balance (user_id, remaining_amount DESC)
  WHERE remaining_amount > 0;

-- =============================================================================
-- 3. Milk amount for one entry row (matches app computeEntryDayAmount)
-- =============================================================================
CREATE OR REPLACE FUNCTION entry_milk_amount(
  p_customer customers,
  p_entry daily_entries
)
RETURNS DECIMAL
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  v_cow_liters DECIMAL;
  v_buffalo_liters DECIMAL;
BEGIN
  IF COALESCE(p_customer.milk_mode, 'standard') = 'cow_buffalo'
     OR p_entry.cow_morning_ltr IS NOT NULL
     OR p_entry.cow_evening_ltr IS NOT NULL
     OR p_entry.buffalo_morning_ltr IS NOT NULL
     OR p_entry.buffalo_evening_ltr IS NOT NULL THEN
    v_cow_liters :=
      COALESCE(p_entry.cow_morning_ltr, 0) + COALESCE(p_entry.cow_evening_ltr, 0);
    v_buffalo_liters :=
      COALESCE(p_entry.buffalo_morning_ltr, 0) + COALESCE(p_entry.buffalo_evening_ltr, 0);
  IF v_cow_liters = 0 AND v_buffalo_liters = 0 THEN
      v_cow_liters := COALESCE(p_entry.morning_ltr, 0) + COALESCE(p_entry.evening_ltr, 0);
    END IF;
    RETURN
      v_cow_liters * COALESCE(p_customer.cow_price_per_ltr, p_customer.price_per_ltr, 70)
      + v_buffalo_liters * COALESCE(p_customer.buffalo_price_per_ltr, 60);
  END IF;

  RETURN COALESCE(p_entry.total_ltr, 0) * customer_price_for_date(
    p_customer.price_per_ltr,
    p_customer.scheduled_price_per_ltr,
    p_customer.scheduled_price_from::DATE,
    p_entry.date
  );
END;
$$;

-- =============================================================================
-- 4. Sync one customer-day row (called from triggers — scans only that day)
-- =============================================================================
CREATE OR REPLACE FUNCTION sync_customer_day_summary(
  p_user_id TEXT,
  p_customer_id UUID,
  p_date DATE
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_customer customers%ROWTYPE;
  v_liters DECIMAL := 0;
  v_amount DECIMAL := 0;
  v_entry daily_entries%ROWTYPE;
BEGIN
  SELECT * INTO v_customer
  FROM customers
  WHERE id = p_customer_id
    AND user_id = p_user_id
    AND deleted_at IS NULL;

  IF NOT FOUND THEN
    DELETE FROM customer_day_summary
    WHERE user_id = p_user_id
      AND customer_id = p_customer_id
      AND date = p_date;
    RETURN;
  END IF;

  FOR v_entry IN
    SELECT *
    FROM daily_entries
    WHERE user_id = p_user_id
      AND customer_id = p_customer_id
      AND date = p_date
  LOOP
    v_liters := v_liters + COALESCE(v_entry.total_ltr, 0);
    v_amount := v_amount + entry_milk_amount(v_customer, v_entry);
  END LOOP;

  IF v_liters = 0 AND v_amount = 0 THEN
    DELETE FROM customer_day_summary
    WHERE user_id = p_user_id
      AND customer_id = p_customer_id
      AND date = p_date;
    RETURN;
  END IF;

  INSERT INTO customer_day_summary (user_id, customer_id, date, total_liters, milk_amount, updated_at)
  VALUES (p_user_id, p_customer_id, p_date, v_liters, v_amount, NOW())
  ON CONFLICT (user_id, customer_id, date)
  DO UPDATE SET
    total_liters = EXCLUDED.total_liters,
    milk_amount = EXCLUDED.milk_amount,
    updated_at = NOW();
END;
$$;

-- =============================================================================
-- 5. Recompute lifetime balance for one customer (monthly carry-forward)
-- =============================================================================
CREATE OR REPLACE FUNCTION refresh_customer_balance(
  p_user_id TEXT,
  p_customer_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_customer customers%ROWTYPE;
  v_month RECORD;
  v_prev_balance DECIMAL := 0;
  v_prev_jama DECIMAL := 0;
  v_opening_applied BOOLEAN := FALSE;
  v_milk DECIMAL;
  v_bill_items DECIMAL;
  v_paid DECIMAL;
  v_opening DECIMAL;
  v_month_bill DECIMAL;
  v_net DECIMAL;
  v_total_paid DECIMAL := 0;
  v_start DATE;
  v_end DATE;
BEGIN
  SELECT * INTO v_customer
  FROM customers
  WHERE id = p_customer_id
    AND user_id = p_user_id
    AND deleted_at IS NULL;

  IF NOT FOUND THEN
    DELETE FROM customer_balance
    WHERE user_id = p_user_id AND customer_id = p_customer_id;
    RETURN;
  END IF;

  FOR v_month IN
    SELECT y, m
    FROM (
      SELECT EXTRACT(YEAR FROM d)::INT AS y, EXTRACT(MONTH FROM d)::INT AS m
      FROM (
        SELECT date AS d FROM daily_entries
        WHERE user_id = p_user_id AND customer_id = p_customer_id
        UNION
        SELECT date AS d FROM bill_items
        WHERE user_id = p_user_id AND customer_id = p_customer_id
      ) raw
    ) months
    ORDER BY y, m
  LOOP
    v_start := make_date(v_month.y, v_month.m, 1);
    v_end := (v_start + INTERVAL '1 month' - INTERVAL '1 day')::DATE;

    SELECT COALESCE(SUM(entry_milk_amount(v_customer, e)), 0)
    INTO v_milk
    FROM daily_entries e
    WHERE e.user_id = p_user_id
      AND e.customer_id = p_customer_id
      AND e.date >= v_start
      AND e.date <= v_end;

    SELECT COALESCE(SUM(b.total_amount), 0)
    INTO v_bill_items
    FROM bill_items b
    WHERE b.user_id = p_user_id
      AND b.customer_id = p_customer_id
      AND b.date >= v_start
      AND b.date <= v_end;

    SELECT COALESCE(SUM(p.amount), 0)
    INTO v_paid
    FROM payments p
    WHERE p.user_id = p_user_id
      AND p.customer_id = p_customer_id
      AND p.date >= v_start
      AND p.date <= v_end;

    v_opening := CASE WHEN NOT v_opening_applied THEN COALESCE(v_customer.opening_balance, 0) ELSE 0 END;
    v_opening_applied := TRUE;

    v_month_bill := GREATEST(0, v_prev_balance + v_milk + v_bill_items + v_opening - v_prev_jama);
    v_total_paid := v_total_paid + v_paid;
    v_net := v_month_bill - v_paid;
    v_prev_balance := GREATEST(0, v_net);
    v_prev_jama := GREATEST(0, -v_net);
  END LOOP;

  INSERT INTO customer_balance (
    user_id,
    customer_id,
    total_bill,
    total_paid,
    remaining_amount,
    jama_amount,
    updated_at
  )
  VALUES (
    p_user_id,
    p_customer_id,
    v_total_paid + v_prev_balance - v_prev_jama,
    v_total_paid,
    v_prev_balance,
    v_prev_jama,
    NOW()
  )
  ON CONFLICT (user_id, customer_id)
  DO UPDATE SET
    total_bill = EXCLUDED.total_bill,
    total_paid = EXCLUDED.total_paid,
    remaining_amount = EXCLUDED.remaining_amount,
    jama_amount = EXCLUDED.jama_amount,
    updated_at = NOW();
END;
$$;

-- =============================================================================
-- 6. Triggers — moved to CREATE_CUSTOMER_PERIOD_SUMMARY.sql (single primary writer)
-- =============================================================================
-- Do NOT create competing triggers here. billing_primary_writer_after_change()
-- updates customer_period_summary, customer_balance cache, and customer_day_summary.

DROP TRIGGER IF EXISTS trg_daily_entries_instant_billing ON daily_entries;
DROP TRIGGER IF EXISTS trg_payments_instant_billing ON payments;
DROP TRIGGER IF EXISTS trg_bill_items_instant_billing ON bill_items;

-- =============================================================================
-- 7. Instant read APIs (cache tables — optional fast paths)
-- =============================================================================
CREATE OR REPLACE FUNCTION get_customer_balance_row(p_customer_id UUID)
RETURNS TABLE(
  customer_id UUID,
  total_bill DECIMAL,
  total_paid DECIMAL,
  remaining_amount DECIMAL,
  jama_amount DECIMAL,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
  v_user_id TEXT;
BEGIN
  v_user_id := get_current_user_mobile();
  IF v_user_id IS NULL OR NOT validate_user_mobile(v_user_id) THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    cb.customer_id,
    cb.total_bill,
    cb.total_paid,
    cb.remaining_amount,
    cb.jama_amount,
    cb.updated_at
  FROM customer_balance cb
  WHERE cb.user_id = v_user_id
    AND cb.customer_id = p_customer_id;
END;
$$;

CREATE OR REPLACE FUNCTION get_pending_balances_fast()
RETURNS TABLE(
  customer_id UUID,
  customer_name TEXT,
  total_bill DECIMAL,
  total_paid DECIMAL,
  remaining_amount DECIMAL
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
  v_user_id TEXT;
BEGIN
  v_user_id := get_current_user_mobile();
  IF v_user_id IS NULL OR NOT validate_user_mobile(v_user_id) THEN
    RETURN;
  END IF;

  RETURN QUERY
  WITH latest AS (
    SELECT DISTINCT ON (s.customer_id)
      s.customer_id,
      s.closing_baki,
      s.closing_jama
    FROM customer_period_summary s
    WHERE s.user_id = v_user_id
    ORDER BY s.customer_id, s.year DESC, s.month DESC
  ),
  paid AS (
    SELECT
      s.customer_id,
      COALESCE(SUM(s.payments_amount), 0) AS total_paid
    FROM customer_period_summary s
    WHERE s.user_id = v_user_id
    GROUP BY s.customer_id
  )
  SELECT
    l.customer_id,
    c.name,
    (p.total_paid + l.closing_baki - l.closing_jama)::DECIMAL AS total_bill,
    p.total_paid,
    l.closing_baki AS remaining_amount
  FROM latest l
  INNER JOIN customers c
    ON c.id = l.customer_id AND c.user_id = v_user_id
  INNER JOIN paid p ON p.customer_id = l.customer_id
  WHERE l.closing_baki > 0
    AND c.deleted_at IS NULL
  ORDER BY l.closing_baki DESC;
END;
$$;

-- One-time backfill for logged-in dairy (run after deploy, or per user via SQL)
CREATE OR REPLACE FUNCTION backfill_instant_billing_for_user()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id TEXT;
  v_customer customers%ROWTYPE;
  v_day RECORD;
BEGIN
  v_user_id := get_current_user_mobile();
  IF v_user_id IS NULL OR NOT validate_user_mobile(v_user_id) THEN
    RETURN;
  END IF;

  FOR v_customer IN
    SELECT * FROM customers WHERE user_id = v_user_id AND deleted_at IS NULL
  LOOP
    PERFORM refresh_customer_all_periods(v_user_id, v_customer.id);
  END LOOP;
END;
$$;

GRANT EXECUTE ON FUNCTION entry_milk_amount(customers, daily_entries) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION sync_customer_day_summary(TEXT, UUID, DATE) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION refresh_customer_balance(TEXT, UUID) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION get_customer_balance_row(UUID) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION get_pending_balances_fast() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION backfill_instant_billing_for_user() TO anon, authenticated, service_role;

ALTER TABLE customer_day_summary ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_balance ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own day summary" ON customer_day_summary;
CREATE POLICY "Users read own day summary" ON customer_day_summary
  FOR SELECT USING (user_id = get_current_user_mobile());

DROP POLICY IF EXISTS "Users read own balance" ON customer_balance;
CREATE POLICY "Users read own balance" ON customer_balance
  FOR SELECT USING (user_id = get_current_user_mobile());
