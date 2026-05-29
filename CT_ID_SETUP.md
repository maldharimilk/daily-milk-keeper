# 2Factor.in CT ID (Template ID) Setup Guide

## ✅ What is CT ID?

**CT ID** = **Content Template ID** (also called DLT Template ID)

For transactional SMS in India, you **MUST** register a template with DLT (Distributed Ledger Technology) and get it approved. This CT ID is required to send SMS.

## 🔍 How to Get Your CT ID

### Step 1: Login to 2Factor.in Dashboard
1. Go to: https://2factor.in/CP/Dashboard_list.php
2. Login with your credentials

### Step 2: Find Your Template/CT ID
Look for:
- **"Templates"** section
- **"DLT Templates"** section
- **"Content Template ID"** or **"CT ID"**
- **"API Settings"** → Template ID

### Step 3: If You Don't Have a Template Yet

1. **Create a Template:**
   - Go to Templates section
   - Create new template
   - Example template text: `Your OTP for Maldhari Milk Management is {#} Valid for 5 minutes.`
   - Submit for DLT approval

2. **Wait for Approval:**
   - DLT approval can take 1-3 days
   - Once approved, you'll get a CT ID

3. **Note the CT ID:**
   - It will look like: `1234567890123456` (usually 16 digits)
   - Or a name like: `MaldhariOTP`

## 📝 Add CT ID to Vercel

### Step 1: Get Your CT ID
- From 2Factor.in dashboard
- Copy the exact CT ID/Template ID

### Step 2: Add to Vercel Environment Variables

1. Go to: Vercel Dashboard → Your Project → Settings → Environment Variables
2. Add new variable:

   **Variable:**
   - **Name**: `SMS_TEMPLATE_ID` (or `SMS_CT_ID`)
   - **Value**: `YOUR_CT_ID_FROM_DASHBOARD`
   - **Environments**: ✅ Production, ✅ Preview, ✅ Development

3. **Redeploy** after adding

## 🔧 Current Code

The code now supports CT ID:
- Uses `SMS_TEMPLATE_ID` environment variable
- Falls back to `MaldhariOTP` if not set
- **But you MUST use your actual CT ID for production!**

## ⚠️ Important Notes

1. **Without CT ID:** SMS might fail or get blocked
2. **With Wrong CT ID:** SMS will fail
3. **Template Must Match:** The template text in dashboard must match what you're sending
4. **DLT Approval Required:** For India, all transactional SMS needs DLT approval

## ✅ Quick Checklist

- [ ] Login to 2Factor.in dashboard
- [ ] Find your CT ID/Template ID
- [ ] Add `SMS_TEMPLATE_ID` to Vercel environment variables
- [ ] Redeploy on Vercel
- [ ] Test OTP sending

## 🆘 If You Can't Find CT ID

1. **Check 2Factor.in Support:**
   - Email: support@2factor.in
   - Ask: "What is my CT ID for transactional SMS?"

2. **Check Dashboard Sections:**
   - API Settings
   - Templates
   - DLT Templates
   - Transactional SMS Settings

3. **Create New Template:**
   - If you don't have one, create it
   - Wait for DLT approval
   - Use the approved CT ID

## 📞 Need Help?

Share:
- Screenshot of your 2Factor.in dashboard
- What sections you see
- Any error messages

I'll help you find the CT ID!
