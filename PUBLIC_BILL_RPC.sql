-- Secure public bill API (recommended)
-- Does NOT rely on request.headers in RLS.
-- Anonymous users call one function with the secret token; only that customer's rows are returned.
--
-- Run after ADD_VIEW_TOKEN_COLUMN.sql
-- Then run PUBLIC_BILL_RLS_POLICIES.sql to remove direct public SELECT on tables.

CREATE OR REPLACE FUNCTION public.get_public_bill(
  p_view_token text,
  p_month_start date,
  p_month_end date
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_customer customers%ROWTYPE;
  v_entries jsonb := '[]'::jsonb;
  v_payments jsonb := '[]'::jsonb;
  v_bill_items jsonb := '[]'::jsonb;
BEGIN
  -- Reject empty or obviously weak tokens (app uses crypto.randomUUID / gen_random_uuid)
  IF p_view_token IS NULL OR length(trim(p_view_token)) < 32 THEN
    RETURN NULL;
  END IF;

  SELECT *
  INTO v_customer
  FROM customers
  WHERE view_token = trim(p_view_token)
    AND (deleted_at IS NULL)
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY e.date), '[]'::jsonb)
  INTO v_entries
  FROM daily_entries e
  WHERE e.customer_id = v_customer.id
    AND e.date >= p_month_start
    AND e.date <= p_month_end;

  SELECT coalesce(jsonb_agg(to_jsonb(p) ORDER BY p.date DESC), '[]'::jsonb)
  INTO v_payments
  FROM payments p
  WHERE p.customer_id = v_customer.id;

  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'bill_items'
  ) THEN
    SELECT coalesce(jsonb_agg(to_jsonb(b) ORDER BY b.date), '[]'::jsonb)
    INTO v_bill_items
    FROM bill_items b
    WHERE b.customer_id = v_customer.id
      AND b.date >= p_month_start
      AND b.date <= p_month_end;
  END IF;

  RETURN jsonb_build_object(
    'customer', to_jsonb(v_customer),
    'entries', v_entries,
    'payments', v_payments,
    'bill_items', v_bill_items
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_bill(text, date, date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_bill(text, date, date) TO anon;
GRANT EXECUTE ON FUNCTION public.get_public_bill(text, date, date) TO authenticated;

-- Revoke a customer's old link (run manually when needed):
-- UPDATE customers SET view_token = gen_random_uuid()::text WHERE id = '<customer-uuid>';
