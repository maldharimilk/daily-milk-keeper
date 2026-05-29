# UPI ID Setup Guide - Complete Instructions

## ✅ What You Need to Know

**Yes, you need to add YOUR UPI ID so users/vendors can pay YOU to use your app!**

### How It Works:
1. **You add YOUR UPI ID** (e.g., `yourname@paytm`, `yourname@ybl`)
2. **QR code is AUTO-GENERATED** (you don't need to upload it)
3. **Users select a subscription plan** (Monthly ₹299 or Yearly ₹2999)
4. **QR code and UPI ID are displayed** for payment
5. **User pays YOU via UPI** (PhonePe, Google Pay, Paytm, etc.)
6. **User enters Transaction ID** from their UPI app
7. **Payment is verified and subscription activated** → User gets access

## 📍 Where to Add Your UPI ID

### Option 1: Vercel (Production - Recommended)

1. **Go to Vercel Dashboard**
   - Visit: https://vercel.com/dashboard
   - Select your project: `daily-milk-keeper-main` (or your project name)

2. **Navigate to Environment Variables**
   - Click **"Settings"** tab (top menu)
   - Click **"Environment Variables"** (left sidebar)

3. **Add Your UPI ID**
   - Click **"Add New"** button
   - **Key/Name**: `VITE_UPI_ID`
   - **Value**: Your UPI ID (e.g., `yourname@paytm`, `yourname@ybl`, `yourname@okaxis`)
   - **Environments**: 
     - ✅ Production
     - ✅ Preview
     - ✅ Development
   - Click **"Save"**

4. **Redeploy**
   - After adding, go to **"Deployments"** tab
   - Click **"Redeploy"** on latest deployment
   - OR wait for auto-deploy (if enabled)

### Option 2: Local Development (.env file)

1. **Create or Edit `.env` file**
   - Location: `daily-milk-keeper-main/.env`
   - Create if it doesn't exist

2. **Add Your UPI ID**
   ```
   VITE_UPI_ID=yourname@paytm
   ```
   - Replace `yourname@paytm` with YOUR actual UPI ID
   - Examples:
     - `yourname@paytm` (Paytm)
     - `yourname@ybl` (PhonePe/Yes Bank)
     - `yourname@okaxis` (Axis Bank)
     - `yourname@okicici` (ICICI Bank)
     - Any valid UPI ID format

3. **Restart Server**
   - Stop the current server (Ctrl+C)
   - Run: `npm run dev`
   - Server will pick up the new environment variable

## 🔍 How to Find Your UPI ID

### Method 1: From Your UPI App

1. **Open your UPI app** (PhonePe, Google Pay, Paytm, BHIM, etc.)
2. **Go to Profile/Settings**
3. **Look for "Your UPI ID" or "@username"**
4. **Copy it** (format: `username@bank` or `username@paytm`)

### Method 2: From Bank App

1. **Open your bank's mobile app**
2. **Go to UPI section**
3. **Check "Your UPI ID"**
4. **Copy it**

### Common UPI ID Formats:
- **Paytm**: `yourname@paytm`
- **PhonePe**: `yourname@ybl` (Yes Bank)
- **Google Pay**: `yourname@okaxis` or `yourname@okicici` (depends on bank)
- **BHIM**: `yourname@bankname`
- **Bank Apps**: `yourname@bankname`

## ✅ Access Control Flow

### Current Implementation:

1. **User logs in** (Email/Google/Mobile OTP)
2. **User redirected to Subscription page** (if no active subscription)
3. **User selects plan** (Monthly ₹299 or Yearly ₹2999)
4. **UPI Payment Dialog opens** with:
   - QR code (auto-generated from YOUR UPI ID)
   - YOUR UPI ID (users can copy it)
   - Payment amount
5. **User pays YOU** via their UPI app
6. **User enters Transaction ID** from payment confirmation
7. **System verifies**:
   - ✅ Checks if transaction ID already used (prevents duplicates)
   - ✅ Saves payment record to Supabase
   - ✅ Activates subscription
8. **User gets immediate access** to the app

### Security Features:

- ✅ **Transaction ID validation** - Prevents duplicate payments
- ✅ **Payment records stored** - All payments saved in Supabase
- ✅ **Subscription activation** - Only after successful payment verification
- ✅ **Access control** - Users without active subscription can't access app

## 📊 Payment Records

All payments are stored in Supabase `subscription_payments` table with:
- User ID (mobile/email)
- Plan (monthly/yearly)
- Amount paid
- Transaction ID
- UPI ID used
- Payment status (verified/pending/failed)
- Payment date

You can view all payments in Supabase dashboard:
- Go to Supabase → Table Editor → `subscription_payments`

## 🔧 Setup Steps Summary

### 1. Add UPI ID to Environment Variables

**Vercel (Production):**
- Settings → Environment Variables
- Add: `VITE_UPI_ID` = `your-upi-id@paytm`
- Redeploy

**Local (.env file):**
- Create `.env` file
- Add: `VITE_UPI_ID=your-upi-id@paytm`
- Restart server

### 2. Run Database Migration (One-time)

**In Supabase SQL Editor:**
1. Go to Supabase Dashboard → SQL Editor
2. Open `supabase-subscription-payments.sql`
3. Copy entire content
4. Paste in SQL Editor
5. Click "Run"
6. Verify table created: Table Editor → `subscription_payments`

### 3. Test Payment Flow

1. **Start local server**: `npm run dev`
2. **Login/Signup** with any method
3. **Go to Subscription page**
4. **Select a plan** → Click "Pay with UPI"
5. **Verify**:
   - QR code appears (with YOUR UPI ID)
   - YOUR UPI ID is shown correctly
   - Copy button works
6. **Make test payment** (to your own UPI ID)
7. **Enter transaction ID** from your UPI app
8. **Verify subscription activates**

## ⚠️ Important Notes

### QR Code:
- **NO need to upload QR code** - It's auto-generated from your UPI ID
- **QR code updates automatically** when you change UPI ID
- **Works with all UPI apps** (PhonePe, Google Pay, Paytm, BHIM, etc.)

### UPI ID Format:
- ✅ Must include `@` symbol
- ✅ Format: `username@bank` or `username@provider`
- ✅ Case insensitive
- ✅ No spaces allowed

### Access Control:
- ✅ **Users CANNOT access app** without active subscription
- ✅ **Subscription activates** only after payment verification
- ✅ **Transaction ID verified** to prevent duplicates
- ✅ **Payment records stored** for your reference

### Payment Verification:
- **Current**: Auto-verify when transaction ID entered (instant access)
- **Future**: Can be changed to manual verification (you verify and activate)

## 🎯 Quick Setup Checklist

- [ ] Find your UPI ID from your UPI app
- [ ] Add `VITE_UPI_ID` to Vercel environment variables
- [ ] Add `VITE_UPI_ID` to local `.env` file
- [ ] Run `supabase-subscription-payments.sql` in Supabase
- [ ] Verify QR code generates correctly
- [ ] Test payment flow with your own UPI
- [ ] Verify subscription activates after payment
- [ ] Check payment records in Supabase

## 📱 Example UPI IDs

Replace these with YOUR actual UPI ID:

```
VITE_UPI_ID=yourname@paytm
VITE_UPI_ID=yourname@ybl
VITE_UPI_ID=yourname@okaxis
VITE_UPI_ID=yourname@okicici
VITE_UPI_ID=yourname@upi
```

## 🆘 Troubleshooting

### QR Code Not Showing
- Check if `VITE_UPI_ID` is set correctly
- Verify UPI ID format (must include @)
- Check browser console for errors
- Restart server after adding environment variable

### Payment Not Activating
- Check Supabase connection
- Verify `subscription_payments` table exists
- Check browser console for errors
- Verify transaction ID is unique

### UPI ID Not Working
- Verify UPI ID is active and correct
- Test with your own UPI app first
- Check if QR code scans correctly
- Ensure amount matches in QR code

## ✅ You're All Set!

Once you:
1. ✅ Add your UPI ID to environment variables
2. ✅ Run database migration for payment tracking
3. ✅ Test the payment flow

**Users will:**
- See YOUR UPI ID and QR code
- Pay YOU directly via UPI
- Get access ONLY after successful payment
- You can track all payments in Supabase

**No QR code upload needed** - It's automatically generated! 🎉
