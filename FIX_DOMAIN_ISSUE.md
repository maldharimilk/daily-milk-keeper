# Fix Domain Issue - Move www.maldhari.in to Latest Project

## 🔴 Problem Identified

You have **TWO separate Vercel projects**:
1. ✅ `maldharimilk-daily-milk-keeper` - **Latest code** (UPI, Email/Google auth) - **20m ago**
2. ❌ `daily-milk-keeper` - **Old code** - Connected to `www.maldhari.in` - **52m ago**

Your domain `www.maldhari.in` is pointing to the **OLD project**, so you're seeing old code!

## ✅ Solution: Move Domain to Latest Project

### Step 1: Remove Domain from Old Project

1. Go to: https://vercel.com/dashboard
2. Click on project: **`daily-milk-keeper`**
3. Click **"Settings"** tab (top)
4. Click **"Domains"** (left sidebar)
5. Find `www.maldhari.in` in the list
6. Click **"Remove"** or **"..."** → **"Remove"**
7. Confirm removal

### Step 2: Add Domain to New Project

1. Go to: https://vercel.com/dashboard
2. Click on project: **`maldharimilk-daily-milk-keeper`** (the one with latest code)
3. Click **"Settings"** tab (top)
4. Click **"Domains"** (left sidebar)
5. Click **"Add Domain"** button
6. Enter: `www.maldhari.in`
7. Click **"Add"**

### Step 3: Update DNS (If Needed)

Vercel will show DNS configuration:
- If DNS is already correct, it will automatically connect
- If DNS needs update, Vercel will show:
  - **Type: CNAME**
  - **Name: www**
  - **Value: cname.vercel-dns.com** (or similar)

**If DNS needs update:**
1. Go to GoDaddy: https://www.godaddy.com
2. Login → **My Products** → **DNS** → Select `maldhari.in`
3. Find CNAME record for `www`
4. Update value to what Vercel shows (e.g., `cname.vercel-dns.com`)
5. Save

### Step 4: Wait for DNS Propagation

- Usually takes 5-60 minutes
- Vercel will show **"Valid Configuration"** when ready
- You can check status in Vercel Dashboard → Domains

### Step 5: Test Your Site

1. Visit: `www.maldhari.in`
2. **You should now see:**
   - ✅ **Three tabs: Email | Google | Mobile OTP**
   - ✅ UPI payment option on Subscription page
   - ✅ All latest features!

## 🎯 Alternative: Delete Old Project (Optional)

If you don't need the old project:

1. Go to: https://vercel.com/dashboard
2. Click on **`daily-milk-keeper`** (old project)
3. **Settings** → **General** → Scroll down
4. Click **"Delete Project"**
5. Confirm deletion
6. Then follow **Step 2** above to add domain to new project

## ✅ After Fix

Once domain is moved:
- `www.maldhari.in` will show latest code
- All new features will work (Email/Google auth, UPI payment)
- You'll have only one active project
