# ✅ Complete SMS Configuration - Ready to Deploy!

## 📋 Your DLT Template Details

| Field | Value |
|-------|-------|
| **Sender ID** | `MALDHR` |
| **Content Type** | Service Implicit |
| **Template Name** | `OTPMSG` |
| **Template Content** | `Your OTP for Maldhari login is {#var#}. Do not share with anyone. MALDHR` |
| **PE ID** | `1701176804294806823` |
| **CT ID (Template ID)** | `1707176829856100726` ✅ |
| **Status** | ✅ **Approved** |

## 🔑 Your API Credentials

- **2Factor.in API Key**: `03d8448b-ed90-11f0-a6b2-0200cd936042`
- **DLT Template ID (CT ID)**: `1707176829856100726`
- **Sender ID**: `MALDHR`

## 🚀 Vercel Environment Variables Setup

### Step 1: Go to Vercel Dashboard

1. Open: **Vercel Dashboard** → Your Project
2. Click: **Settings** → **Environment Variables**

### Step 2: Add These 4 Variables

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

**Variable 3: DLT Template ID (CT ID)**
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

### Step 3: Redeploy

1. Go to **Deployments** tab
2. Click **"..."** on latest deployment
3. Click **"Redeploy"**
4. Wait 2-3 minutes

### Step 4: Test

1. Visit your website
2. Enter mobile number (10 digits)
3. Click **"Send OTP"**
4. **Check your phone** - SMS will say:
   > "Your OTP for Maldhari login is 123456. Do not share with anyone. MALDHR"
5. Enter OTP to verify

## ✅ What Will Happen

When user requests OTP:
1. System generates 6-digit OTP (e.g., `123456`)
2. Calls 2Factor.in API with your DLT template
3. 2Factor.in sends SMS using your approved template:
   - **Sender**: `MALDHR`
   - **Message**: "Your OTP for Maldhari login is 123456. Do not share with anyone. MALDHR"
4. User receives SMS on their phone
5. User enters OTP to complete login/registration

## 🔧 API Endpoint Details

**2Factor.in API Call:**
```
GET https://2factor.in/API/V1/03d8448b-ed90-11f0-a6b2-0200cd936042/SMS/+91{mobile}/AUTOGEN2/1707176829856100726
```

**Example:**
```
GET https://2factor.in/API/V1/03d8448b-ed90-11f0-a6b2-0200cd936042/SMS/+919825963117/AUTOGEN2/1707176829856100726
```

## ✅ Verification Checklist

After redeploying:
- [ ] All 4 environment variables added in Vercel
- [ ] App redeployed successfully
- [ ] Test OTP sending on live site
- [ ] SMS received with correct format
- [ ] OTP verification working
- [ ] Sender ID shows as "MALDHR"

## 🆘 Troubleshooting

**SMS not received?**
- Check 2Factor.in dashboard for account balance
- Verify CT ID `1707176829856100726` is correct
- Check if template status is "Approved" (✅ it is!)
- Verify mobile number format (10 digits, no +91)

**Wrong sender ID?**
- Verify `SMS_SENDER_ID=MALDHR` in Vercel
- Redeploy after adding/updating variable

**Template mismatch?**
- Your template uses `{#var#}` placeholder
- 2Factor.in AUTOGEN2 will automatically replace it with OTP
- This is correct! ✅

## 📝 Summary

**Everything is ready!** Your DLT template is approved and configured. Just:

1. ✅ Add 4 environment variables in Vercel (values above)
2. ✅ Redeploy your app
3. ✅ Test OTP sending
4. ✅ Enjoy real SMS delivery! 🎉

Your SMS will be sent with:
- **Sender**: MALDHR
- **Message**: "Your OTP for Maldhari login is {OTP}. Do not share with anyone. MALDHR"
- **DLT Compliant**: ✅ Yes (approved template)
