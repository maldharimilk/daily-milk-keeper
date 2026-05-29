# Troubleshooting: OTP Not Sending via SMS

## 🔍 Problem

OTP is showing on the website with message "SMS service not configured" instead of being sent via SMS.

## ✅ Solution Steps

### Step 1: Check Vercel Environment Variables

1. Go to **Vercel Dashboard** → Your Project → **Settings** → **Environment Variables**

2. Verify these 4 variables are set:

   **Variable 1:**
   ```
   Name: SMS_PROVIDER
   Value: 2FACTOR
   Environments: ✅ Production, ✅ Preview, ✅ Development
   ```

   **Variable 2:**
   ```
   Name: SMS_API_KEY
   Value: 03d8448b-ed90-11f0-a6b2-0200cd936042
   Environments: ✅ Production, ✅ Preview, ✅ Development
   ```

   **Variable 3:**
   ```
   Name: SMS_TEMPLATE_ID
   Value: 1707176829856100726
   Environments: ✅ Production, ✅ Preview, ✅ Development
   ```

   **Variable 4:**
   ```
   Name: SMS_SENDER_ID
   Value: MALDHR
   Environments: ✅ Production, ✅ Preview, ✅ Development
   ```

### Step 2: Redeploy After Adding Variables

**IMPORTANT:** After adding/updating environment variables, you **MUST** redeploy:

1. Go to **Deployments** tab
2. Click **"..."** on latest deployment
3. Click **"Redeploy"**
4. Wait 2-3 minutes

**⚠️ Environment variables only take effect after redeployment!**

### Step 3: Check Vercel Function Logs

1. Go to **Deployments** → Latest deployment
2. Click **"Functions"** tab
3. Click on **`/api/send-otp`** function
4. Check the logs for:
   - `🔧 SMS Provider: 2FACTOR`
   - `🔧 SMS_API_KEY: SET` (should say "SET", not "NOT SET")
   - `🔧 SMS_TEMPLATE_ID: 1707176829856100726` (should show your template ID)
   - Any error messages

### Step 4: Test Again

1. Clear browser cache (Ctrl+Shift+R)
2. Try sending OTP again
3. Check if SMS is received

## 🆘 Common Issues

### Issue 1: "SMS service not configured" Message

**Cause:** Environment variables not set or not redeployed

**Fix:**
1. Verify all 4 environment variables are added in Vercel
2. **Redeploy** your app (critical step!)
3. Wait for deployment to complete
4. Test again

### Issue 2: Variables Set But Still Not Working

**Possible Causes:**
- Variables added but app not redeployed
- Wrong variable names (case-sensitive!)
- Variables added to wrong environment (Production vs Preview)

**Fix:**
1. Double-check variable names are **exact**:
   - `SMS_PROVIDER` (not `sms_provider`)
   - `SMS_API_KEY` (not `SMS_APIKEY`)
   - `SMS_TEMPLATE_ID` (not `SMS_TEMPLATEID`)
2. Ensure all variables are enabled for **Production** environment
3. **Redeploy** after any changes

### Issue 3: API Key or Template ID Wrong

**Check:**
- API Key: `03d8448b-ed90-11f0-a6b2-0200cd936042`
- Template ID: `1707176829856100726`
- No extra spaces or quotes in values

### Issue 4: 2Factor.in Account Issues

**Check:**
1. Login to 2Factor.in: https://2factor.in/CP/Dashboard_list.php
2. Verify account has balance
3. Check if template `1707176829856100726` is **Approved** and **Active**
4. Check API key is active

## 📝 Verification Checklist

After setting up, verify:

- [ ] All 4 environment variables added in Vercel
- [ ] Variables enabled for Production environment
- [ ] App **redeployed** after adding variables
- [ ] Deployment completed successfully
- [ ] Tested OTP sending
- [ ] Checked Vercel function logs for errors
- [ ] 2Factor.in account has balance
- [ ] DLT template is approved

## 🔧 Debug Steps

1. **Check Vercel Logs:**
   - Go to Deployments → Functions → `/api/send-otp`
   - Look for log messages starting with `📱` or `🔧`
   - Check for error messages

2. **Check Browser Console:**
   - Open browser DevTools (F12)
   - Go to Console tab
   - Look for API errors

3. **Test API Directly:**
   - Check if `/api/send-otp` endpoint is accessible
   - Verify it's not returning 404

## 📞 Still Not Working?

If still not working after all steps:

1. **Share Vercel Function Logs:**
   - Copy the logs from `/api/send-otp` function
   - Look for error messages

2. **Verify 2Factor.in:**
   - Check account balance
   - Test sending SMS from 2Factor.in dashboard
   - Verify template is active

3. **Check Network:**
   - Ensure mobile number is correct (10 digits)
   - Try with different mobile number
   - Check if SMS is being blocked by carrier

## ✅ Expected Behavior

When working correctly:
- ✅ OTP is sent via SMS (not shown on website)
- ✅ User receives SMS: "Your OTP for Maldhari login is 123456. Do not share with anyone. MALDHR"
- ✅ No OTP displayed on website
- ✅ Vercel logs show: "OTP sent successfully via SMS"
