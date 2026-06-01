-- Remove public (anonymous) direct SELECT on milk tables.
-- Public bill links use get_public_bill() in PUBLIC_BILL_RPC.sql instead.
--
-- Run this AFTER PUBLIC_BILL_RPC.sql.
-- Safe to run even if you never added the old insecure policies.

DROP POLICY IF EXISTS "Public read customer via token" ON customers;
DROP POLICY IF EXISTS "Public read entries via customer" ON daily_entries;
DROP POLICY IF EXISTS "Public read payments via customer" ON payments;
DROP POLICY IF EXISTS "Public read bill items via view_token" ON bill_items;
DROP POLICY IF EXISTS "Public read bill items via customer" ON bill_items;
DROP POLICY IF EXISTS "Public bill read customer by token header" ON customers;
DROP POLICY IF EXISTS "Public bill read entries by token header" ON daily_entries;
DROP POLICY IF EXISTS "Public bill read payments by token header" ON payments;
DROP POLICY IF EXISTS "Public bill read bill items by token header" ON bill_items;

DROP FUNCTION IF EXISTS public_bill_view_token();

-- Logged-in suppliers still use their normal RLS policies (user_id = mobile, etc.).
-- Anonymous users: only EXECUTE on get_public_bill — no table-wide read.
