# Quick Vercel Setup - Copy & Paste Ready

## ✅ What You Have

- **API Key**: `03d8448b-ed90-11f0-a6b2-0200cd936042` ✅
- **DLT Template ID**: `[NEEDED - Please provide your Header Template API ID]` ⏳

## 📋 Exact Environment Variables for Vercel

Go to: **Vercel Dashboard** → Your Project → **Settings** → **Environment Variables**

Add these 4 variables:

### 1. SMS Provider
```
SMS_PROVIDER
2FACTOR
✅ Production, ✅ Preview, ✅ Development
```

### 2. API Key
```
SMS_API_KEY
03d8448b-ed90-11f0-a6b2-0200cd936042
✅ Production, ✅ Preview, ✅ Development
```

### 3. DLT Template ID (REQUIRED - Please provide!)
```
SMS_TEMPLATE_ID
[YOUR_DLT_TEMPLATE_ID_HERE]
✅ Production, ✅ Preview, ✅ Development
```

### 4. Sender ID (Optional)
```
SMS_SENDER_ID
MALDHARI
✅ Production, ✅ Preview, ✅ Development
```

## 🔍 How to Find Your DLT Template ID

1. Login to: https://2factor.in/CP/Dashboard_list.php
2. Look for:
   - **Templates** section
   - **DLT Templates** section
   - **Content Template ID** or **CT ID**
   - **Header Template API ID**
3. Copy the exact ID (it might be numbers or text)

## ⚠️ Important

**Without the DLT Template ID, SMS will not work!**

Please share your DLT Template ID (Header Template API ID) so I can complete the setup.

## 🚀 After Adding Variables

1. **Redeploy** your app (Deployments → ... → Redeploy)
2. **Test** OTP sending
3. **Check** if SMS is received on mobile
