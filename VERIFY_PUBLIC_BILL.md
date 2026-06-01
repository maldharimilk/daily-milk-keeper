# Verify public bill security

## Recommended model (RPC)

- Customer opens: `/view/bill/<secret-uuid>?m=2026-06`
- App calls: `get_public_bill(p_view_token, p_month_start, p_month_end)`
- Database returns **only** that customer's rows (function filters by token).
- Anonymous role has **no** direct `SELECT` on `customers`, `daily_entries`, `payments`, or `bill_items`.

## Setup order (Supabase SQL Editor)

1. `ADD_VIEW_TOKEN_COLUMN.sql` — column + `UNIQUE` + UUID tokens
2. `PUBLIC_BILL_RPC.sql` — `get_public_bill` function
3. `PUBLIC_BILL_RLS_POLICIES.sql` — drop any public table policies

Deploy the latest app (uses RPC, not header RLS).

## Tests

### 1. Valid token (SQL Editor — use a real token from your `customers` table)

```sql
SELECT public.get_public_bill(
  '<paste-view_token-here>',
  '2026-06-01'::date,
  '2026-06-30'::date
);
```

Expect: JSON with `customer`, `entries`, `payments`, `bill_items`.

### 2. Invalid token

```sql
SELECT public.get_public_bill('wrong-token', '2026-06-01'::date, '2026-06-30'::date);
```

Expect: `NULL`.

### 3. Anonymous cannot scrape all customers

In SQL Editor (as postgres) this only checks policies exist; real test is from browser:

- Open DevTools on `/view/bill/<valid-token>`
- No direct `rest/v1/customers?select=*` should return other customers for anon key.

### 4. Revoke a leaked link

```sql
UPDATE customers
SET view_token = gen_random_uuid()::text
WHERE id = '<customer-uuid>';
```

Old WhatsApp links stop working immediately. Copy a new link from the app.

## Token rules

- Use `gen_random_uuid()` or `crypto.randomUUID()` (already in app).
- `view_token` must stay **UNIQUE** (`ADD_VIEW_TOKEN_COLUMN.sql`).
- Never use predictable tokens (`customer-1`, phone number, etc.).

## Header-based RLS (not used)

Earlier drafts used `current_setting('request.headers')`. That depends on PostgREST injecting headers and is harder to test. **RPC is preferred** for Supabase.
