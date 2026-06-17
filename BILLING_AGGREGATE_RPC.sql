-- Fast billing: aggregate in PostgreSQL instead of fetching all rows to the app.
-- Run once in Supabase SQL Editor (after get_current_user_mobile exists).

-- Price per liter for one entry date (matches app priceUtils.ts)
CREATE OR REPLACE FUNCTION customer_price_for_date(
  p_price_per_ltr DECIMAL,
  p_scheduled_price_per_ltr DECIMAL,
  p_scheduled_price_from DATE,
  p_entry_date DATE
)
RETURNS DECIMAL
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
  IF p_scheduled_price_per_ltr IS NULL OR p_scheduled_price_from IS NULL THEN
    RETURN COALESCE(p_price_per_ltr, 60);
  END IF;
  IF date_trunc('month', p_entry_date) < date_trunc('month', p_scheduled_price_from) THEN
    RETURN COALESCE(p_price_per_ltr, 60);
  END IF;
  RETURN p_scheduled_price_per_ltr;
END;
$$;

-- Month/year totals for Billing screen (2 numbers, not thousands of rows)
CREATE OR REPLACE FUNCTION get_billing_period_totals(
  p_start_date DATE,
  p_end_date DATE
)
RETURNS TABLE(total_liters DECIMAL, total_amount DECIMAL)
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
    RETURN NEXT;
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    COALESCE(SUM(e.total_ltr), 0)::DECIMAL,
    COALESCE(SUM(
      e.total_ltr * customer_price_for_date(
        c.price_per_ltr,
        c.scheduled_price_per_ltr,
        c.scheduled_price_from::DATE,
        e.date
      )
    ), 0)::DECIMAL
  FROM daily_entries e
  INNER JOIN customers c
    ON c.id = e.customer_id
   AND c.user_id = e.user_id
   AND c.deleted_at IS NULL
  WHERE e.user_id = v_user_id
    AND e.date >= p_start_date
    AND e.date <= p_end_date;
END;
$$;

-- Payment sum for a date range (yearly billing card)
CREATE OR REPLACE FUNCTION get_payments_period_total(
  p_start_date DATE,
  p_end_date DATE
)
RETURNS DECIMAL
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
  v_user_id TEXT;
  v_total DECIMAL;
BEGIN
  v_user_id := get_current_user_mobile();
  IF v_user_id IS NULL OR NOT validate_user_mobile(v_user_id) THEN
    RETURN 0;
  END IF;

  SELECT COALESCE(SUM(p.amount), 0)
  INTO v_total
  FROM payments p
  WHERE p.user_id = v_user_id
    AND p.date >= p_start_date
    AND p.date <= p_end_date;

  RETURN v_total;
END;
$$;

GRANT EXECUTE ON FUNCTION customer_price_for_date(DECIMAL, DECIMAL, DATE, DATE)
  TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION get_billing_period_totals(DATE, DATE)
  TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION get_payments_period_total(DATE, DATE)
  TO anon, authenticated, service_role;
