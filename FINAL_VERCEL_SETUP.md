# ✅ Complete Vercel Setup - Ready to Deploy!

## 🎯 Your Complete Credentials

- **2Factor.in API Key**: `03d8448b-ed90-11f0-a6b2-0200cd936042`
- **DLT Template ID (CT ID)**: `1707176829856100726`
- **PE ID**: `1701176804294806823`
- **Sender ID**: `MALDHR`
- **Template Name**: `OTPMSG`
- **Template Content**: `Your OTP for Maldhari login is {#var#}. Do not share with anyone. MALDHR`
- **Status**: ✅ Approved
- **SMS Provider**: `2FACTOR`

## 🚀 Step-by-Step Setup in Vercel

### Step 1: Go to Environment Variables

1. Open: **Vercel Dashboard** → Your Project
2. Click: **Settings** → **Environment Variables**

### Step 2: Add These 4 Variables

Add each variable one by one:

---

**Variable 1: SMS Provider**
```
Name: SMS_PROVIDER
Value: 2FACTOR
Environments: ✅ Production, ✅ Preview, ✅ Development
```

**Variable 2: API Key**
```
Name: SMS_API_KEY
Value: 03d8448b-ed90-11f0-a6b2-0200cd936042
Environments: ✅ Production, ✅ Preview, ✅ Development
```

**Variable 3: DLT Template ID**
```
Name: SMS_TEMPLATE_ID
Value: 1707176829856100726
Environments: ✅ Production, ✅ Preview, ✅ Development
```

**Variable 4: Sender ID**
```
Name: SMS_SENDER_ID
Value: MALDHR
Environments: ✅ Production, ✅ Preview, ✅ Development
```

---

### Step 3: Redeploy Your App

1. Go to **Deployments** tab
2. Click **"..."** (three dots) on the latest deployment
3. Click **"Redeploy"**
4. Wait 2-3 minutes for deployment to complete

### Step 4: Test OTP

1. Visit your website: `maldhari.in`
2. Go to Login page
3. Enter a mobile number (10 digits, e.g., `9825963117`)
4. Click **"Send OTP"**
5. **Check your phone** - you should receive an SMS with OTP! 📱
6. Enter the OTP to verify

## ✅ Verification

After redeploying, test:
- [ ] OTP SMS is received on mobile
- [ ] OTP verification works
- [ ] User can complete registration/login

## 🔧 How It Works

When user clicks "Send OTP":
1. Frontend calls `/api/send-otp`
2. API generates 6-digit OTP
3. API calls 2Factor.in: `https://2factor.in/API/V1/03d8448b-ed90-11f0-a6b2-0200cd936042/SMS/+91{mobile}/AUTOGEN2/1707176829856100726`
4. 2Factor.in sends SMS using your DLT-approved template
5. User receives OTP on phone
6. User enters OTP to verify

## 🆘 Troubleshooting

**SMS not received?**
- Check 2Factor.in dashboard for account balance
- Verify all environment variables are set correctly
- Check Vercel function logs (Deployments → Function Logs)
- Ensure mobile number is 10 digits (no +91)

**API Error?**
- Verify environment variables in Vercel (check for typos)
- Ensure app is redeployed after adding variables
- Check 2Factor.in dashboard for API status

**DLT Template Error?**
- Verify template ID `1707176829856100726` is correct
- Check if template is approved in DLT portal
- Ensure template is active in 2Factor.in dashboard

## 📝 Summary

**All set!** Just add the 4 environment variables above in Vercel, redeploy, and test!

Your SMS/OTP system will now send real SMS messages using your DLT-approved template. 🎉
