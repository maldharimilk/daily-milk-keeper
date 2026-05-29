# Fix Favicon Cache on Custom Domain (maldhari.in)

## 🔴 Problem
- ✅ `daily-milk-keeper.vercel.app` - No Lovable icon (works correctly)
- ❌ `maldhari.in` - Still shows Lovable icon for 1 second (cache issue)

## 🧠 Root Cause
Your custom domain has **separate CDN/edge cache** from the Vercel subdomain. The old Lovable favicon is cached at the edge/CDN level for `maldhari.in`.

## ✅ Solution: Clear Vercel Edge Cache

### Step 1: Redeploy with Cache Clear (RECOMMENDED)

1. **Go to Vercel Dashboard**
   - Visit: https://vercel.com/dashboard
   - Click on your project

2. **Redeploy with Cache Clear**
   - Go to **"Deployments"** tab
   - Find the latest deployment
   - Click the **three dots (⋯)** on the right
   - Select **"Redeploy"**
   - ✅ **CHECK "Clear build cache and redeploy"**
   - Click **"Redeploy"**

3. **Wait for Deployment**
   - Takes 2-3 minutes
   - This clears both build cache AND edge cache

### Step 2: Purge Edge Cache (Alternative Method)

If redeploy doesn't work, manually purge cache:

1. **Go to Vercel Dashboard**
   - Your project → **"Settings"** → **"Domains"**

2. **Find Your Domain**
   - Look for `maldhari.in` or `www.maldhari.in`

3. **Purge Cache** (if available)
   - Some Vercel plans have cache purge option
   - Or use Vercel CLI: `vercel cache purge`

### Step 3: Verify Favicon is Accessible

Test if your favicon is accessible on the custom domain:

1. **Direct Favicon Test**
   - Open: `https://maldhari.in/favicon.ico`
   - Should show YOUR icon, NOT Lovable

2. **If Still Shows Lovable:**
   - The old favicon.ico is still cached
   - Wait 5-10 minutes for edge cache to expire
   - Or force cache clear (see Step 4)

### Step 4: Force Browser Cache Clear

**On Your Browser:**

1. **Chrome/Edge:**
   - Open DevTools (F12)
   - Right-click the refresh button
   - Select **"Empty Cache and Hard Reload"**

2. **Or Use Incognito:**
   - Open incognito/private window
   - Visit: `https://maldhari.in`
   - Should show your icon immediately

### Step 5: Add Cache Headers (Optional - Advanced)

If the issue persists, we can add cache headers to force refresh. Update `vercel.json`:

```json
{
  "headers": [
    {
      "source": "/favicon.ico",
      "headers": [
        {
          "key": "Cache-Control",
          "value": "public, max-age=0, must-revalidate"
        }
      ]
    }
  ]
}
```

## 🧪 Verification Checklist

After clearing cache:

- [ ] Visit `https://maldhari.in/favicon.ico` directly → Shows YOUR icon
- [ ] Visit `https://maldhari.in` in incognito → No Lovable flash
- [ ] Hard refresh (Ctrl+F5) → Your icon appears immediately
- [ ] Check browser tab icon → Your icon, not Lovable

## ⏱️ Timeline

- **Edge cache expiration**: Usually 5-60 minutes
- **DNS propagation**: Already done (domain is working)
- **Build cache**: Cleared during redeploy

## 🔥 Quick Fix (Fastest)

1. **Redeploy with cache clear** (Step 1 above)
2. **Wait 5 minutes**
3. **Test in incognito mode**
4. ✅ Should work!

## 📝 Notes

- Vercel subdomain (`*.vercel.app`) and custom domain have **separate caches**
- Custom domain cache is more aggressive (CDN level)
- Clearing build cache during redeploy also clears edge cache
- If issue persists after 1 hour, contact Vercel support
