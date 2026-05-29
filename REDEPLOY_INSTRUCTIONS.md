# Redeploy Instructions - Vercel

## ✅ Environment Variables Added!

You've successfully added:
- ✅ `SMS_PROVIDER` = `2FACTOR`
- ✅ `SMS_API_KEY` = `03d8448b-ed90-11f0-a6b2-0200cd936042`
- ✅ `VITE_SUPABASE_URL` (already set)
- ✅ `VITE_SUPABASE_ANON_KEY` (already set)

## 🚀 Now Redeploy Your App

### Step 1: Go to Deployments
1. In Vercel Dashboard, click **"Deployments"** tab
2. You'll see your latest deployment

### Step 2: Redeploy
1. Find the latest deployment
2. Click the **"..."** (three dots) menu on the right
3. Click **"Redeploy"**
4. Confirm the redeploy

### Step 3: Wait for Build
- Build will take 2-3 minutes
- You'll see build progress
- Wait for "Ready" status

### Step 4: Test OTP
1. Visit: `maldhari.in`
2. Enter mobile number (e.g., `9825963117`)
3. Click "Send OTP"
4. **Real SMS should arrive on your phone!** 📱

## 🔍 If OTP Still Not Received

### Check Vercel Function Logs:
1. Go to: Vercel Dashboard → Your Project → **Functions**
2. Click on **`/api/send-otp`**
3. Check **"Logs"** tab
4. Look for:
   - `📱 Calling 2Factor.in API for {mobile}`
   - `2Factor.in Response: {...}`
   - Any error messages

### Check 2Factor.in Dashboard:
1. Login: https://2factor.in/CP/Dashboard_list.php
2. Check:
   - Account balance (need credits)
   - Transaction logs
   - Delivery status

### Common Issues:
- **No balance in 2Factor.in** → Add credits
- **API key invalid** → Verify in 2Factor.in dashboard
- **Mobile format wrong** → Should be 10 digits (no +91)
- **Function not deployed** → Make sure redeploy completed

## ✅ After Redeploy

Once redeployed, test immediately:
- The OTP should arrive via SMS
- If not, check Vercel logs for errors
- Share logs if you need help debugging
