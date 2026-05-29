-- Supabase function to insert customer at specific position with automatic shifting
-- This ensures no duplicate order numbers when inserting at a position

CREATE OR REPLACE FUNCTION insert_customer_at_position(
  p_user_id TEXT,
  p_customer_id UUID,
  p_name TEXT,
  p_phone TEXT,
  p_address TEXT,
  p_default_morning_ltr NUMERIC,
  p_default_evening_ltr NUMERIC,
  p_price_per_ltr NUMERIC,
  p_position INTEGER
)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
BEGIN
  -- Step 1: Shift all customers with order >= position to order + 1
  UPDATE customers
  SET "order" = "order" + 1
  WHERE user_id = p_user_id
    AND "order" IS NOT NULL
    AND "order" >= p_position;
  
  -- Step 2: Insert new customer at the specified position
  INSERT INTO customers (
    id,
    user_id,
    name,
    phone,
    address,
    default_morning_ltr,
    default_evening_ltr,
    price_per_ltr,
    "order",
    created_at
  )
  VALUES (
    p_customer_id,
    p_user_id,
    p_name,
    p_phone,
    p_address,
    p_default_morning_ltr,
    p_default_evening_ltr,
    p_price_per_ltr,
    p_position,
    NOW()
  );
  
  RETURN TRUE;
EXCEPTION
  WHEN OTHERS THEN
    RETURN FALSE;
END;
$$;

COMMENT ON FUNCTION insert_customer_at_position IS 'Inserts a customer at a specific position and automatically shifts all customers with order >= position';
