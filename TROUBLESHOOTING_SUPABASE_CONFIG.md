# 🔧 Troubleshooting: "Supabase not configured" Error

## ❌ Error Message
```
Registration failed: Supabase not configured
```

## 🔍 What This Means
The backend API functions (`/api/check-user`, `/api/login-with-pin`, `/api/verify-otp-and-register`) cannot find the required Supabase environment variables.

## ✅ Quick Fix Checklist

### Step 1: Verify Variables in Vercel
1. Go to **Vercel Dashboard** → Your Project → **Settings** → **Environment Variables**
2. Check if these exist:
   - ✅ `SUPABASE_URL` (NOT `VITE_SUPABASE_URL`)
   - ✅ `SUPABASE_SERVICE_ROLE_KEY` (NOT `VITE_SUPABASE_ANON_KEY`)

### Step 2: Check Variable Names
**❌ WRONG:**
```
VITE_SUPABASE_URL          ← Frontend only
VITE_SUPABASE_ANON_KEY     ← Frontend only
```

**✅ CORRECT:**
```
SUPABASE_URL               ← Backend API needs this
SUPABASE_SERVICE_ROLE_KEY  ← Backend API needs this
```

### Step 3: Verify Values
- `SUPABASE_URL` should be: `https://xxxxx.supabase.co`
- `SUPABASE_SERVICE_ROLE_KEY` should be: `sb_secret_...` (starts with `sb_secret_`)

### Step 4: Check Environment Scope
Make sure variables are enabled for:
- ✅ Production
- ✅ Preview  
- ✅ Development

### Step 5: Redeploy (CRITICAL!)
After adding/updating variables:
1. Go to **Deployments** tab
2. Click **⋯** (three dots) on latest deployment
3. Click **Redeploy**
   - OR
4. Push a new commit to trigger auto-deploy

## 🧪 Test Your Setup

### Check Vercel Function Logs
1. Go to **Vercel Dashboard** → Your Project → **Functions** tab
2. Click on a function (e.g., `/api/check-user`)
3. Check **Logs** for errors

### Manual Test
Try calling the API directly:
```bash
curl -X POST https://your-domain.vercel.app/api/check-user \
  -H "Content-Type: application/json" \
  -d '{"mobile":"9825963117"}'
```

If you see `{"error":"Supabase not configured"}`, the variables are not set correctly.

## 🔑 How to Get Supabase Keys

### 1. Get SUPABASE_URL
1. Supabase Dashboard → **Settings** → **API**
2. Copy **Project URL** (e.g., `https://abcdefgh.supabase.co`)

### 2. Get SUPABASE_SERVICE_ROLE_KEY
1. Supabase Dashboard → **Settings** → **API**
2. Find **API Keys** section
3. Look for **Secret key** (starts with `sb_secret_...`)
4. Click **Reveal** or **Show** to see the full key
5. Copy the entire key

## ⚠️ Common Mistakes

### Mistake 1: Using VITE_ prefix
- ❌ `VITE_SUPABASE_URL` → Frontend only
- ✅ `SUPABASE_URL` → Backend needs this

### Mistake 2: Using Anon Key for Backend
- ❌ `VITE_SUPABASE_ANON_KEY` → Frontend only
- ✅ `SUPABASE_SERVICE_ROLE_KEY` → Backend needs Secret key

### Mistake 3: Not Redeploying
- After adding variables, you MUST redeploy
- Variables are only available after redeploy

### Mistake 4: Wrong Environment
- Make sure variables are enabled for **All Environments**

## 📋 Complete Variable List

Here's what you should have in Vercel:

```
✅ SUPABASE_URL=https://xxxxx.supabase.co
✅ SUPABASE_SERVICE_ROLE_KEY=sb_secret_...
✅ SMS_API_KEY=03d8448b-ed90-11f0-a6b2-0200cd936042
✅ SMS_TEMPLATE_ID=1707176829856100726
✅ SMS_SENDER_ID=MALDHR
✅ SMS_PROVIDER=2FACTOR
```

## 🚀 After Fixing

1. Redeploy your project
2. Wait 1-2 minutes for deployment
3. Test registration again
4. Check Vercel function logs if still failing
