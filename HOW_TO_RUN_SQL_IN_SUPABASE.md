# 📝 How to Run SQL in Supabase SQL Editor

## ❌ Common Error
```
ERROR: 42601: syntax error at or near "VERIFY_RLS_IS_WORKING"
```

This happens when you try to run the **filename** instead of the **SQL code inside the file**.

## ✅ Correct Way to Run SQL

### Step 1: Open Supabase SQL Editor
1. Go to your Supabase Dashboard
2. Click on **"SQL Editor"** in the left sidebar
3. Click **"New Query"** button

### Step 2: Copy the SQL Code
1. Open the SQL file (e.g., `VERIFY_RLS_IS_WORKING.sql`)
2. **Select ALL the text** inside the file (Ctrl+A or Cmd+A)
3. **Copy it** (Ctrl+C or Cmd+C)

### Step 3: Paste and Run
1. **Paste** the SQL code into the Supabase SQL Editor (Ctrl+V or Cmd+V)
2. Click **"Run"** button (or press Ctrl+Enter)

## 🎯 Quick Checks

### Check 1: Is RLS Enabled?
Run this single query:
```sql
SELECT 
  tablename,
  rowsecurity as "RLS Enabled"
FROM pg_tables 
WHERE schemaname = 'public' 
  AND tablename = 'customers';
```

**Expected Result:**
- If RLS is enabled: `RLS Enabled = true`
- If RLS is NOT enabled: `RLS Enabled = false`

### Check 2: Are Policies Set?
Run this query:
```sql
SELECT 
  policyname,
  cmd as "Command"
FROM pg_policies 
WHERE schemaname = 'public'
  AND tablename = 'customers';
```

**Expected Result:**
You should see policies like:
- "Users can view own customers"
- "Users can insert own customers"
- "Users can update own customers"
- "Users can delete own customers"

If you see **0 rows**, RLS policies are NOT set.

## 🔧 If RLS is NOT Enabled

Run the `SECURE_ALL_TABLES_RLS.sql` file:

1. Open `SECURE_ALL_TABLES_RLS.sql` file
2. Copy **ALL** the SQL code (it's a long file, ~590 lines)
3. Paste into Supabase SQL Editor
4. Click **"Run"**
5. Wait for it to complete (may take a few seconds)

## ⚠️ Important Notes

- **Don't run the filename** - run the SQL code inside the file
- **Copy the entire SQL code** - not just part of it
- **Run one query at a time** if you're unsure, or run all queries together
- **Check for errors** - if you see errors, read them carefully

## 📋 Step-by-Step for Current Issue

1. **First, check if RLS is enabled:**
   - Copy the query from `QUICK_CHECK_RLS.sql`
   - Run it in Supabase SQL Editor
   - If result shows `false`, RLS is NOT enabled

2. **If RLS is NOT enabled, apply it:**
   - Copy ALL code from `SECURE_ALL_TABLES_RLS.sql`
   - Run it in Supabase SQL Editor
   - Wait for completion

3. **Verify it worked:**
   - Run `QUICK_CHECK_RLS.sql` again
   - Should now show `true`

4. **Check policies:**
   - Run `CHECK_CUSTOMERS_RLS_POLICIES.sql`
   - Should show 4 policies

5. **For the affected user:**
   - Log out
   - Clear browser localStorage
   - Log back in
