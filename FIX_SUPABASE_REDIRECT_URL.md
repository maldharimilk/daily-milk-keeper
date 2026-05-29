# Fix Supabase Email Confirmation Redirect URL

## 🔴 Problem
Email confirmation links are pointing to `http://localhost:3000` instead of your actual domain `https://maldhari.in`

## ✅ Solution: Update Supabase Site URL Configuration

### Step 1: Go to Supabase Dashboard
1. Visit: https://supabase.com/dashboard
2. Select your project
3. Go to **Authentication** → **URL Configuration**

### Step 2: Update Site URL
1. Find **Site URL** field
2. Change from: `http://localhost:3000` (or whatever it is)
3. Change to: `https://www.maldhari.in` or `https://maldhari.in`

### Step 3: Add Redirect URLs
In the **Redirect URLs** section, add these URLs (one per line):

```
https://www.maldhari.in/**
https://maldhari.in/**
https://*.vercel.app/**
http://localhost:5173/**
```

**Important:** The `/**` at the end means "all paths on this domain"

### Step 4: Save Changes
Click **Save** at the bottom

## 🔧 What This Fixes

1. **Email Confirmation Links**: Will now redirect to `https://maldhari.in` instead of localhost
2. **Password Reset Links**: Will redirect to your actual domain
3. **Magic Link Authentication**: Will work correctly
4. **OAuth Callbacks**: Will redirect properly

## ⚠️ Important Notes

- **Wait 1-2 minutes** after saving for changes to take effect
- **Test with a new signup** - old confirmation links will still point to localhost
- **Clear browser cache** if you're testing locally
- **Check spam folder** for confirmation emails

## 🧪 Testing

1. **Sign up with a new email** (or use test email)
2. **Check email** for confirmation link
3. **Click confirmation link** - should redirect to `https://maldhari.in`
4. **Verify** you're logged in and redirected to home page

## 📝 Current Code Changes

The code has been updated to:
- ✅ Include `emailRedirectTo` in signup requests
- ✅ Use `window.location.origin` for dynamic redirect URL
- ✅ Support multiple admin emails (including `maldhari.in@gmail.com`)

## 🎯 Admin Emails

Both of these emails now have admin access:
- `shyamjograna93@gmail.com`
- `maldhari.in@gmail.com`

Both can:
- Access `/admin` page
- Skip subscription requirement
- See admin link in header
