# OTP Troubleshooting Guide

## ✅ Quick Checklist

### 1. Environment Variables in Vercel
**MUST BE SET** for SMS to work:

- Go to: Vercel Dashboard → Your Project → Settings → Environment Variables
- Add these:
  - `SMS_PROVIDER` = `2FACTOR`
  - `SMS_API_KEY` = `03d8448b-ed90-11f0-a6b2-0200cd936042`
- **Redeploy** after adding variables

### 2. Check Vercel Function Logs
1. Go to Vercel Dashboard → Your Project → Functions
2. Click on `/api/send-otp`
3. Check logs for errors
4. Look for messages like:
   - `📱 Calling 2Factor.in API for {mobile}`
   - `2Factor.in Response: {...}`

### 3. Test API Directly
You can test the API endpoint directly:

```bash
curl -X POST https://maldhari.in/api/send-otp \
  -H "Content-Type: application/json" \
  -d '{"mobile":"9825963117"}'
```

Or use Postman/Thunder Client:
- URL: `https://maldhari.in/api/send-otp`
- Method: POST
- Body: `{"mobile":"9825963117"}`

### 4. Check 2Factor.in Dashboard
1. Login: https://2factor.in/CP/Dashboard_list.php
2. Check:
   - Account balance (need credits for SMS)
   - Transaction logs
   - API key status

### 5. Verify API Endpoint Format
The 2Factor.in API format should be:
```
https://2factor.in/API/V1/{API_KEY}/SMS/+91{MOBILE}/{OTP}/{TEMPLATE}
```

### 6. Common Issues

**Issue: OTP not received**
- ✅ Check environment variables are set in Vercel
- ✅ Check 2Factor.in account has balance
- ✅ Check mobile number format (10 digits, no spaces)
- ✅ Check Vercel function logs for errors

**Issue: API returns error**
- Check Vercel logs for specific error message
- Verify API key is correct
- Verify mobile number format

**Issue: OTP shows on screen (yellow box)**
- This means SMS service is not configured or failed
- Check environment variables in Vercel
- Check Vercel function logs

## 🔍 Debug Steps

1. **Check Browser Console (F12)**
   - Look for API errors
   - Check network tab for `/api/send-otp` request

2. **Check Vercel Logs**
   - Go to Vercel → Functions → `/api/send-otp`
   - Check recent invocations
   - Look for error messages

3. **Test with Different Mobile**
   - Try your own number: 9825963117
   - Check if SMS arrives

4. **Verify 2Factor.in Account**
   - Login to dashboard
   - Check balance and transaction history
   - Verify API key is active

## 📞 Support

If still not working:
1. Share Vercel function logs
2. Share browser console errors
3. Check 2Factor.in dashboard for delivery status
