# Add UPI ID to Vercel - Step by Step

## ✅ Your UPI ID is Correct!

Your UPI ID: `9825963117@upi` ✅

This is a valid UPI ID format:
- Phone number: `9825963117` ✅
- Provider: `@upi` ✅ (Generic UPI provider - works with all banks)
- Format: Correct ✅

## 📝 Steps to Add to Vercel:

### Step 1: Go to Vercel Dashboard
1. Visit: https://vercel.com/dashboard
2. Make sure you're logged in
3. Find your project: `daily-milk-keeper-main` (or your project name)

### Step 2: Navigate to Environment Variables
1. Click on your project
2. Click **"Settings"** tab (at the top)
3. Click **"Environment Variables"** (in left sidebar)

### Step 3: Add Your UPI ID
1. Click **"Add New"** button (or **"Add"**)
2. Fill in the form:
   - **Key/Name**: `VITE_UPI_ID`
   - **Value**: `9825963117@upi`
   - **Environments**: 
     - ✅ **Production** (check this)
     - ✅ **Preview** (check this)
     - ✅ **Development** (check this)
3. Click **"Save"**

### Step 4: Redeploy
After adding the environment variable:
1. Go to **"Deployments"** tab
2. Find the latest deployment
3. Click **"..."** (three dots) → **"Redeploy"**
   - OR click **"Redeploy"** button
4. Wait for deployment to complete (2-3 minutes)

## ✅ Verify It's Working

After redeployment:
1. Visit your live site (e.g., `maldhari.in` or your Vercel URL)
2. Go to Subscription page
3. Click "Pay with UPI" on any plan
4. You should see:
   - QR code (generated from `9825963117@upi`)
   - UPI ID: `9825963117@upi` displayed
   - Copy button works

## 🔍 Quick Check

Your environment variable should look like this in Vercel:

```
Key: VITE_UPI_ID
Value: 9825963117@upi
Environments: Production, Preview, Development
```

## 🎯 That's It!

Once added:
- ✅ QR code will be generated automatically
- ✅ Users will see your UPI ID: `9825963117@upi`
- ✅ Users can scan QR or copy UPI ID to pay
- ✅ All payments will be tracked in Supabase
- ✅ Users get access only after successful payment

## ⚠️ Important Notes

1. **No spaces** in UPI ID
2. **Case doesn't matter** (`9825963117@upi` = `9825963117@UPI`)
3. **Must include `@` symbol**
4. **Make sure to redeploy** after adding environment variable

## 🆘 If QR Code Doesn't Appear

1. **Check environment variable**:
   - Go back to Settings → Environment Variables
   - Verify `VITE_UPI_ID` exists and value is `9825963117@upi`
   - Make sure all environments are checked

2. **Redeploy again**:
   - Sometimes need to redeploy for changes to take effect
   - Wait 2-3 minutes for deployment

3. **Check browser console**:
   - Open browser DevTools (F12)
   - Check Console tab for errors
   - Verify `import.meta.env.VITE_UPI_ID` has your UPI ID

4. **Test locally first**:
   - Add to `.env` file: `VITE_UPI_ID=9825963117@upi`
   - Restart dev server
   - Test if QR code appears

## ✅ You're All Set!

After adding `9825963117@upi` to Vercel environment variables and redeploying:
- ✅ Users can pay you via UPI
- ✅ QR code auto-generated
- ✅ Access granted only after payment
- ✅ All payments tracked

**Go ahead and add it to Vercel now!** 🚀
