# ✅ Correct Login Flow Implementation

## 🎯 What Was Fixed

The login flow now works correctly:
- **First time (Registration)**: Mobile → OTP → Name + PIN → Account created
- **Next time (Login)**: Mobile → PIN → Login (NO OTP)
- **OTP only for**: New users or "Forgot PIN"

## 📁 New API Endpoints Created

### 1. `/api/check-user.ts`
- Checks if user exists in Supabase
- Returns `{ exists: boolean, hasPin: boolean }`
- Used before sending OTP

### 2. `/api/verify-otp-and-register.ts`
- Verifies OTP via 2Factor.in VERIFY3
- Creates user in Supabase with hashed PIN
- Used only for new user registration

### 3. `/api/login-with-pin.ts`
- Verifies PIN and logs in user
- Returns user data
- Used for existing users (NO OTP)

## 🔄 Frontend Flow

### Screen 1: Enter Mobile
1. User enters mobile number
2. Clicks "Continue" → Calls `/api/check-user`
   - If `exists: false` → Send OTP (registration)
   - If `exists: true` → Show PIN input (login)
3. Clicks "Login" → Calls `/api/check-user`
   - If `exists: true` → Show PIN input
   - If `exists: false` → Show error message

### Screen 2A: New User (Registration)
1. Enter OTP → Verify via `/api/verify-otp`
2. Enter Name + Set PIN → Call `/api/verify-otp-and-register`
3. Account created → Login automatically

### Screen 2B: Existing User (Login)
1. Enter PIN → Call `/api/login-with-pin`
2. Login successful → Redirect to dashboard

## 🗄️ Supabase Setup Required

### Step 1: Ensure `users` table has `password_hash` column

Run this SQL in Supabase SQL Editor:

```sql
-- Check if password_hash column exists
SELECT column_name 
FROM information_schema.columns 
WHERE table_name = 'users' 
AND column_name = 'password_hash';

-- If it doesn't exist, add it:
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS password_hash TEXT;

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_users_mobile_password 
ON users(mobile, password_hash) 
WHERE password_hash IS NOT NULL;
```

### Step 2: Verify RLS Policies

The APIs use `SUPABASE_SERVICE_ROLE_KEY` which bypasses RLS, so no policy changes needed for these APIs.

However, ensure your `users` table has proper RLS if you want frontend to read user data:

```sql
-- Allow users to read their own data
CREATE POLICY "Users can read own data" ON users
  FOR SELECT USING (auth.uid()::text = mobile);
```

## 🔑 Environment Variables (Vercel)

Make sure these are set in Vercel:

```
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ... (service role key, NOT anon key)
SMS_API_KEY=your_2factor_key
SMS_TEMPLATE_ID=your_ct_id
SMS_SENDER_ID=MALDHR
```

## ✅ Testing Checklist

1. **New User Registration**:
   - Enter mobile number → Click "Continue"
   - Should receive OTP
   - Enter OTP → Enter Name + PIN
   - Should register and login

2. **Existing User Login**:
   - Enter mobile number → Click "Login"
   - Should show PIN input (NO OTP)
   - Enter PIN → Should login

3. **Existing User via Continue**:
   - Enter mobile number → Click "Continue"
   - Should show PIN input (NO OTP)
   - Enter PIN → Should login

## 🚨 Important Notes

1. **PIN Hashing**: PINs are hashed using SHA-256 (same as frontend) before storing in Supabase
2. **OTP Verification**: Uses 2Factor.in VERIFY3 endpoint (for AUTOGEN OTPs)
3. **Service Role Key**: Backend APIs use service role key to bypass RLS
4. **No Local OTP Storage**: OTPs are verified via 2Factor.in, not stored locally

## 📱 Mobile App Later

When building mobile app:
- Use same APIs (`/api/check-user`, `/api/login-with-pin`, `/api/verify-otp-and-register`)
- Same Supabase database
- Same 2Factor.in OTP service
- No code rewrite needed!
