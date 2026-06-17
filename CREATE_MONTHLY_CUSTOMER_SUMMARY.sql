-- Pre-aggregated monthly data per customer (growth phase — optional after BILLING_AGGREGATE_RPC.sql)
-- Billing dashboard can read summaries instead of scanning daily_entries.

CREATE TABLE IF NOT EXISTS monthly_customer_summary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  year INT NOT NULL CHECK (year >= 2000 AND year <= 2100),
  month INT NOT NULL CHECK (month >= 1 AND month <= 12),
  total_liters DECIMAL(12, 2) NOT NULL DEFAULT 0,
  total_milk_amount DECIMAL(14, 2) NOT NULL DEFAULT 0,
  total_payments DECIMAL(14, 2) NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, customer_id, year, month)
);

CREATE INDEX IF NOT EXISTS idx_monthly_summary_user_period
  ON monthly_customer_summary (user_id, year, month);

ALTER TABLE monthly_customer_summary ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own monthly summary" ON monthly_customer_summary;
DROP POLICY IF EXISTS "Users manage own monthly summary" ON monthly_customer_summary;

CREATE POLICY "Users read own monthly summary" ON monthly_customer_summary
  FOR SELECT
  USING (user_id = get_current_user_mobile());

CREATE POLICY "Users manage own monthly summary" ON monthly_customer_summary
  FOR ALL
  USING (user_id = get_current_user_mobile())
  WITH CHECK (user_id = get_current_user_mobile());

-- Rebuild one calendar month for the logged-in dairy
CREATE OR REPLACE FUNCTION refresh_monthly_customer_summary(
  p_year INT,
  p_month INT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id TEXT;
  v_start DATE;
  v_end DATE;
BEGIN
  v_user_id := get_current_user_mobile();
  IF v_user_id IS NULL OR NOT validate_user_mobile(v_user_id) THEN
    RETURN;
  END IF;

  v_start := make_date(p_year, p_month, 1);
  v_end := (v_start + INTERVAL '1 month' - INTERVAL '1 day')::DATE;

  -- Two single-pass aggregations (entries + payments), then join to customers.
  -- Avoids: (1) per-customer payment subquery, (2) row multiplication from joining e × p.
  INSERT INTO monthly_customer_summary (
    user_id,
    customer_id,
    year,
    month,
    total_liters,
    total_milk_amount,
    total_payments,
    updated_at
  )
  WITH entry_agg AS (
    SELECT
      e.customer_id,
      COALESCE(SUM(e.total_ltr), 0) AS total_liters,
      COALESCE(SUM(
        e.total_ltr * customer_price_for_date(
          c.price_per_ltr,
          c.scheduled_price_per_ltr,
          c.scheduled_price_from::DATE,
          e.date
        )
      ), 0) AS total_milk_amount
    FROM daily_entries e
    INNER JOIN customers c
      ON c.id = e.customer_id
     AND c.user_id = e.user_id
     AND c.deleted_at IS NULL
    WHERE e.user_id = v_user_id
      AND e.date >= v_start
      AND e.date <= v_end
    GROUP BY e.customer_id
  ),
  payment_agg AS (
    SELECT
      p.customer_id,
      COALESCE(SUM(p.amount), 0) AS total_payments
    FROM payments p
    WHERE p.user_id = v_user_id
      AND p.date >= v_start
      AND p.date <= v_end
    GROUP BY p.customer_id
  )
  SELECT
    v_user_id,
    c.id,
    p_year,
    p_month,
    COALESCE(ea.total_liters, 0),
    COALESCE(ea.total_milk_amount, 0),
    COALESCE(pa.total_payments, 0),
    NOW()
  FROM customers c
  LEFT JOIN entry_agg ea ON ea.customer_id = c.id
  LEFT JOIN payment_agg pa ON pa.customer_id = c.id
  WHERE c.user_id = v_user_id
    AND c.deleted_at IS NULL
  ON CONFLICT (user_id, customer_id, year, month)
  DO UPDATE SET
    total_liters = EXCLUDED.total_liters,
    total_milk_amount = EXCLUDED.total_milk_amount,
    total_payments = EXCLUDED.total_payments,
    updated_at = NOW();
END;
$$;

-- Fast month total from summary table (after refresh)
CREATE OR REPLACE FUNCTION get_monthly_summary_totals(
  p_year INT,
  p_month INT
)
RETURNS TABLE(total_liters DECIMAL, total_amount DECIMAL, total_payments DECIMAL)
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
    total_liters := 0;
    total_amount := 0;
    total_payments := 0;
    RETURN NEXT;
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    COALESCE(SUM(s.total_liters), 0)::DECIMAL,
    COALESCE(SUM(s.total_milk_amount), 0)::DECIMAL,
    COALESCE(SUM(s.total_payments), 0)::DECIMAL
  FROM monthly_customer_summary s
  WHERE s.user_id = v_user_id
    AND s.year = p_year
    AND s.month = p_month;
END;
$$;

GRANT EXECUTE ON FUNCTION refresh_monthly_customer_summary(INT, INT)
  TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION get_monthly_summary_totals(INT, INT)
  TO anon, authenticated, service_role;
