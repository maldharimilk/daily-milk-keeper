# 2Factor.in SMS Setup - Complete Guide

## ✅ Your 2Factor.in Credentials

- **Phone Number**: 9825963117
- **Email**: maldhari.in@gmail.com
- **API Key**: 03d8448b-ed90-11f0-a6b2-0200cd936042
- **Dashboard**: https://2factor.in/CP/Dashboard_list.php

## 🚀 Setup Steps for Vercel

### Step 1: Add Environment Variables in Vercel

1. Go to your Vercel project dashboard
2. Click **Settings** → **Environment Variables**
3. Add these variables:

   **Variable 1:**
   - **Name**: `SMS_PROVIDER`
   - **Value**: `2FACTOR`
   - **Environments**: ✅ Production, ✅ Preview, ✅ Development

   **Variable 2:**
   - **Name**: `SMS_API_KEY`
   - **Value**: `03d8448b-ed90-11f0-a6b2-0200cd936042`
   - **Environments**: ✅ Production, ✅ Preview, ✅ Development

   **Variable 3 (Optional):**
   - **Name**: `SMS_SENDER_ID`
   - **Value**: `MALDHARI`
   - **Environments**: ✅ Production, ✅ Preview, ✅ Development

### Step 2: Redeploy Your App

1. After adding environment variables, go to **Deployments** tab
2. Click the **"..."** menu on latest deployment
3. Click **"Redeploy"**
4. Wait 2-3 minutes for deployment to complete

### Step 3: Test OTP

1. Visit your website: `maldhari.in`
2. Enter mobile number
3. Click "Send OTP"
4. **Real OTP will be sent to the mobile number via SMS!**
5. Enter the OTP received on phone
6. Complete registration

## 📱 How It Works

- When user clicks "Send OTP"
- API calls 2Factor.in service
- 2Factor.in sends SMS to the mobile number
- User receives OTP on their phone
- User enters OTP to verify

## 🔧 API Endpoint

The API endpoint `/api/send-otp` is already configured to use 2Factor.in:
- Endpoint: `https://2factor.in/API/V1/{API_KEY}/SMS/+91{MOBILE}/{OTP}/Maldhari%20OTP`
- Method: GET
- Returns: Success status

## ✅ Verification

After redeploying with environment variables:
1. Test on your live site
2. Enter a mobile number
3. Check if SMS is received
4. If SMS is received → ✅ Working!
5. If not → Check 2Factor.in dashboard for balance/status

## 💰 2Factor.in Account

- Check your account balance: https://2factor.in/CP/Dashboard_list.php
- Make sure you have sufficient balance for SMS
- Each OTP SMS costs approximately ₹0.10-0.20 (check your plan)

## 🆘 Troubleshooting

**SMS not received?**
- Check 2Factor.in dashboard for account balance
- Verify API key is correct
- Check if mobile number format is correct (10 digits, no +91)
- Check 2Factor.in logs in dashboard

**API Error?**
- Verify environment variables are set correctly in Vercel
- Check Vercel function logs
- Ensure API key is active in 2Factor.in

## 📝 Notes

- OTPs are valid for 5 minutes
- Rate limiting: Check 2Factor.in for limits
- SMS delivery may take 10-30 seconds
