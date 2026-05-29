# UPI Payment Setup Guide

## ✅ What's New?

The subscription page now supports **UPI Payment** with:
- **UPI ID display** - Your UPI ID for direct payment
- **QR Code generation** - Auto-generated QR code for easy payment
- **Transaction verification** - Users enter transaction ID after payment
- **Instant activation** - Subscription activates immediately after verification

## 🚀 Setup Steps

### Step 1: Configure Your UPI ID

1. **Add UPI ID to Environment Variables**

   In Vercel:
   - Go to your project → Settings → Environment Variables
   - Add new variable:
     - **Name**: `VITE_UPI_ID`
     - **Value**: Your UPI ID (e.g., `yourname@paytm`, `yourname@ybl`, `yourname@okaxis`)
     - **Environments**: ✅ Production, ✅ Preview, ✅ Development

   For Local Development:
   - Create or update `.env` file:
     ```
     VITE_UPI_ID=yourname@paytm
     ```
   - Replace `yourname@paytm` with your actual UPI ID

2. **Restart Server**
   - After adding environment variable, restart your development server
   - Or redeploy on Vercel

### Step 2: Test UPI Payment Flow

1. **Select a Plan**
   - User selects Monthly (₹299) or Yearly (₹2999) plan
   - Clicks "Pay with UPI" button

2. **UPI Payment Dialog Opens**
   - Shows QR code (scan with any UPI app)
   - Shows UPI ID (can be copied)
   - Shows payment amount

3. **User Makes Payment**
   - Scans QR code OR copies UPI ID
   - Pays using PhonePe, Google Pay, Paytm, BHIM, etc.

4. **Enter Transaction ID**
   - User enters Transaction ID / UPI Reference Number
   - Clicks "Verify Payment"

5. **Subscription Activated**
   - Subscription is activated immediately
   - User redirected to app home page
   - Full access granted

## 📝 How It Works

### UPI Payment Flow

1. **Plan Selection**
   ```
   User selects plan → UPI Payment Dialog opens
   ```

2. **Payment Information Display**
   - QR Code generated from UPI payment URL
   - Format: `upi://pay?pa=<UPI_ID>&pn=<MERCHANT_NAME>&am=<AMOUNT>&cu=INR`
   - Users can scan QR or copy UPI ID

3. **Payment Verification**
   - User enters Transaction ID from their UPI app
   - System verifies (currently auto-approves with transaction ID)
   - Subscription activated

4. **Access Granted**
   - User gets full access to app
   - Subscription expiry date set based on plan

## ⚙️ Configuration

### UPI ID Format

Your UPI ID should be in format:
- `yourname@paytm` (Paytm)
- `yourname@ybl` (PhonePe)
- `yourname@okaxis` (Axis Bank)
- `yourname@okicici` (ICICI Bank)
- Or any valid UPI ID

### Environment Variable

```env
VITE_UPI_ID=yourname@paytm
```

**Important:** 
- No spaces in UPI ID
- Must be a valid UPI ID format
- Case insensitive

## 🔧 Advanced Options

### Manual Verification (Optional)

For production, you might want to implement manual verification:

1. **Store Payment Requests**
   - Create a table in Supabase: `subscription_payments`
   - Store: user_id, plan, amount, transaction_id, status (pending/verified)

2. **Admin Verification**
   - Admin checks payment manually
   - Verifies transaction ID matches amount
   - Approves subscription

3. **Auto-Verification via Webhook**
   - Integrate with payment gateway (Razorpay, Cashfree)
   - Webhook verifies payment automatically
   - Subscription activated instantly

### Multiple UPI IDs (Future)

You can extend to support multiple UPI IDs:
- Add `VITE_UPI_ID_1`, `VITE_UPI_ID_2`, etc.
- Let users choose which UPI to pay to
- Show multiple QR codes

## 🎨 Customization

### Change Merchant Name

In `src/components/UPIPaymentDialog.tsx`:
```typescript
const generateUPIUrl = (upiId: string, amount: number, merchantName: string = "Maldhari Milk Management"): string => {
  // Change "Maldhari Milk Management" to your business name
```

### Customize QR Code Size

In `src/components/UPIPaymentDialog.tsx`:
```typescript
<QRCodeSVG
  value={upiUrl}
  size={200}  // Change size here (default: 200)
  level="H"   // Error correction level (L/M/Q/H)
  includeMargin={true}
/>
```

## 📱 User Experience

### For Users:

1. **Select Plan** → Click "Pay with UPI"
2. **Scan QR Code** → Using PhonePe, Google Pay, Paytm, etc.
3. **Enter Transaction ID** → From UPI app payment confirmation
4. **Access App** → Subscription activated, full access granted

### Payment Steps (Displayed to Users):

1. Scan the QR code or copy UPI ID
2. Pay the exact amount using any UPI app (PhonePe, Google Pay, Paytm, etc.)
3. After payment, copy the Transaction ID / UPI Reference Number
4. Paste the Transaction ID below and click Verify Payment

## ⚠️ Important Notes

1. **UPI ID Must Be Valid**
   - Invalid UPI ID will cause QR code to fail
   - Test with your own UPI ID first
   - Verify QR code scans correctly

2. **Transaction Verification**
   - Currently auto-approves with transaction ID
   - For production, verify manually or use payment gateway webhook
   - Check transaction ID matches amount

3. **Security**
   - Never commit UPI ID to Git
   - Use environment variables only
   - Verify transactions before activating subscription

4. **Payment Amount**
   - Amount is calculated based on selected plan
   - Monthly: ₹299
   - Yearly: ₹2999
   - Amount is shown in QR code and dialog

## 🐛 Troubleshooting

### QR Code Not Generating

**Problem:** QR code is blank or not showing

**Solutions:**
- Check if `VITE_UPI_ID` is set correctly
- Verify UPI ID format (should include @ symbol)
- Check browser console for errors
- Ensure `qrcode.react` package is installed

### Transaction Verification Fails

**Problem:** Payment verified but subscription not activated

**Solutions:**
- Check browser console for errors
- Verify `updateUserSubscriptionAsync` is working
- Check Supabase connection
- Verify user is logged in

### UPI Payment URL Not Working

**Problem:** QR code scans but payment doesn't work

**Solutions:**
- Verify UPI ID is correct and active
- Test QR code with your own UPI app first
- Check UPI payment URL format
- Ensure amount is in correct format (decimal)

## 📚 Additional Resources

- [UPI Payment Guidelines](https://www.npci.org.in/what-we-do/upi/product-overview)
- [QR Code Standards](https://www.npci.org.in/what-we-do/upi/qr-codes)
- [qrcode.react Documentation](https://www.npmjs.com/package/qrcode.react)

## ✅ Quick Checklist

- [ ] Add `VITE_UPI_ID` to environment variables (Vercel)
- [ ] Add `VITE_UPI_ID` to local `.env` file
- [ ] Verify UPI ID format is correct
- [ ] Test QR code generation
- [ ] Test payment flow with your own UPI
- [ ] Verify subscription activation works
- [ ] Test in production environment
- [ ] Add transaction verification logic (optional)

## 🎉 You're Done!

UPI payment is now integrated! Users can:
- ✅ Select subscription plan
- ✅ See QR code for payment
- ✅ Copy UPI ID for payment
- ✅ Pay via any UPI app
- ✅ Enter transaction ID
- ✅ Get instant subscription activation
- ✅ Access full app features

**Note:** For production, consider implementing manual verification or payment gateway webhook for better security.
