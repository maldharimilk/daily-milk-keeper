# Public Bill Viewing Setup Guide

## What you get

**One permanent link per customer** to view their bill without login.

Example: `https://www.maldhari.in/view/bill/550e8400-e29b-41d4-a716-446655440000?m=2026-06`

- No app download
- No login
- Only **that** customer's data (not all customers)
- Month selector via `?m=YYYY-MM`

---

## Setup (Supabase SQL Editor — run in order)

### Step 1: `ADD_VIEW_TOKEN_COLUMN.sql`

- Adds `view_token` (UNIQUE)
- Fills UUID tokens for existing customers

### Step 2: `PUBLIC_BILL_RPC.sql` (recommended)

- Creates `get_public_bill(token, month_start, month_end)`
- **SECURITY DEFINER** — filters strictly by token parameter
- Does **not** depend on `request.headers` in RLS

### Step 3: `PUBLIC_BILL_RLS_POLICIES.sql`

- **Removes** any public `SELECT` on milk tables (including old unsafe policies)
- Anonymous users only call `get_public_bill`, not `SELECT * FROM customers`

### Step 4: Deploy app

```bash
git push
```

### Verify

See `VERIFY_PUBLIC_BILL.md` for SQL tests.

---

## Security model

| Approach | Status |
|----------|--------|
| `view_token IS NOT NULL` (old) | **Unsafe** — exposed all customers |
| Header `x-view-token` in RLS | Better, but depends on PostgREST injecting headers |
| **`get_public_bill` RPC** | **Recommended** — token is the secret; function returns one customer only |

- Tokens: `gen_random_uuid()` / `crypto.randomUUID()` (128-bit random)
- **UNIQUE** on `view_token` (Step 1)
- **Revoke link:** `UPDATE customers SET view_token = gen_random_uuid()::text WHERE id = '...';`

---

## For you (supplier)

1. Open customer → **Copy View Link**
2. Share on WhatsApp
3. If link leaks → run revoke SQL above → send new link

---

## Troubleshooting

### "Invalid link"

- Run Steps 1–3 in order
- Customer must have `view_token` in Supabase (open customer in app once to auto-create)
- Deploy latest app (uses RPC)

### Customer sees no entries

- Entries must exist in `daily_entries` for that customer in Supabase

---

**Do not run old public policies that allow `view_token IS NOT NULL` for anonymous SELECT.**
