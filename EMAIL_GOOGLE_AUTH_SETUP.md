# Email/Google Authentication Setup Guide

## ✅ What's New?

The app now supports **three authentication methods**:
1. **Email/Password** - Sign up and login with email
2. **Google OAuth** - Sign in with Google account
3. **Mobile OTP** - Original mobile number + OTP (existing method)

## 🚀 Setup Steps

### Step 1: Update Supabase Database Schema

1. Go to your Supabase project: https://supabase.com/dashboard
2. Navigate to **SQL Editor**
3. Run the migration script:

```sql
-- Add email and auth_provider columns to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_provider TEXT CHECK (auth_provider IN ('email', 'google', 'mobile'));
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email) WHERE email IS NOT NULL;
```

Or use the file: `supabase-add-email-auth.sql`

### Step 2: Enable Email Authentication in Supabase

1. Go to **Authentication** → **Providers** in Supabase dashboard
2. Ensure **Email** provider is **enabled**
3. Configure email settings:
   - **Confirm email**: Optional (recommended for production)
   - **Secure email change**: Enabled
   - **Double confirm email changes**: Enabled (optional)

### Step 3: Enable Google OAuth (Optional but Recommended)

1. Go to **Authentication** → **Providers** in Supabase dashboard
2. Click on **Google** provider
3. Toggle **Enable Google provider**
4. **Get Google OAuth credentials**:
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create a new project or select existing
   - Enable **Google+ API**
   - Go to **Credentials** → **Create Credentials** → **OAuth 2.0 Client ID**
   - Application type: **Web application**
   - Authorized redirect URIs: Add your Supabase redirect URL:
     ```
     https://<your-project-ref>.supabase.co/auth/v1/callback
     ```
     - Find your project ref in Supabase: Settings → API → Project URL
   - Copy **Client ID** and **Client Secret**

5. **Add to Supabase**:
   - Paste **Client ID** in Supabase Google provider settings
   - Paste **Client Secret** in Supabase Google provider settings
   - Click **Save**

6. **Add to Vercel** (for production):
   - Go to Vercel project settings → Environment Variables
   - Add redirect URL as allowed origin in Google Cloud Console

### Step 4: Configure Site URL (Important!)

1. Go to **Authentication** → **URL Configuration** in Supabase
2. Set **Site URL** to your production domain:
   - Example: `https://maldhari.in`
   - Or localhost for development: `http://localhost:5173`
3. Add **Redirect URLs**:
   - Production: `https://maldhari.in/**`
   - Local: `http://localhost:5173/**`
   - Vercel preview: `https://*.vercel.app/**`

### Step 5: Update Environment Variables (If Needed)

If you haven't already, ensure these are set in Vercel:

```env
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

## 📱 How It Works

### Email/Password Authentication
- Users can sign up with email and password
- Password must be at least 6 characters
- Email verification can be enabled (optional)
- Users can sign in with email/password

### Google OAuth
- Users click "Continue with Google"
- Redirected to Google for authentication
- After approval, redirected back to app
- User automatically logged in

### Mobile OTP (Existing)
- Original mobile-based authentication
- Uses OTP via SMS (2Factor.in)
- Works as before

## 🔧 Testing

### Local Testing

1. **Start dev server**:
   ```bash
   npm run dev
   ```

2. **Test Email Signup**:
   - Go to Login page
   - Select "Email" tab
   - Enter email and password
   - Sign up

3. **Test Google OAuth**:
   - Select "Google" tab
   - Click "Continue with Google"
   - Sign in with Google account
   - Should redirect back to app

4. **Test Mobile OTP**:
   - Select "Mobile OTP" tab
   - Enter mobile number
   - Complete OTP flow

### Production Testing

1. Deploy to Vercel
2. Test all three methods on live site
3. Verify redirect URLs work correctly
4. Check email verification (if enabled)

## ⚠️ Important Notes

1. **Email Verification**: 
   - Can be enabled in Supabase Auth settings
   - Users need to verify email before login (if enabled)
   - Or allow unverified emails (development)

2. **Google OAuth Redirect URL**:
   - Must match exactly in Google Cloud Console
   - Must include Supabase callback URL
   - Check Supabase logs if OAuth fails

3. **Site URL Configuration**:
   - Critical for OAuth redirects to work
   - Must match your actual domain
   - Add all redirect patterns

4. **User Data Storage**:
   - Email users stored with `email` field
   - Mobile users stored with `mobile` field only
   - `auth_provider` field indicates method used

## 🐛 Troubleshooting

### Google OAuth Not Working

1. **Check Redirect URL**:
   - Verify in Google Cloud Console
   - Must match Supabase callback URL
   - Format: `https://<project-ref>.supabase.co/auth/v1/callback`

2. **Check Site URL**:
   - In Supabase: Authentication → URL Configuration
   - Must match your domain
   - Add redirect URL patterns

3. **Check Environment Variables**:
   - Verify `VITE_SUPABASE_URL` is correct
   - Verify `VITE_SUPABASE_ANON_KEY` is correct

4. **Check Browser Console**:
   - Look for OAuth errors
   - Check network requests
   - Verify redirect is happening

### Email Signup Not Working

1. **Check Email Provider**:
   - Verify Email provider is enabled in Supabase
   - Check email confirmation settings
   - Check spam folder for verification emails

2. **Check Database Schema**:
   - Verify `email` column exists
   - Run migration script if needed

3. **Check Supabase Logs**:
   - Go to Logs → Auth Logs
   - Check for error messages

### Users Can't Login

1. **Check Auth Session**:
   - Verify Supabase session is active
   - Check localStorage for user data
   - Clear cache and try again

2. **Check Database**:
   - Verify user exists in `users` table
   - Check `auth_provider` field is set
   - Check email/mobile matches

## 📚 Additional Resources

- [Supabase Auth Docs](https://supabase.com/docs/guides/auth)
- [Google OAuth Setup](https://supabase.com/docs/guides/auth/social-login/auth-google)
- [Email Auth Setup](https://supabase.com/docs/guides/auth/auth-email)

## ✅ Quick Checklist

- [ ] Run `supabase-add-email-auth.sql` migration
- [ ] Enable Email provider in Supabase
- [ ] Enable Google provider in Supabase (optional)
- [ ] Configure Google OAuth credentials
- [ ] Set Site URL in Supabase
- [ ] Add redirect URLs
- [ ] Test email signup/login
- [ ] Test Google OAuth (if enabled)
- [ ] Test mobile OTP (existing)
- [ ] Deploy to production
- [ ] Test on live site

## 🎉 You're Done!

Users can now sign up/login using:
- ✅ Email/Password
- ✅ Google OAuth
- ✅ Mobile OTP

No more waiting for DLT approval! Email/Google authentication works immediately! 🚀
