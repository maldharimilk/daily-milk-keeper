-- FIX: Delivery page shows "No Customers Yet" but owner has customers
-- SAFE: functions/policies only, no data deleted

-- Owner mobile from token (no "today must be in range" check for loading lists)
CREATE OR REPLACE FUNCTION get_delivery_owner_mobile()
RETURNS TEXT AS $$
  SELECT u.mobile
  FROM public.delivery_access da
  JOIN public.users u ON u.id = da.user_id
  WHERE da.access_token = get_delivery_access_token()
  LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

GRANT EXECUTE ON FUNCTION get_delivery_owner_mobile() TO anon, authenticated, service_role;

-- Load customers for delivery link (bypasses customers RLS)
-- Must DROP first when adding new return columns (CREATE OR REPLACE cannot change OUT types)
DROP FUNCTION IF EXISTS get_delivery_customers_for_token(TEXT);

CREATE FUNCTION get_delivery_customers_for_token(p_token TEXT)
RETURNS TABLE (
  id UUID,
  name TEXT,
  phone TEXT,
  address TEXT,
  default_morning_ltr DECIMAL,
  default_evening_ltr DECIMAL,
  price_per_ltr DECIMAL,
  milk_mode TEXT,
  cow_default_morning_ltr DECIMAL,
  cow_default_evening_ltr DECIMAL,
  cow_price_per_ltr DECIMAL,
  buffalo_default_morning_ltr DECIMAL,
  buffalo_default_evening_ltr DECIMAL,
  buffalo_price_per_ltr DECIMAL,
  created_at TIMESTAMPTZ,
  is_on_vacation BOOLEAN
) AS $$
  SELECT
    c.id,
    c.name,
    c.phone,
    c.address,
    c.default_morning_ltr,
    c.default_evening_ltr,
    c.price_per_ltr,
    COALESCE(c.milk_mode, 'standard'),
    COALESCE(c.cow_default_morning_ltr, 0),
    COALESCE(c.cow_default_evening_ltr, 0),
    c.cow_price_per_ltr,
    COALESCE(c.buffalo_default_morning_ltr, 0),
    COALESCE(c.buffalo_default_evening_ltr, 0),
    c.buffalo_price_per_ltr,
    c.created_at,
    COALESCE(c.is_on_vacation, false)
  FROM public.customers c
  INNER JOIN public.delivery_access da ON da.access_token = NULLIF(TRIM(p_token), '')
  INNER JOIN public.users u ON u.id = da.user_id AND c.user_id = u.mobile
  WHERE c.deleted_at IS NULL
  ORDER BY c.name;
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

GRANT EXECUTE ON FUNCTION get_delivery_customers_for_token(TEXT) TO anon, authenticated, service_role;

SELECT 'FIX_DELIVERY_CUSTOMERS_LOAD complete' AS status;
