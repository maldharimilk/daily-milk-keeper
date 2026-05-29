# Quick UPI Setup - Step by Step

## ✅ Where to Add Your UPI ID

### For Production (Vercel):

1. **Go to Vercel Dashboard**: https://vercel.com/dashboard
2. **Select your project**: `daily-milk-keeper-main`
3. **Go to**: Settings → Environment Variables
4. **Add New Variable**:
   - **Key**: `VITE_UPI_ID`
   - **Value**: Your UPI ID (e.g., `yourname@paytm`, `yourname@ybl`)
   - **Environments**: ✅ Production, ✅ Preview, ✅ Development
5. **Redeploy** your project

### For Local Development:

1. **Open** `daily-milk-keeper-main/.env` file
2. **Add this line**:
   ```
   VITE_UPI_ID=yourname@paytm
   ```
   Replace `yourname@paytm` with YOUR actual UPI ID
3. **Restart** your dev server

## 📱 QR Code - NO Upload Needed!

✅ **QR code is AUTO-GENERATED** from your UPI ID
✅ **No need to upload QR code** - It's created automatically
✅ **QR code updates automatically** when you change UPI ID
✅ **Works with all UPI apps** (PhonePe, Google Pay, Paytm, BHIM, etc.)

## 🔐 Access Control - How It Works

### ✅ Users Get Access ONLY After Successful Payment:

1. **User logs in** → Redirected to Subscription page
2. **User selects plan** (Monthly ₹299 or Yearly ₹2999)
3. **UPI Payment Dialog opens**:
   - Shows YOUR UPI ID
   - Shows AUTO-GENERATED QR code
   - Shows payment amount
4. **User pays YOU** via UPI (PhonePe, Google Pay, Paytm, etc.)
5. **User enters Transaction ID** from their UPI app
6. **System verifies**:
   - ✅ Checks if transaction ID already used (prevents duplicates)
   - ✅ Saves payment record to Supabase
   - ✅ Activates subscription
7. **User gets immediate access** → Can use all app features

### ❌ Users WITHOUT Payment:
- ❌ Cannot access app features
- ❌ Redirected to subscription page
- ❌ Must complete payment first

## 📊 Setup Database (One-time)

Run this SQL in Supabase to track payments:

1. **Go to Supabase**: https://supabase.com/dashboard
2. **Select your project**
3. **Go to**: SQL Editor
4. **Open**: `supabase-subscription-payments.sql`
5. **Copy entire content** and paste in SQL Editor
6. **Click "Run"**
7. **Verify**: Table Editor → `subscription_payments` table created

This stores all payment records so you can:
- View all payments
- Check transaction IDs
- Verify payments manually if needed
- Track subscription history

## 🎯 Complete Setup Checklist

- [ ] Find your UPI ID (from PhonePe, Google Pay, Paytm, etc.)
- [ ] Add `VITE_UPI_ID` to Vercel environment variables
- [ ] Add `VITE_UPI_ID` to local `.env` file
- [ ] Run `supabase-subscription-payments.sql` in Supabase
- [ ] Test on local server (http://localhost:8080)
- [ ] Verify QR code appears correctly
- [ ] Test payment flow with your own UPI
- [ ] Verify subscription activates after payment
- [ ] Deploy to production and test again

## 💡 Example UPI IDs

Your UPI ID should look like one of these:
- `yourname@paytm`
- `yourname@ybl` (PhonePe)
- `yourname@okaxis` (Axis Bank)
- `yourname@okicici` (ICICI Bank)
- `yourname@upi` (Bank UPI)

**Important**: Must include `@` symbol and be in format `username@provider`

## ✅ Summary

**You need to:**
1. ✅ Add YOUR UPI ID to environment variables (Vercel + local `.env`)
2. ✅ Run database migration (Supabase SQL)
3. ✅ That's it! QR code is auto-generated, no upload needed

**Users will:**
1. ✅ See YOUR UPI ID and auto-generated QR code
2. ✅ Pay YOU directly via UPI
3. ✅ Enter transaction ID after payment
4. ✅ Get access ONLY after successful payment verification

**You can:**
- ✅ Track all payments in Supabase `subscription_payments` table
- ✅ View transaction IDs and payment history
- ✅ Verify payments manually if needed

🎉 **You're all set!** Add your UPI ID and start accepting payments!
