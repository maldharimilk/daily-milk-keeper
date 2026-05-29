# 🔑 Vercel Environment Variables Setup Guide

## 📋 Required Environment Variables

Your Vercel project needs these environment variables for the login flow to work:

### 1. Supabase Configuration

```
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**⚠️ IMPORTANT**: Use `SUPABASE_SERVICE_ROLE_KEY` (service role key), NOT the anon key!

### 2. SMS/OTP Configuration (2Factor.in)

```
SMS_API_KEY=03d8448b-ed90-11f0-a6b2-0200cd936042
SMS_TEMPLATE_ID=1707176829856100726
SMS_SENDER_ID=MALDHR
SMS_PE_ID=your_pe_id (if needed)
SMS_CT_ID=1707176829856100726 (same as template ID)
```

## 🚀 How to Add/Update Environment Variables in Vercel

### Step 1: Go to Vercel Dashboard
1. Visit [vercel.com](https://vercel.com)
2. Log in to your account
3. Select your project: `daily-milk-keeper` (or your project name)

### Step 2: Navigate to Settings
1. Click on your project
2. Go to **Settings** tab (top navigation)
3. Click **Environment Variables** (left sidebar)

### Step 3: Add Each Variable
For each variable above:

1. Click **Add New**
2. Enter the **Name** (e.g., `SUPABASE_URL`)
3. Enter the **Value** (your actual value)
4. Select **Environments**:
   - ✅ Production
   - ✅ Preview
   - ✅ Development
5. Click **Save**

### Step 4: Redeploy
After adding/updating variables:
1. Go to **Deployments** tab
2. Click **⋯** (three dots) on the latest deployment
3. Click **Redeploy**
   - OR
4. Push a new commit to trigger automatic deployment

## 🔍 How to Find Your Supabase Keys

### Step 1: Go to Supabase Dashboard
1. Visit [supabase.com](https://supabase.com)
2. Log in and select your project

### Step 2: Get Supabase URL
1. Go to **Settings** → **API**
2. Copy **Project URL** (this is your `SUPABASE_URL`)
   - Example: `https://abcdefghijklmnop.supabase.co`

### Step 3: Get Service Role Key
1. Still in **Settings** → **API**
2. Find **Project API keys** section
3. Copy **service_role** key (⚠️ NOT the anon key!)
   - This key starts with `eyJ...` and is very long
   - ⚠️ **Keep this secret!** Never expose it in frontend code

## ✅ Verification Checklist

After setting up, verify:

- [ ] `SUPABASE_URL` is set (starts with `https://`)
- [ ] `SUPABASE_SERVICE_ROLE_KEY` is set (long string starting with `eyJ`)
- [ ] `SMS_API_KEY` is set (your 2Factor.in API key)
- [ ] `SMS_TEMPLATE_ID` is set (your DLT template ID)
- [ ] `SMS_SENDER_ID` is set (usually `MALDHR`)
- [ ] All variables are enabled for **Production**, **Preview**, and **Development**
- [ ] Project has been **redeployed** after adding variables

## 🧪 Test Your Setup

After redeploying, test the login flow:

1. **New User Registration**:
   - Enter mobile number
   - Should receive OTP via SMS
   - Complete registration

2. **Existing User Login**:
   - Enter mobile number
   - Should show PIN input (NO OTP)
   - Enter PIN to login

## 🐛 Troubleshooting

### Issue: "Supabase not configured" error
- **Fix**: Check that `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are set correctly
- **Fix**: Make sure you used **service_role** key, not anon key

### Issue: OTP not sending
- **Fix**: Check `SMS_API_KEY` is correct
- **Fix**: Check `SMS_TEMPLATE_ID` matches your DLT template
- **Fix**: Verify 2Factor.in account is active

### Issue: "User not found" even after registration
- **Fix**: Check Supabase `users` table has `password_hash` column (run SQL script)
- **Fix**: Verify `SUPABASE_SERVICE_ROLE_KEY` has proper permissions

### Issue: Environment variables not updating
- **Fix**: Redeploy the project after adding variables
- **Fix**: Clear browser cache and try again

## 📝 Quick Copy-Paste Checklist

Use this to verify all variables are set:

```bash
# Check in Vercel Dashboard → Settings → Environment Variables

✅ SUPABASE_URL
✅ SUPABASE_SERVICE_ROLE_KEY
✅ SMS_API_KEY
✅ SMS_TEMPLATE_ID
✅ SMS_SENDER_ID
```

## 🔒 Security Notes

1. **Never commit** `.env` files to Git
2. **Never expose** `SUPABASE_SERVICE_ROLE_KEY` in frontend code
3. **Use service role key** only in Vercel serverless functions (backend)
4. **Use anon key** in frontend (if needed for client-side operations)
