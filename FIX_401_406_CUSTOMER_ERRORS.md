# 🔧 Fix: 401/406 Errors When Adding/Deleting Customers

## ❌ Problem
- **401 Unauthorized** error when trying to add/delete customers
- **406 Not Acceptable** error
- User sees 0 customers even though they should have data
- Console shows: "Supabase returned 0 customers for user: 9327383643"

## 🔍 Root Causes

### 1. **User Doesn't Exist in Users Table**
The `validate_user_mobile()` function checks if the user exists. If the user is not in the `users` table, RLS will block all operations.

### 2. **RLS Policies Not Applied**
If RLS policies are not applied, or if they're too strict, operations will be blocked.

### 3. **x-user-mobile Header Not Sent**
If the header is missing or incorrect, RLS policies can't identify the user.

## ✅ Diagnostic Steps

### Step 1: Check Browser Console
After the fix, you'll see detailed error logs:
- `❌ saveCustomer: Supabase error:` - Shows error code and message
- `🚫 RLS Policy Error:` - Indicates RLS is blocking
- `🔑 Authentication Error:` - Indicates API key issue
- `📤 Supabase request: Adding x-user-mobile header:` - Confirms header is sent

### Step 2: Check if User Exists
Run this SQL in Supabase SQL Editor:
```sql
SELECT mobile, name, registered_at
FROM users
WHERE mobile = '9327383643';  -- Replace with actual mobile
```

**If this returns 0 rows:**
- User doesn't exist in users table
- **Fix:** User needs to register/login first, or admin needs to create user record

### Step 3: Check RLS Policies
Run this SQL:
```sql
SELECT policyname, cmd
FROM pg_policies
WHERE tablename = 'customers';
```

**Should see:**
- "Users can view own customers" (SELECT)
- "Users can insert own customers" (INSERT)
- "Users can update own customers" (UPDATE)
- "Users can delete own customers" (DELETE)

**If 0 rows:**
- RLS policies not applied
- **Fix:** Run `SECURE_ALL_TABLES_RLS.sql` in Supabase SQL Editor

### Step 4: Check x-user-mobile Header
In browser DevTools → Network tab:
1. Look for requests to Supabase
2. Check Request Headers
3. Should see: `x-user-mobile: 9327383643`

**If missing:**
- User not logged in
- **Fix:** Log out and log back in

## 🔧 Fixes Applied

### 1. **Detailed Error Logging**
- Now logs error code, message, and details
- Identifies RLS vs authentication errors
- Shows if x-user-mobile header is sent

### 2. **Dynamic Header Setting**
- x-user-mobile header is set on every request
- Always uses current user's mobile (not cached)
- Logs when header is missing

### 3. **Better Error Messages**
- Detects RLS policy errors
- Detects authentication errors
- Provides specific guidance

## 🎯 Most Likely Fix

**For user 9327383643:**

1. **Check if user exists:**
   ```sql
   SELECT * FROM users WHERE mobile = '9327383643';
   ```

2. **If user doesn't exist, create it:**
   ```sql
   INSERT INTO users (mobile, name, registered_at, created_at)
   VALUES ('9327383643', 'User Name', NOW(), NOW());
   ```

3. **Verify RLS is applied:**
   ```sql
   SELECT tablename, rowsecurity FROM pg_tables 
   WHERE tablename = 'customers';
   ```
   Should show `rowsecurity = true`

4. **If RLS not applied, run:**
   - Copy `SECURE_ALL_TABLES_RLS.sql`
   - Paste in Supabase SQL Editor
   - Click Run

5. **For the user:**
   - Log out completely
   - Clear browser localStorage
   - Log back in
   - Try adding customer again

## 📊 What the Logs Will Show

After the fix, console will show:

**If working:**
```
📤 Supabase request: Adding x-user-mobile header: 9327383643
💾 saveCustomer: Attempting to save customer "Test" for user 9327383643
✅ saveCustomer: Successfully saved customer "Test" for user 9327383643
```

**If RLS blocking:**
```
📤 Supabase request: Adding x-user-mobile header: 9327383643
💾 saveCustomer: Attempting to save customer "Test" for user 9327383643
❌ saveCustomer: Supabase error: {code: '42501', message: 'permission denied'}
🚫 RLS Policy Error: User may not have permission or x-user-mobile header not set correctly
```

**If user doesn't exist:**
```
📤 Supabase request: Adding x-user-mobile header: 9327383643
💾 saveCustomer: Attempting to save customer "Test" for user 9327383643
❌ saveCustomer: Supabase error: {code: '42501', message: 'permission denied'}
🚫 RLS Policy Error: validate_user_mobile() returned false - user not in users table
```

## ✅ Summary

The detailed logging will now show exactly what's wrong:
- **401/406 errors** → Check error code and message in console
- **0 customers** → Check if user exists in users table
- **RLS blocking** → Check if policies are applied
- **Header missing** → Check if user is logged in

Run the diagnostic steps above to identify and fix the issue.
