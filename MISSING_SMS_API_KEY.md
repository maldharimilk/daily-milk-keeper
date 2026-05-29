# ⚠️ Missing Environment Variable: SMS_API_KEY

## 🔍 Problem

You have these variables set:
- ✅ `SMS_PROVIDER` = 2FACTOR
- ✅ `SMS_TEMPLATE_ID` = 1707176829856100726
- ✅ `SMS_SENDER_ID` = MALDHR
- ❌ **`SMS_API_KEY` = MISSING!**

Without `SMS_API_KEY`, the API cannot authenticate with 2Factor.in, so OTP cannot be sent.

## ✅ Solution

### Add SMS_API_KEY in Vercel

1. Go to: **Vercel Dashboard** → Your Project → **Settings** → **Environment Variables**

2. Click **"Add New"**

3. Add this variable:

   **Name:**
   ```
   SMS_API_KEY
   ```

   **Value:**
   ```
   03d8448b-ed90-11f0-a6b2-0200cd936042
   ```

   **Environments:**
   - ✅ Production
   - ✅ Preview
   - ✅ Development

4. Click **"Save"**

### After Adding, Redeploy

**CRITICAL:** After adding `SMS_API_KEY`, you **MUST** redeploy:

1. Go to **Deployments** tab
2. Click **"..."** (three dots) on the latest deployment
3. Click **"Redeploy"**
4. Wait 2-3 minutes for deployment to complete

### Verify All Variables

After redeploying, you should have **4 variables**:

1. ✅ `SMS_PROVIDER` = `2FACTOR`
2. ✅ `SMS_API_KEY` = `03d8448b-ed90-11f0-a6b2-0200cd936042` ← **ADD THIS!**
3. ✅ `SMS_TEMPLATE_ID` = `1707176829856100726`
4. ✅ `SMS_SENDER_ID` = `MALDHR`

## 🧪 Test After Redeploy

1. Clear browser cache (Ctrl+Shift+R)
2. Try sending OTP
3. Check if SMS is received on your phone

## ✅ Expected Result

After adding `SMS_API_KEY` and redeploying:
- ✅ OTP will be sent via SMS
- ✅ No OTP shown on website
- ✅ User receives SMS: "Your OTP for Maldhari login is 123456. Do not share with anyone. MALDHR"
