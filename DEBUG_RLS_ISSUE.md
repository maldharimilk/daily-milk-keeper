# 🐛 Debug: User Exists But Still Getting 401/406 Errors

## ✅ User Exists
The error "duplicate key value violates unique constraint" confirms user 9327383643 **exists** in the users table.

So the issue is **NOT** that the user doesn't exist.

## 🔍 Possible Causes

### 1. **RLS Function Not Reading Header**
The `get_current_user_mobile()` function might not be reading the `x-user-mobile` header correctly.

**Test:**
```sql
-- Run this in Supabase SQL Editor
SELECT get_current_user_mobile();
```
- If returns `NULL` → Function exists but can't read header (expected in SQL Editor)
- If returns error → Function doesn't exist or has issues

**Fix:** Run `FIX_RLS_HEADER_READING.sql` to recreate the function with better error handling.

### 2. **RLS Policies Too Strict**
The policies might be checking `validate_user_mobile()` which could be failing.

**Test:**
```sql
-- Check if validate_user_mobile works
SELECT validate_user_mobile('9327383643');
```
- Should return `true` if user exists
- If returns `false` → Function has issues

### 3. **Header Not Being Sent**
The `x-user-mobile` header might not be reaching Supabase.

**Check in Browser:**
1. Open DevTools → Network tab
2. Try to add a customer
3. Look for request to Supabase
4. Check Request Headers
5. Should see: `x-user-mobile: 9327383643`

**If missing:**
- User not logged in
- Header not being set in code
- Fix: Log out and log back in

### 4. **RLS Policies Not Applied**
Policies might not be active or might be incorrectly configured.

**Test:**
```sql
-- Check if RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'customers';
```
- Should show `rowsecurity = true`

**Check policies:**
```sql
SELECT policyname, cmd 
FROM pg_policies 
WHERE tablename = 'customers';
```
- Should show 4 policies (SELECT, INSERT, UPDATE, DELETE)

## 🔧 Step-by-Step Fix

### Step 1: Verify User Exists
```sql
SELECT * FROM users WHERE mobile = '9327383643';
```
✅ Should return 1 row

### Step 2: Test RLS Functions
```sql
-- Test validate_user_mobile
SELECT validate_user_mobile('9327383643');
```
✅ Should return `true`

### Step 3: Check RLS is Enabled
```sql
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'customers';
```
✅ Should show `rowsecurity = true`

### Step 4: Check Policies
```sql
SELECT policyname, cmd 
FROM pg_policies 
WHERE tablename = 'customers';
```
✅ Should show 4 policies

### Step 5: Fix Header Reading (if needed)
Run `FIX_RLS_HEADER_READING.sql` to ensure the function can read headers.

### Step 6: Check Browser Console
After trying to add a customer, check console for:
- `📤 Supabase request: Adding x-user-mobile header: 9327383643`
- `❌ saveCustomer: Supabase error:` (with details)
- `🚫 RLS Policy Error:` (if RLS blocking)

### Step 7: Test Direct Query (Admin Only)
```sql
-- Temporarily bypass RLS to see if data exists
SET LOCAL role = 'postgres';
SELECT * FROM customers WHERE user_id = '9327383643';
RESET role;
```
This shows if customers exist for this user (bypassing RLS).

## 🎯 Most Likely Fix

Since user exists, the issue is likely:

1. **Header not being read** → Run `FIX_RLS_HEADER_READING.sql`
2. **Policies too strict** → Check if `validate_user_mobile()` is working
3. **Header not sent** → Check browser Network tab

## 📊 What to Check in Console

After the latest fix, you should see:
```
📤 Supabase request: Adding x-user-mobile header: 9327383643
💾 saveCustomer: Attempting to save customer "Test" for user 9327383643
```

If you see:
- `⚠️ Supabase request: No user mobile found` → User not logged in
- `❌ saveCustomer: Supabase error: {code: '42501'}` → RLS blocking
- `🚫 RLS Policy Error:` → Header not being read or validate_user_mobile failing

## ✅ Next Steps

1. Run `TEST_RLS_FUNCTIONS.sql` to test all functions
2. Run `CHECK_RLS_POLICY_DETAILS.sql` to see policy details
3. Run `FIX_RLS_HEADER_READING.sql` to fix header reading
4. Check browser console for detailed error logs
5. Check Network tab to verify header is being sent

The detailed console logs will show exactly what's failing.
