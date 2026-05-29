# 2Factor.in SMS OTP Template Registration Guide

## 📋 What 2Factor.in Said

You received an email from 2Factor.in asking you to register your DLT-approved template in the **SMS OTP** section. This will give you a dedicated OTP API endpoint.

## ✅ Your Current DLT Template Details

| Field | Value |
|-------|-------|
| **Template Name** | `OTPMSG` |
| **Company Name** | `MALDHARI` |
| **Sender ID** | `MALDHR` |
| **Website** | `maldhari.in` |
| **Template Content** | `Your OTP for Maldhari login is XXXX . Do not share with anyone. MALDHR` |
| **Status** | ✅ **APPROVED** |
| **Created On** | 2026-01-16 |

**Important:** Notice the template uses `XXXX` (4 capital X's) as the OTP placeholder, not `{#var#}`.

## 🚀 Step-by-Step Registration

### Step 1: Login to 2Factor.in Dashboard

1. Go to: https://2factor.in/CP/Dashboard_list.php
2. Login with your credentials

### Step 2: Navigate to SMS OTP Section

1. Click on **"SMS OTP"** in the menu
2. Click on **"OTP Templates"**

### Step 3: Create New OTP Template

1. Click **"Create New OTP Template"** button
2. Fill in the form with these exact values:

   **Template Name:**
   ```
   OTPMSG
   ```

   **Sender ID:**
   ```
   MALDHR
   ```

   **Template Content:**
   ```
   Your OTP for Maldhari login is XXXX . Do not share with anyone. MALDHR
   ```
   
   **⚠️ Important:** Use `XXXX` (4 capital X's), not `{#var#}`

   **Company Name:**
   ```
   MALDHARI
   ```

   **Website:**
   ```
   maldhari.in
   ```

3. Click **"Submit"** or **"Create"**

### Step 4: Wait for Approval

- 2Factor.in will review and approve your template
- This usually takes a few hours to 1 day
- You'll receive an email when it's approved

### Step 5: Get OTP API Endpoint

- Once approved, 2Factor.in will send you:
  - **OTP API endpoint** (likely AUTOGEN2 or similar)
  - **Template ID** or **API details**
  - This will be sent to your registered email address

## 🔄 What Happens After Registration

Once you get the OTP API endpoint, you have two options:

### Option A: Use SMS OTP API (Recommended)

- Use the new OTP API endpoint from 2Factor.in
- This will likely be AUTOGEN2 format
- 2Factor.in generates the OTP automatically
- Use VERIFY3 for verification
- **Template uses `XXXX` placeholder**

### Option B: Keep Using R1 TRANS_SMS (Current)

- Continue using R1 TRANS_SMS API
- We generate OTP ourselves
- Use local verification
- **Template uses `{#var#}` placeholder**

## 📝 Current Code Status

**Current Implementation:**
- ✅ Using R1 TRANS_SMS API
- ✅ We generate OTP
- ✅ Local verification
- ✅ Works with DLT template

**After SMS OTP Registration:**
- We can switch to SMS OTP API endpoint
- 2Factor.in generates OTP
- Use VERIFY3 for verification
- Better integration with 2Factor.in system

## 🎯 Recommendation

1. **Register the template** in SMS OTP section (as 2Factor.in requested)
2. **Wait for approval** and API endpoint details
3. **Share the API endpoint** with me
4. **I'll update the code** to use the new endpoint

OR

1. **Keep using R1 TRANS_SMS** (current setup)
2. **Make sure template matches** - if DLT uses `XXXX`, update our message format

## ⚠️ Important Notes

1. **Template Format:** The email shows `XXXX` (4 capital X's), but your DLT template might use `{#var#}`. Make sure to match exactly what's in your DLT portal.

2. **Two Different Systems:**
   - **SMS OTP API:** Dedicated for OTP, uses `XXXX` placeholder
   - **R1 TRANS_SMS:** General transactional SMS, can use `{#var#}`

3. **Current Status:** Your R1 TRANS_SMS setup is working, but 2Factor.in recommends using SMS OTP API for better OTP handling.

## 📧 Next Steps

1. Register template in SMS OTP section (follow steps above)
2. Wait for approval email
3. Share the OTP API endpoint details with me
4. I'll update the code to use the new endpoint

## 🔍 What to Check

After registration, check your email for:
- OTP API endpoint URL
- Template ID or API key details
- Any additional configuration needed

---

**Note:** Your current R1 TRANS_SMS setup will continue working. Once you get the SMS OTP API endpoint, we can switch to it for better integration.
