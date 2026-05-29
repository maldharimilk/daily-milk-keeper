# 2Factor.in + DLT Setup - Complete Configuration Guide

## ✅ What You Have

- ✅ Registered in DLT (Distributed Ledger Technology)
- ✅ Mapped with 2Factor.in
- ✅ Header Template API ID (DLT Template ID / CT ID)

## 📋 Information Needed

Please provide:

1. **Your 2Factor.in API Key**
   - From: https://2factor.in/CP/Dashboard_list.php
   - (If you have: `03d8448b-ed90-11f0-a6b2-0200cd936042`, confirm if this is still valid)

2. **Your DLT Template ID (Header Template API ID)**
   - This is the ID you just mentioned you have
   - It might look like: `1234567890123456` (16 digits) or a name like `MaldhariOTP`
   - Copy it exactly as shown in your 2Factor.in dashboard

## 🚀 Step-by-Step Setup

### Step 1: Add Environment Variables in Vercel

1. Go to: **Vercel Dashboard** → Your Project → **Settings** → **Environment Variables**

2. Add/Update these 3 variables:

   **Variable 1:**
   - **Name**: `SMS_PROVIDER`
   - **Value**: `2FACTOR`
   - **Environments**: ✅ Production, ✅ Preview, ✅ Development

   **Variable 2:**
   - **Name**: `SMS_API_KEY`
   - **Value**: `YOUR_2FACTOR_API_KEY` (replace with your actual API key)
   - **Environments**: ✅ Production, ✅ Preview, ✅ Development

   **Variable 3:**
   - **Name**: `SMS_TEMPLATE_ID`
   - **Value**: `YOUR_DLT_TEMPLATE_ID` (replace with your Header Template API ID)
   - **Environments**: ✅ Production, ✅ Preview, ✅ Development

   **Variable 4 (Optional):**
   - **Name**: `SMS_SENDER_ID`
   - **Value**: `MALDHARI`
   - **Environments**: ✅ Production, ✅ Preview, ✅ Development

### Step 2: Redeploy Your App

1. After adding environment variables, go to **Deployments** tab
2. Click the **"..."** menu on the latest deployment
3. Click **"Redeploy"**
4. Wait 2-3 minutes for deployment to complete

### Step 3: Test OTP

1. Visit your website
2. Enter a mobile number
3. Click "Send OTP"
4. **Real OTP will be sent via SMS!** 📱
5. Enter the OTP received on phone
6. Complete registration

## 🔧 How It Works

The API endpoint `/api/send-otp` will:
1. Generate a 6-digit OTP
2. Call 2Factor.in API with your DLT Template ID
3. 2Factor.in sends SMS to the mobile number using your approved DLT template
4. User receives OTP on their phone
5. User enters OTP to verify

## 📱 API Endpoint Details

**2Factor.in API Format:**
```
GET https://2factor.in/API/V1/{API_KEY}/SMS/+91{MOBILE}/AUTOGEN2/{TEMPLATE_ID}
```

**Example:**
```
GET https://2factor.in/API/V1/03d8448b-ed90-11f0-a6b2-0200cd936042/SMS/+919825963117/AUTOGEN2/YOUR_TEMPLATE_ID
```

## ✅ Verification Checklist

After redeploying:
- [ ] Environment variables added in Vercel
- [ ] App redeployed
- [ ] Test OTP sending on live site
- [ ] SMS received on mobile phone
- [ ] OTP verification working

## 🆘 Troubleshooting

**SMS not received?**
- Check 2Factor.in dashboard for account balance
- Verify API key is correct
- Verify DLT Template ID is correct
- Check if mobile number format is correct (10 digits, no +91)
- Check 2Factor.in logs in dashboard
- Ensure DLT template is approved and active

**API Error?**
- Verify all environment variables are set correctly in Vercel
- Check Vercel function logs (Deployments → Function Logs)
- Ensure API key is active in 2Factor.in
- Ensure DLT Template ID matches exactly (case-sensitive)

**DLT Template Issues?**
- Verify template is approved in DLT portal
- Check template status in 2Factor.in dashboard
- Ensure template text matches DLT registration
- Contact 2Factor.in support if template is rejected

## 📞 Next Steps

**Please provide:**
1. Your 2Factor.in API Key (confirm if `03d8448b-ed90-11f0-a6b2-0200cd936042` is still valid)
2. Your DLT Template ID (Header Template API ID)

Once you provide these, I'll create a ready-to-use configuration file!
