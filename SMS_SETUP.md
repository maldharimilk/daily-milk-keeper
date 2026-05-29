# SMS/OTP Setup Guide

## Current Status

Your OTP system is currently showing OTPs in the browser console because no SMS service is configured. To send real SMS, you need to set up one of these services.

## Option 1: MSG91 (Recommended for India) 🇮🇳

MSG91 is popular in India and offers good rates.

### Setup Steps:

1. **Sign up at MSG91**
   - Go to: https://msg91.com
   - Create account and verify
   - Get your API key from dashboard

2. **Get Template ID**
   - Create an OTP template in MSG91 dashboard
   - Get the template ID

3. **Add to Vercel Environment Variables:**
   ```
   SMS_PROVIDER=MSG91
   SMS_API_KEY=your_msg91_api_key
   MSG91_TEMPLATE_ID=your_template_id
   SMS_SENDER_ID=MALDHARI
   ```

4. **Update API Code**
   - The API endpoint at `/api/send-otp.ts` already supports MSG91
   - Just add the environment variables above

## Option 2: TextLocal (India) 🇮🇳

TextLocal is another popular Indian SMS provider.

### Setup Steps:

1. **Sign up at TextLocal**
   - Go to: https://www.textlocal.in
   - Create account and verify
   - Get your API key

2. **Add to Vercel Environment Variables:**
   ```
   SMS_PROVIDER=TEXTLOCAL
   SMS_API_KEY=your_textlocal_api_key
   SMS_SENDER_ID=MALDHARI
   ```

## Option 3: Twilio (Global) 🌍

Twilio works worldwide but is more expensive.

### Setup Steps:

1. **Sign up at Twilio**
   - Go to: https://www.twilio.com
   - Create account and verify
   - Get Account SID, Auth Token, and Phone Number

2. **Add to Vercel Environment Variables:**
   ```
   SMS_PROVIDER=TWILIO
   TWILIO_ACCOUNT_SID=your_account_sid
   TWILIO_AUTH_TOKEN=your_auth_token
   TWILIO_PHONE_NUMBER=+1234567890
   ```

## Option 4: Quick Fix - Show OTP on Screen (Temporary)

For immediate testing, I can update the code to show OTP on the screen temporarily until you set up SMS service.

## Current Implementation

The API endpoint `/api/send-otp.ts` is ready and supports:
- MSG91
- TextLocal  
- Twilio
- Fallback (shows OTP in console/response for testing)

## Next Steps

1. **Choose an SMS provider** (MSG91 recommended for India)
2. **Sign up and get API credentials**
3. **Add environment variables in Vercel**
4. **Redeploy your app**
5. **Test OTP delivery**

## Testing Without SMS Service

Currently, when you click "Send OTP":
- OTP is generated and stored
- If API is not configured, OTP appears in browser console (F12)
- You can enter that OTP to continue

## Quick Test Solution

I can add a temporary feature to display OTP on the screen for testing. Would you like me to add that?
