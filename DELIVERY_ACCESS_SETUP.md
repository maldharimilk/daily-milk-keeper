# Delivery Access Setup Guide

## Overview
The Delivery Access feature allows you to generate a temporary access link for delivery boys/helpers. They can **ONLY** add daily milk quantities - no access to bills, payments, or customer details.

## Database Setup

### Step 1: Add Delivery Access Token Column
Run this SQL in your Supabase SQL Editor:

```sql
ALTER TABLE users ADD COLUMN IF NOT EXISTS delivery_access_token TEXT UNIQUE;

COMMENT ON COLUMN users.delivery_access_token IS 'Unique token for delivery boy/helper access - allows only daily entry updates, no bills/payments access';
```

## Security Notes

### How It Works:
1. **Token Generation**: Each user gets a unique `delivery_access_token` (UUID)
2. **Access Control**: The token is used to identify which user's data to access
3. **Restricted Access**: Delivery page only allows:
   - ✅ Viewing customers (names only)
   - ✅ Adding/editing daily entry quantities
   - ❌ NO access to bills
   - ❌ NO access to payments
   - ❌ NO access to customer details
   - ❌ NO access to settings

### Security Implementation:
- Token lookup verifies the user exists
- All data access uses the user's `mobile` (from token lookup)
- Existing RLS policies protect user data
- Delivery page uses the same Supabase RLS policies as the main app

## How to Use

### For App Owner:
1. Go to **Settings** (click your profile in header)
2. Scroll to **"Delivery Access Link"** section
3. Click **"Copy Delivery Link"**
4. Share this link with your delivery boy/helper via WhatsApp/Email

### For Delivery Boy/Helper:
1. Open the shared link in browser (mobile or laptop)
2. See all customers with today's date selected
3. Enter milk quantities for AM/PM
4. Click **"Save All"** to save entries
5. **Cannot** see bills, payments, or edit customer details

## Example Delivery Link:
```
https://yourapp.com/delivery/8f3KxP9QwL-7mN9pQ2rS4tU6vW8xY0z
```

## Features:
- ✅ No login required for delivery boy
- ✅ No app installation needed
- ✅ Works on any device (mobile, tablet, laptop)
- ✅ Can change date to add entries for past dates
- ✅ Auto-saves entries with existing entry updates
- ✅ Respects vacation mode (shows 0 for vacation customers)

## Important:
- Each user has **ONE** delivery token (generated automatically)
- Token never expires (user can regenerate if needed)
- Token is unique per user and cannot be duplicated
- Delivery access uses the same secure RLS policies as main app
