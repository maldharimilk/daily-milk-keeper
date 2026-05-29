# 2Factor.in API Details for Customer Support

## 📋 Overview

We are using 2Factor.in API to send OTP via SMS using a DLT-approved template. However, we are receiving OTP via **voice calls** instead of **SMS**, even though our DLT template is fully approved (PE/TE chain approved).

## 🔧 API Endpoint Being Used

**Endpoint:** `AUTOGEN2` (Automatic OTP Generation and SMS)

**Full API URL Format:**
```
GET https://2factor.in/API/V1/{API_KEY}/SMS/+91{MOBILE}/AUTOGEN2/{TEMPLATE_ID}
```

## 📱 Actual API Call Details

**API Key:** `03d8448b-ed90-11f0-a6b2-0200cd936042`

**Template ID (CT ID):** `1707176829856100726`

**Sender ID:** `MALDHR`

**Example API Call:**
```
GET https://2factor.in/API/V1/03d8448b-ed90-11f0-a6b2-0200cd936042/SMS/+919825963117/AUTOGEN2/1707176829856100726
```

**Request Method:** `GET`

**Request Headers:**
```
Content-Type: application/json
```

## 📝 DLT Template Details

**Template Text:**
```
Your OTP for Maldhari login is {#var#}. Do not share with anyone. MALDHR
```

**Template ID (CT ID):** `1707176829856100726`

**DLT Status:** ✅ Fully Approved (PE/TE chain approved)

**Placeholder Format:** `{#var#}` (as per DLT registration)

**Sender ID:** `MALDHR`

## 🎯 Expected Behavior

1. **API Call:** We call the AUTOGEN2 endpoint with template ID
2. **OTP Generation:** 2Factor.in automatically generates a 6-digit OTP
3. **SMS Delivery:** OTP should be sent via **SMS only** using the DLT template
4. **Message Format:** "Your OTP for Maldhari login is 123456. Do not share with anyone. MALDHR"

## ❌ Current Issue

**Problem:** OTP is being received via **voice call** instead of **SMS**

**What We Need:**
- OTP should be sent via **SMS only** (no voice call fallback)
- Use the DLT template with sender ID `MALDHR`
- Template uses `{#var#}` placeholder format

## 🔍 Request to 2Factor.in Support

Please check:

1. **API Configuration:**
   - Is the AUTOGEN2 endpoint configured correctly for our account?
   - Is there a voice call fallback enabled that we can disable?

2. **DLT Template:**
   - Verify template ID `1707176829856100726` is active and approved
   - Confirm the template is set to send SMS (not voice)
   - Verify sender ID `MALDHR` is correctly mapped

3. **Account Settings:**
   - Can you disable voice call fallback for our account?
   - Can you ensure SMS-only delivery for this template?

4. **Alternative Solution:**
   - If AUTOGEN2 triggers voice fallback, what endpoint should we use for SMS-only delivery?
   - Should we use a different API endpoint for DLT templates?

## 📊 API Response

**Success Response:**
```json
{
  "Status": "Success",
  "Details": "session_id_here",
  "OTP": "123456"
}
```

**Current Response:** We receive "Success" status, but OTP comes via voice call instead of SMS.

## 🔄 Verification Endpoint

We are using the following endpoint for OTP verification:

**Endpoint:** `VERIFY3`

**Format:**
```
GET https://2factor.in/API/V1/{API_KEY}/SMS/VERIFY3/91{MOBILE}/{OTP}
```

**Example:**
```
GET https://2factor.in/API/V1/03d8448b-ed90-11f0-a6b2-0200cd936042/SMS/VERIFY3/919825963117/123456
```

## 📧 Contact Information

**Account Email:** (Please provide your 2Factor.in account email)

**API Key:** `03d8448b-ed90-11f0-a6b2-0200cd936042`

**Template ID:** `1707176829856100726`

**Sender ID:** `MALDHR`

## ✅ What We Need

1. **Disable voice call fallback** for our account/template
2. **Ensure SMS-only delivery** for template ID `1707176829856100726`
3. **Confirm the correct API endpoint** to use for SMS-only DLT templates
4. **Verify account settings** are configured for SMS delivery

---

**Note:** Our DLT template is fully approved and registered. We just need to ensure OTPs are delivered via SMS only, without voice call fallback.
