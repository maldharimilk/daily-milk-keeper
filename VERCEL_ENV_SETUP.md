# Vercel Environment Variables Setup - 2Factor.in + DLT

## ✅ Your Credentials

- **2Factor.in API Key**: `03d8448b-ed90-11f0-a6b2-0200cd936042`
- **DLT Template ID**: `[PLEASE PROVIDE YOUR HEADER TEMPLATE API ID]`

## 🚀 Setup Instructions

### Step 1: Get Your DLT Template ID

1. Login to 2Factor.in Dashboard: https://2factor.in/CP/Dashboard_list.php
2. Go to **Templates** or **DLT Templates** section
3. Find your **Header Template API ID** (also called CT ID or Template ID)
4. Copy it exactly (it might be numbers like `1234567890123456` or a name)

### Step 2: Add Environment Variables in Vercel

1. Go to: **Vercel Dashboard** → Your Project → **Settings** → **Environment Variables**

2. Add these 4 variables (one by one):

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
   Value: [YOUR_DLT_TEMPLATE_ID_HERE]
   Environments: ✅ Production, ✅ Preview, ✅ Development
   ```

   **Variable 4 (Optional):**
   ```
   Name: SMS_SENDER_ID
   Value: MALDHARI
   Environments: ✅ Production, ✅ Preview, ✅ Development
   ```

### Step 3: Redeploy

1. Go to **Deployments** tab
2. Click **"..."** on latest deployment
3. Click **"Redeploy"**
4. Wait 2-3 minutes

### Step 4: Test

1. Visit your website
2. Enter mobile number
3. Click "Send OTP"
4. Check if SMS is received! 📱

## ⚠️ Important

**You MUST provide your DLT Template ID** before this will work!

The DLT Template ID is the "Header Template API ID" you mentioned you have. Please share it so I can complete the setup.

## 📍 Where to Find DLT Template ID

In 2Factor.in Dashboard, look for:
- **Templates** section
- **DLT Templates** section  
- **Content Template ID** or **CT ID**
- **Header Template API ID**
- **API Settings** → Template ID

It will be shown next to your approved DLT template.
