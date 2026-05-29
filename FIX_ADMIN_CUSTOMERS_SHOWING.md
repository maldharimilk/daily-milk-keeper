# 🔒 Fix: Admin's Customers Showing in Other User's Account

## ❌ Problem
Admin's customers (sased, sam, reksha, sasa, sagar, ghan, Jajni 78) are showing in another user's account.

## 🔍 Root Cause
This happens when:
1. **RLS policies are not applied** in Supabase
2. **localStorage has stale data** from previous admin login
3. **Supabase query is returning wrong data** (RLS not filtering correctly)

## ✅ IMMEDIATE FIX STEPS

### Step 1: Verify RLS is Applied in Supabase
1. Go to Supabase Dashboard → SQL Editor
2. Run `VERIFY_RLS_IS_WORKING.sql` to check if RLS is enabled
3. If RLS is NOT enabled, run `SECURE_ALL_TABLES_RLS.sql` to apply security policies

### Step 2: Clear Browser Data (For Affected User)
**For the user seeing admin's customers:**
1. **Log out completely** from the app
2. **Clear browser localStorage:**
   - Open browser DevTools (F12)
   - Go to Application/Storage tab
   - Click "Local Storage" → your domain
   - Delete these keys:
     - `milk_customers`
     - `milk_entries`
     - `milk_payments`
     - `milk_dairy_purchases`
     - `milk_bill_items`
     - `income_expenses`
   - Or click "Clear All" to remove everything
3. **Log back in** with the correct user account
4. Data should now load fresh from Supabase (filtered by RLS)

### Step 3: Check Browser Console
After logging back in, check the browser console (F12) for these logs:
- `🔍 getCustomersAsync: Loading customers for user [MOBILE_NUMBER]`
- `📊 getCustomersAsync: Supabase returned X customers for user [MOBILE_NUMBER]`
- `✅ getCustomersAsync: Saved X customers to localStorage for user [MOBILE_NUMBER]`

**If you see:**
- Wrong mobile number in logs → User is logged in with wrong account
- 0 customers but still seeing admin's → localStorage wasn't cleared
- Many customers for non-admin user → RLS is not working (run SQL script)

## 🛡️ What the Code Does Now

1. **Clears localStorage on user change** - When different user logs in, all data is cleared
2. **Uses Supabase as source of truth** - No merging with localStorage (prevents cross-user data)
3. **Clears localStorage if Supabase returns empty** - Prevents showing stale wrong data
4. **Detailed logging** - Tracks what's happening for debugging

## 🔧 If Issue Persists

### Check 1: Verify RLS Policies
Run this SQL in Supabase:
```sql
SELECT policyname, cmd, qual 
FROM pg_policies 
WHERE tablename = 'customers';
```

You should see policies like:
- "Users can view own customers"
- "Users can insert own customers"
- etc.

### Check 2: Test RLS Directly
Run this SQL (replace `9327383643` with the affected user's mobile):
```sql
-- This should ONLY return customers for that user
SELECT id, name, user_id 
FROM customers 
WHERE user_id = '9327383643';
```

If this returns admin's customers, RLS is NOT working.

### Check 3: Verify x-user-mobile Header
The Supabase client should be sending `x-user-mobile` header. Check browser Network tab:
1. Open DevTools → Network tab
2. Look for requests to Supabase
3. Check Request Headers
4. Should see: `x-user-mobile: [USER_MOBILE_NUMBER]`

If header is missing or wrong, that's the problem.

## 📝 Summary

**For User 9327383643 (or any affected user):**
1. ✅ Log out
2. ✅ Clear browser localStorage (or use DevTools)
3. ✅ Log back in
4. ✅ Check console logs
5. ✅ Verify only their own customers show

**For Admin:**
1. ✅ Run `SECURE_ALL_TABLES_RLS.sql` in Supabase (if not already done)
2. ✅ Verify RLS is enabled using `VERIFY_RLS_IS_WORKING.sql`

The code now has multiple safety layers to prevent this, but if RLS isn't applied in Supabase, the database will still return wrong data.
