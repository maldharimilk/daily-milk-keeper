# Fix: OTP Sent via Voice Call Instead of SMS

## 🔍 Problem

OTP was being received via **voice call** instead of **SMS**, even though the DLT template is configured for SMS.

## 🔧 Root Cause

2Factor.in has a **failover mechanism**:
- If SMS delivery fails or is delayed (within 15 seconds), it automatically sends OTP via voice call
- The `AUTOGEN2` endpoint might trigger this failover behavior
- For DLT-compliant transactional SMS, we need to use the explicit transactional SMS endpoint

## ✅ Solution

Updated the code to use **2Factor.in Transactional SMS endpoint** (`ADDON_SERVICES/SEND/TSMS`) which:
- ✅ Explicitly sends SMS (not voice call)
- ✅ Uses DLT template with actual OTP value
- ✅ Ensures SMS-only delivery

## 📝 Changes Made

**File**: `api/send-otp.ts`

**Before:**
```typescript
// Used AUTOGEN2 endpoint (might trigger voice fallback)
const url = `https://2factor.in/API/V1/${apiKey}/SMS/+91${mobile}/AUTOGEN2/${templateId}`;
```

**After:**
```typescript
// Uses Transactional SMS endpoint (SMS only, no voice)
const message = `Your OTP for Maldhari login is ${otp}. Do not share with anyone. ${senderId}`;
const url = `https://2factor.in/API/V1/${apiKey}/ADDON_SERVICES/SEND/TSMS?From=${senderId}&To=91${mobile}&TemplateName=${templateId}&Msg=${encodeURIComponent(message)}`;
```

## 🚀 Next Steps

1. **Redeploy your app** on Vercel
2. **Test OTP sending** - it should now come via SMS only
3. **Verify** - Check that SMS is received (not voice call)

## 📱 Expected Behavior

After redeploying:
- ✅ OTP will be sent via **SMS only**
- ✅ No voice call fallback
- ✅ Message format: "Your OTP for Maldhari login is 123456. Do not share with anyone. MALDHR"
- ✅ Sender ID: MALDHR

## 🆘 If Still Receiving Voice Calls

1. **Check 2Factor.in Dashboard:**
   - Go to: https://2factor.in/CP/Dashboard_list.php
   - Check SMS delivery logs
   - Verify account balance

2. **Check Network:**
   - Ensure mobile network is stable
   - Check if SMS is being blocked by carrier

3. **Contact 2Factor.in Support:**
   - Ask to disable voice call fallback for your account
   - Request SMS-only delivery for your DLT template

## ✅ Verification

After redeploying, test:
- [ ] OTP received via SMS (not voice call)
- [ ] Message format is correct
- [ ] Sender ID shows as "MALDHR"
- [ ] OTP verification works
