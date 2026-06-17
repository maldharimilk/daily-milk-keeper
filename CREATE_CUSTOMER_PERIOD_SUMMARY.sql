-- Monthly period ledger — PRIMARY accounting layer for Maldhari.
-- Run after: BILLING_AGGREGATE_RPC.sql, CREATE_INSTANT_BILLING_LAYER.sql (tables + entry_milk_amount)
--
-- ARCHITECTURE:
--   SOURCE OF TRUTH: daily_entries, payments, bill_items
--   PRIMARY WRITER:  customer_period_summary (this file)
--   CACHE ONLY:      customer_balance, customer_day_summary (updated by primary writer)
--   REPORTS:         BILLING_AGGREGATE_RPC.sql
--
-- App billing UI should read customer_period_summary — not scan daily_entries.

CREATE TABLE IF NOT EXISTS customer_period_summary (
  user_id TEXT NOT NULL,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  year INT NOT NULL CHECK (year >= 2000 AND year <= 2100),
  month INT NOT NULL CHECK (month >= 1 AND month <= 12),

  total_milk_liters DECIMAL(12, 2) NOT NULL DEFAULT 0,
  milk_amount DECIMAL(14, 2) NOT NULL DEFAULT 0,
  bill_items_amount DECIMAL(14, 2) NOT NULL DEFAULT 0,
  payments_amount DECIMAL(14, 2) NOT NULL DEFAULT 0,

  opening_baki DECIMAL(14, 2) NOT NULL DEFAULT 0,
  opening_jama DECIMAL(14, 2) NOT NULL DEFAULT 0,
  first_month_opening DECIMAL(14, 2) NOT NULL DEFAULT 0,

  month_due DECIMAL(14, 2) NOT NULL DEFAULT 0,
  closing_baki DECIMAL(14, 2) NOT NULL DEFAULT 0,
  closing_jama DECIMAL(14, 2) NOT NULL DEFAULT 0,

  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, customer_id, year, month)
);

CREATE INDEX IF NOT EXISTS idx_customer_period_summary_user_period
  ON customer_period_summary (user_id, year, month);

ALTER TABLE customer_period_summary ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own period summary" ON customer_period_summary;
CREATE POLICY "Users read own period summary" ON customer_period_summary
  FOR SELECT USING (user_id = get_current_user_mobile());

CREATE OR REPLACE FUNCTION refresh_customer_all_periods(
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
  v_start DATE;
  v_end DATE;
  v_opening_baki DECIMAL := 0;
  v_opening_jama DECIMAL := 0;
  v_first_opening DECIMAL := 0;
  v_first_month BOOLEAN := TRUE;
  v_liters DECIMAL;
  v_milk DECIMAL;
  v_bill_items DECIMAL;
  v_payments DECIMAL;
  v_month_due DECIMAL;
  v_net DECIMAL;
  v_has_data BOOLEAN;
BEGIN
  SELECT * INTO v_customer
  FROM customers
  WHERE id = p_customer_id AND user_id = p_user_id AND deleted_at IS NULL;

  IF NOT FOUND THEN
    DELETE FROM customer_period_summary
    WHERE user_id = p_user_id AND customer_id = p_customer_id;
    RETURN;
  END IF;

  v_first_opening := COALESCE(v_customer.opening_balance, 0);

  FOR v_month IN
    SELECT y, m
    FROM (
      SELECT DISTINCT
        EXTRACT(YEAR FROM d)::INT AS y,
        EXTRACT(MONTH FROM d)::INT AS m
      FROM (
        SELECT date AS d FROM daily_entries
        WHERE user_id = p_user_id AND customer_id = p_customer_id
        UNION
        SELECT date AS d FROM bill_items
        WHERE user_id = p_user_id AND customer_id = p_customer_id
        UNION
        SELECT date AS d FROM payments
        WHERE user_id = p_user_id AND customer_id = p_customer_id
      ) raw
    ) months
    ORDER BY y, m
  LOOP
    v_start := make_date(v_month.y, v_month.m, 1);
    v_end := (v_start + INTERVAL '1 month' - INTERVAL '1 day')::DATE;

    SELECT COALESCE(SUM(e.total_ltr), 0), COALESCE(SUM(entry_milk_amount(v_customer, e)), 0)
    INTO v_liters, v_milk
    FROM daily_entries e
    WHERE e.user_id = p_user_id AND e.customer_id = p_customer_id
      AND e.date >= v_start AND e.date <= v_end;

    SELECT COALESCE(SUM(b.total_amount), 0) INTO v_bill_items
    FROM bill_items b
    WHERE b.user_id = p_user_id AND b.customer_id = p_customer_id
      AND b.date >= v_start AND b.date <= v_end;

    SELECT COALESCE(SUM(p.amount), 0) INTO v_payments
    FROM payments p
    WHERE p.user_id = p_user_id AND p.customer_id = p_customer_id
      AND p.date >= v_start AND p.date <= v_end;

    v_has_data := (v_liters <> 0 OR v_milk <> 0 OR v_bill_items <> 0 OR v_payments <> 0
      OR (v_first_month AND v_first_opening <> 0) OR v_opening_baki <> 0 OR v_opening_jama <> 0);

    IF NOT v_has_data THEN
      DELETE FROM customer_period_summary
      WHERE user_id = p_user_id AND customer_id = p_customer_id
        AND year = v_month.y AND month = v_month.m;
      CONTINUE;
    END IF;

    v_month_due := GREATEST(
      0,
      v_opening_baki + v_milk + v_bill_items
        + CASE WHEN v_first_month THEN v_first_opening ELSE 0 END
        - v_opening_jama
    );
    v_net := v_month_due - v_payments;

    INSERT INTO customer_period_summary (
      user_id, customer_id, year, month,
      total_milk_liters, milk_amount, bill_items_amount, payments_amount,
      opening_baki, opening_jama, first_month_opening,
      month_due, closing_baki, closing_jama, updated_at
    )
    VALUES (
      p_user_id, p_customer_id, v_month.y, v_month.m,
      v_liters, v_milk, v_bill_items, v_payments,
      v_opening_baki, v_opening_jama,
      CASE WHEN v_first_month THEN v_first_opening ELSE 0 END,
      v_month_due, GREATEST(0, v_net), GREATEST(0, -v_net), NOW()
    )
    ON CONFLICT (user_id, customer_id, year, month)
    DO UPDATE SET
      total_milk_liters = EXCLUDED.total_milk_liters,
      milk_amount = EXCLUDED.milk_amount,
      bill_items_amount = EXCLUDED.bill_items_amount,
      payments_amount = EXCLUDED.payments_amount,
      opening_baki = EXCLUDED.opening_baki,
      opening_jama = EXCLUDED.opening_jama,
      first_month_opening = EXCLUDED.first_month_opening,
      month_due = EXCLUDED.month_due,
      closing_baki = EXCLUDED.closing_baki,
      closing_jama = EXCLUDED.closing_jama,
      updated_at = EXCLUDED.updated_at;

    v_opening_baki := GREATEST(0, v_net);
    v_opening_jama := GREATEST(0, -v_net);
    v_first_month := FALSE;
  END LOOP;

  PERFORM sync_customer_balance_cache_from_periods(p_user_id, p_customer_id);
END;
$$;

-- Cache only — derived from customer_period_summary (NOT a second accounting engine)
CREATE OR REPLACE FUNCTION sync_customer_balance_cache_from_periods(
  p_user_id TEXT,
  p_customer_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_latest customer_period_summary%ROWTYPE;
  v_total_paid DECIMAL := 0;
  v_total_bill DECIMAL := 0;
BEGIN
  SELECT * INTO v_latest
  FROM customer_period_summary
  WHERE user_id = p_user_id AND customer_id = p_customer_id
  ORDER BY year DESC, month DESC
  LIMIT 1;

  IF NOT FOUND THEN
    DELETE FROM customer_balance
    WHERE user_id = p_user_id AND customer_id = p_customer_id;
    RETURN;
  END IF;

  SELECT COALESCE(SUM(payments_amount), 0) INTO v_total_paid
  FROM customer_period_summary
  WHERE user_id = p_user_id AND customer_id = p_customer_id;

  v_total_bill := v_total_paid + v_latest.closing_baki - v_latest.closing_jama;

  INSERT INTO customer_balance (
    user_id, customer_id, total_bill, total_paid, remaining_amount, jama_amount, updated_at
  )
  VALUES (
    p_user_id, p_customer_id, v_total_bill, v_total_paid,
    v_latest.closing_baki, v_latest.closing_jama, NOW()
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

-- PRIMARY writer: period summary + balance cache. Day cache only on entry rows.
CREATE OR REPLACE FUNCTION billing_primary_writer_after_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM refresh_customer_all_periods(OLD.user_id, OLD.customer_id);
    IF TG_TABLE_NAME = 'daily_entries' THEN
      PERFORM sync_customer_day_summary(OLD.user_id, OLD.customer_id, OLD.date);
    END IF;
    RETURN OLD;
  END IF;

  PERFORM refresh_customer_all_periods(NEW.user_id, NEW.customer_id);

  IF TG_TABLE_NAME = 'daily_entries' THEN
    PERFORM sync_customer_day_summary(NEW.user_id, NEW.customer_id, NEW.date);
    IF TG_OP = 'UPDATE' AND (
      OLD.customer_id IS DISTINCT FROM NEW.customer_id
      OR OLD.date IS DISTINCT FROM NEW.date
    ) THEN
      PERFORM sync_customer_day_summary(OLD.user_id, OLD.customer_id, OLD.date);
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.customer_id IS DISTINCT FROM NEW.customer_id THEN
    PERFORM refresh_customer_all_periods(OLD.user_id, OLD.customer_id);
  END IF;

  RETURN NEW;
END;
$$;

-- Remove competing writers (safe to run even if never created)
DROP TRIGGER IF EXISTS trg_daily_entries_instant_billing ON daily_entries;
DROP TRIGGER IF EXISTS trg_payments_instant_billing ON payments;
DROP TRIGGER IF EXISTS trg_bill_items_instant_billing ON bill_items;
DROP TRIGGER IF EXISTS trg_period_summary_entries ON daily_entries;
DROP TRIGGER IF EXISTS trg_period_summary_payments ON payments;
DROP TRIGGER IF EXISTS trg_period_summary_bill_items ON bill_items;

-- Idempotent: drop primary triggers before recreate (safe to re-run this file)
DROP TRIGGER IF EXISTS trg_billing_primary_entries ON daily_entries;
DROP TRIGGER IF EXISTS trg_billing_primary_payments ON payments;
DROP TRIGGER IF EXISTS trg_billing_primary_bill_items ON bill_items;

CREATE TRIGGER trg_billing_primary_entries
  AFTER INSERT OR UPDATE OR DELETE ON daily_entries
  FOR EACH ROW EXECUTE FUNCTION billing_primary_writer_after_change();

CREATE TRIGGER trg_billing_primary_payments
  AFTER INSERT OR UPDATE OR DELETE ON payments
  FOR EACH ROW EXECUTE FUNCTION billing_primary_writer_after_change();

CREATE TRIGGER trg_billing_primary_bill_items
  AFTER INSERT OR UPDATE OR DELETE ON bill_items
  FOR EACH ROW EXECUTE FUNCTION billing_primary_writer_after_change();

CREATE OR REPLACE FUNCTION get_customer_period_summary(
  p_customer_id UUID,
  p_year INT,
  p_month INT
)
RETURNS SETOF customer_period_summary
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
  SELECT * FROM customer_period_summary s
  WHERE s.user_id = v_user_id
    AND s.customer_id = p_customer_id
    AND s.year = p_year
    AND s.month = p_month;
END;
$$;

CREATE OR REPLACE FUNCTION backfill_customer_period_summaries()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id TEXT;
  v_c RECORD;
BEGIN
  v_user_id := get_current_user_mobile();
  IF v_user_id IS NULL OR NOT validate_user_mobile(v_user_id) THEN
    RETURN;
  END IF;

  FOR v_c IN SELECT id FROM customers WHERE user_id = v_user_id AND deleted_at IS NULL
  LOOP
    PERFORM refresh_customer_all_periods(v_user_id, v_c.id);
  END LOOP;
END;
$$;

GRANT EXECUTE ON FUNCTION refresh_customer_all_periods(TEXT, UUID) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION sync_customer_balance_cache_from_periods(TEXT, UUID) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION get_customer_period_summary(UUID, INT, INT) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION backfill_customer_period_summaries() TO anon, authenticated, service_role;
