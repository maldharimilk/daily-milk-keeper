# How to Check Vercel Logs for SMS Issue

## ✅ All Environment Variables Are Set

You have:
- ✅ `SMS_PROVIDER` = `2FACTOR`
- ✅ `SMS_API_KEY` = `03d8448b-ed90-11f0-a6b2-0200cd936042`
- ✅ `SMS_TEMPLATE_ID` = `1707176829856100726`
- ✅ `SMS_SENDER_ID` = `MALDHR`

## 🔍 Step 1: Check If App Was Redeployed

**IMPORTANT:** If you added `SMS_TEMPLATE_ID` or `SMS_SENDER_ID` recently, you **MUST** redeploy:

1. Go to **Vercel Dashboard** → Your Project → **Deployments**
2. Check the **latest deployment date**
3. If it's older than when you added the variables, **redeploy**:
   - Click **"..."** on latest deployment
   - Click **"Redeploy"**
   - Wait 2-3 minutes

## 🔍 Step 2: Check Vercel Function Logs

1. Go to **Vercel Dashboard** → Your Project → **Deployments**
2. Click on the **latest deployment**
3. Click **"Functions"** tab
4. Find and click on **`/api/send-otp`** function
5. Look for log messages

### What to Look For:

**Good Signs:**
```
🔧 SMS Provider: 2FACTOR
🔧 SMS_API_KEY: SET
🔧 SMS_TEMPLATE_ID: 1707176829856100726
📱 Calling 2Factor.in API for 9825963117
📱 API URL: https://2factor.in/API/V1/***/SMS/+919825963117/AUTOGEN2/1707176829856100726
2Factor.in Raw Response: {"Status":"Success","Details":"..."}
2Factor.in Parsed Response: { Status: 'Success', Details: '...' }
```

**Bad Signs:**
```
❌ SMS_API_KEY not configured
❌ SMS_TEMPLATE_ID not configured
2Factor.in Response is not JSON: ...
2Factor.in Error: ...
```

## 🔍 Step 3: Test OTP and Check Logs in Real-Time

1. **Open Vercel logs** (as described above)
2. **Keep the logs page open**
3. **Go to your website** and try sending OTP
4. **Watch the logs** in real-time to see what happens

## 📋 Common Issues and Fixes

### Issue 1: "SMS_API_KEY: NOT SET" in logs

**Cause:** App not redeployed after adding variable

**Fix:**
1. Redeploy the app
2. Wait for deployment to complete
3. Test again

### Issue 2: "2Factor.in Response is not JSON"

**Cause:** 2Factor.in API returned an error (HTML or plain text)

**Check:**
- Look at the "Raw Response" in logs
- It might show an error message from 2Factor.in
- Common errors:
  - "Invalid API Key"
  - "Template not found"
  - "Insufficient balance"

**Fix:**
- Check 2Factor.in dashboard for account balance
- Verify API key is correct
- Verify template ID is correct

### Issue 3: "Status: Error" in response

**Cause:** 2Factor.in API call failed

**Check:**
- Look at "Details" in the response
- Common errors:
  - "Invalid Template ID"
  - "Template not approved"
  - "DLT registration issue"

**Fix:**
- Verify template ID `1707176829856100726` is correct
- Check 2Factor.in dashboard - ensure template is "Approved"
- Contact 2Factor.in support if needed

### Issue 4: No logs appearing

**Cause:** Function not being called or deployment issue

**Fix:**
1. Verify the deployment is successful
2. Check if `/api/send-otp` function exists
3. Try redeploying

## 🧪 Quick Test

1. **Send OTP** from your website
2. **Immediately check Vercel logs**
3. **Copy the log output** and share it if you need help

## 📞 What to Share If Still Not Working

If OTP still not sending, share:

1. **Vercel Function Logs** (from `/api/send-otp`)
   - Copy the entire log output
   - Look for lines starting with `📱`, `🔧`, `❌`, or `2Factor.in`

2. **2Factor.in Dashboard Status:**
   - Account balance
   - Template status (should be "Approved")
   - Any error messages

3. **When you last redeployed:**
   - Date and time of last deployment
