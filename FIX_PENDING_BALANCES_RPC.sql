-- Pending list must include CURRENT MONTH unpaid bill (running baki).
-- Reads latest customer_period_summary row per customer (not stale customer_balance cache).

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

GRANT EXECUTE ON FUNCTION get_pending_balances_fast() TO anon, authenticated, service_role;
