# Fix: Admin Dashboard Showing Zero Users on Laptop

## Problem
Admin dashboard works on mobile but shows zero users/payments on laptop when logged in with `shyamjograna93@gmail.com`.

## Likely Cause
**Row Level Security (RLS) policies** in Supabase are blocking the admin from viewing all users and payments.

## Solution

### Step 1: Check Current RLS Policies

Go to Supabase Dashboard → Authentication → Policies

Check the policies for:
- `users` table
- `subscription_payments` table

### Step 2: Update RLS Policies for Admin Access

Run this SQL in Supabase SQL Editor to allow admins to view all data:

```sql
-- Allow admins to view all users
DROP POLICY IF EXISTS "Admins can view all users" ON users;
CREATE POLICY "Admins can view all users" ON users
  FOR SELECT USING (
    auth.jwt() ->> 'email' IN ('shyamjograna93@gmail.com', 'maldhari.in@gmail.com')
  );

-- Allow admins to view all subscription payments
DROP POLICY IF EXISTS "Admins can view all payments" ON subscription_payments;
CREATE POLICY "Admins can view all payments" ON subscription_payments
  FOR SELECT USING (
    auth.jwt() ->> 'email' IN ('shyamjograna93@gmail.com', 'maldhari.in@gmail.com')
  );

-- Allow admins to update all users
DROP POLICY IF EXISTS "Admins can update all users" ON users;
CREATE POLICY "Admins can update all users" ON users
  FOR UPDATE USING (
    auth.jwt() ->> 'email' IN ('shyamjograna93@gmail.com', 'maldhari.in@gmail.com')
  );
```

### Step 3: Alternative - Disable RLS for Admin Tables (Less Secure)

If the above doesn't work, you can temporarily disable RLS for admin access:

```sql
-- WARNING: This allows all authenticated users to see all data
-- Only use if you trust all authenticated users

-- For users table
ALTER TABLE users DISABLE ROW LEVEL SECURITY;

-- For subscription_payments table  
ALTER TABLE subscription_payments DISABLE ROW LEVEL SECURITY;
```

**⚠️ WARNING:** Disabling RLS is less secure. Only do this if you're sure all authenticated users should see all data.

### Step 4: Check Browser Console

On your laptop, open the browser console (F12) and check for:
- `🔄 Admin: Loading data...`
- `✅ Loaded X users`
- `✅ Loaded X payments`
- Any error messages

This will help identify if it's an RLS issue or something else.

### Step 5: Clear Browser Cache

Sometimes cached data can cause issues:
1. Clear browser cache
2. Clear localStorage: Open console and run `localStorage.clear()`
3. Refresh the page

## Debugging Steps

1. **Check if you're logged in correctly:**
   - Open browser console
   - Look for: `🔐 Admin session: Active`
   - Look for: `📧 Admin email from session: shyamjograna93@gmail.com`

2. **Check if data is loading:**
   - Look for: `✅ Loaded X users`
   - Look for: `✅ Loaded X payments`

3. **Check for errors:**
   - Look for: `❌ Error loading users:`
   - Look for: `❌ Error loading payments:`

4. **Compare mobile vs laptop:**
   - Check if both are using the same Supabase project
   - Check if both have the same environment variables
   - Check if both are logged in with the same email

## Quick Test

Run this in Supabase SQL Editor to test if you can see users:

```sql
SELECT COUNT(*) as total_users FROM users;
SELECT COUNT(*) as total_payments FROM subscription_payments;
```

If these return counts but the admin dashboard shows zero, it's definitely an RLS issue.
