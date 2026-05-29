# Admin Dashboard Access Guide

## 🎯 Admin Page URL

**URL:** `https://www.maldhari.in/admin` or `https://maldhari.in/admin`

Or if using Vercel URL: `https://daily-milk-keeper.vercel.app/admin`

## 🔐 Who Can Access?

**ONLY:** `shyamjograna93@gmail.com`

- Other users will see "Access Denied" message
- Admin link in Header is **only visible** to the owner
- Direct URL access is blocked for non-admin users

## 📍 How to Access Admin Dashboard

### Method 1: Via Header Link (Easiest)
1. **Login** with `shyamjograna93@gmail.com`
2. Look at the **Header navigation bar**
3. You'll see an **"Admin"** link (with chart icon)
4. Click on it → Goes to `/admin`

### Method 2: Direct URL
1. **Login** with `shyamjograna93@gmail.com`
2. Type in browser: `https://www.maldhari.in/admin`
3. Or: `https://maldhari.in/admin`

### Method 3: After Login (Redirect)
1. Login with admin email
2. You'll be redirected to home page (`/`)
3. Click "Admin" link in Header
4. Or manually navigate to `/admin`

## ✅ What You Can Do in Admin Dashboard

1. **View Statistics:**
   - Total users count
   - Active/Expired/Inactive subscriptions
   - Total payments and revenue
   - Pending payments count

2. **View All Users:**
   - Name, Email, Mobile
   - Subscription status
   - Plan type (Monthly/Yearly)
   - Expiry date
   - Registration date

3. **View All Payments:**
   - Payment date and time
   - User email/ID
   - Plan type
   - Amount paid
   - Transaction ID
   - Payment status (Pending/Verified/Failed)

4. **Approve/Reject Payments:**
   - Click **"Approve"** button → Activates user subscription
   - Click **"Reject"** button → Marks payment as failed
   - See payment details before approving

## 🔒 Security Features

- ✅ Only `shyamjograna93@gmail.com` can access
- ✅ Authorization check on every page load
- ✅ Admin link hidden from other users
- ✅ Direct URL access blocked for non-admin
- ✅ Automatic redirect to home if unauthorized

## ⚠️ Troubleshooting

### Issue: "Access Denied" message
**Solution:** Make sure you're logged in with `shyamjograna93@gmail.com`

### Issue: Don't see "Admin" link in Header
**Possible causes:**
1. Not logged in with admin email
2. Browser cache issue (try hard refresh: `Ctrl + Shift + R`)
3. Not authorized (check email address)

### Issue: Page loads slowly
**Solution:** 
1. Clear browser cache
2. Hard refresh: `Ctrl + Shift + R`
3. Check internet connection

### Issue: Cannot approve payments
**Check:**
1. Make sure you're logged in as admin
2. Payment must be in "pending" status
3. Check browser console for errors (F12)

## 📱 Mobile Access

Admin dashboard works on mobile too!
- Visit: `https://www.maldhari.in/admin` on mobile browser
- Login with admin email
- You can approve/reject payments from mobile

## 🔄 Refresh Data

Click **"Refresh"** button in Admin dashboard to reload:
- Latest users
- Latest payments
- Updated statistics

---

**Quick Access:** Login → Click "Admin" link in Header → Done! ✅
