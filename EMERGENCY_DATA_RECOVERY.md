# 🚨 EMERGENCY: Data Recovery Guide

## ⚠️ CRITICAL ISSUE
Users can login but all data (customers, entries, payments) is missing.

## 🔍 Root Cause Analysis

The issue is likely one of these:

1. **localStorage being cleared on login** - Data might be in Supabase but not loading
2. **RLS policies blocking access** - Supabase queries returning empty
3. **getCurrentUserId() returning null** - User mobile not found in localStorage
4. **API key fix breaking queries** - Headers might be wrong

## ✅ IMMEDIATE FIXES

### Fix 1: Ensure localStorage is NOT cleared on login

The login function should NOT clear customer/entry/payment data. Only user auth data should be cleared.

### Fix 2: Check if data exists in Supabase

Run this SQL in Supabase to check if data exists:

```sql
-- Check if customers exist for a user
SELECT COUNT(*) as customer_count, user_id
FROM customers
GROUP BY user_id;

-- Check if daily entries exist
SELECT COUNT(*) as entry_count, user_id
FROM daily_entries
GROUP BY user_id;

-- Check if payments exist
SELECT COUNT(*) as payment_count, user_id
FROM payments
GROUP BY user_id;
```

### Fix 3: Verify RLS policies are not blocking

Check if RLS policies allow SELECT operations:

```sql
-- Check RLS policies for customers
SELECT * FROM pg_policies WHERE tablename = 'customers';

-- Check RLS policies for daily_entries
SELECT * FROM pg_policies WHERE tablename = 'daily_entries';

-- Check RLS policies for payments
SELECT * FROM pg_policies WHERE tablename = 'payments';
```

## 🔧 Code Fixes Needed

1. **Ensure getCustomersAsync preserves local data** - Don't overwrite with empty Supabase response
2. **Add better error logging** - Log when Supabase returns empty
3. **Add fallback to localStorage** - Always check localStorage if Supabase fails
4. **Verify user mobile is set** - Ensure getCurrentUserId() works after login
