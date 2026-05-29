# Clean Redeploy - Delete and Recreate Vercel Projects

## ✅ This Will Fix:
- GitHub account permission issues
- Domain pointing to wrong project
- Two separate projects confusion
- Clean fresh setup

## ⚠️ IMPORTANT: Save These First!

Before deleting, **copy these values** from Vercel Dashboard:

### From Project `daily-milk-keeper`:
1. **Environment Variables** (Settings → Environment Variables):
   - `VITE_SUPABASE_URL` = `https://prhmthkkqnfzwlnhvmwf.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = `sb_publishable_F-Qz3ued5wQrXmvGWAxHRQ__CY-0K4e`
   - `VITE_UPI_ID` = `9825963117@upi`
   - `SMS_PROVIDER` = `2FACTOR` (if exists)
   - `SMS_API_KEY` = `03d8448b-ed90-11f0-a6b2-0200cd936042` (if exists)

2. **Domain**: `www.maldhari.in` (note which project it's on)

3. **Project Settings**:
   - Framework: Vite
   - Root Directory: `daily-milk-keeper-main` (if set)
   - Build Command: `npm run build`
   - Output Directory: `dist`

## 🗑️ Step 1: Delete Old Projects

### Delete `daily-milk-keeper`:
1. Go to: https://vercel.com/dashboard
2. Click on project: **`daily-milk-keeper`**
3. Click **"Settings"** tab (top)
4. Scroll down to bottom
5. Click **"Delete Project"** (red button)
6. Type project name to confirm: `daily-milk-keeper`
7. Click **"Delete"**

### Delete `maldharimilk-daily-milk-keeper`:
1. Go to: https://vercel.com/dashboard
2. Click on project: **`maldharimilk-daily-milk-keeper`**
3. Click **"Settings"** tab (top)
4. Scroll down to bottom
5. Click **"Delete Project"** (red button)
6. Type project name to confirm: `maldharimilk-daily-milk-keeper`
7. Click **"Delete"**

**Wait 30 seconds** - Let Vercel fully delete the projects.

## 🚀 Step 2: Create Fresh Project

### Import from GitHub:
1. Go to: https://vercel.com/dashboard
2. Click **"Add New..."** → **"Project"**
3. Find repository: **`maldharimilk/daily-milk-keeper`**
   - ✅ Make sure it shows **"maldharimilk"** (not usernamehunter-com)
   - ✅ If you see "usernamehunter-com", click "Connect to GitHub" and select correct account
4. Click **"Import"**

### Configure Project Settings:
1. **Project Name**: `daily-milk-keeper` (or any name you prefer)
2. **Framework Preset**: Should auto-detect **Vite**
3. **Root Directory**: 
   - If your repo has `daily-milk-keeper-main` folder → Set to: `daily-milk-keeper-main`
   - If code is in root → Leave empty
4. **Build Command**: `npm run build` (auto-filled)
5. **Output Directory**: `dist` (auto-filled)
6. **Install Command**: `npm install` (auto-filled)

**⚠️ DON'T CLICK "Deploy" YET!**

## 🔐 Step 3: Add Environment Variables

**BEFORE deploying**, add all environment variables:

1. Click **"Environment Variables"** section (or Settings → Environment Variables)
2. Add each variable one by one:

   **Variable 1:**
   - Key: `VITE_SUPABASE_URL`
   - Value: `https://prhmthkkqnfzwlnhvmwf.supabase.co`
   - Environments: ✅ Production ✅ Preview ✅ Development

   **Variable 2:**
   - Key: `VITE_SUPABASE_ANON_KEY`
   - Value: `sb_publishable_F-Qz3ued5wQrXmvGWAxHRQ__CY-0K4e`
   - Environments: ✅ Production ✅ Preview ✅ Development

   **Variable 3:**
   - Key: `VITE_UPI_ID`
   - Value: `9825963117@upi`
   - Environments: ✅ Production ✅ Preview ✅ Development

   **Variable 4 (if you have SMS setup):**
   - Key: `SMS_PROVIDER`
   - Value: `2FACTOR`
   - Environments: ✅ Production ✅ Preview ✅ Development

   **Variable 5 (if you have SMS setup):**
   - Key: `SMS_API_KEY`
   - Value: `03d8448b-ed90-11f0-a6b2-0200cd936042`
   - Environments: ✅ Production ✅ Preview ✅ Development

3. After adding all, click **"Save"** for each

## 🚀 Step 4: Deploy

1. Scroll up to top
2. Click **"Deploy"** button
3. Wait 2-3 minutes for build to complete
4. You'll get a URL like: `https://daily-milk-keeper.vercel.app`

## 🌐 Step 5: Connect Custom Domain

1. In your new project, go to **"Settings"** → **"Domains"**
2. Click **"Add Domain"**
3. Enter: `www.maldhari.in`
4. Click **"Add"**
5. Follow DNS instructions if shown

### If DNS needs update:
- Vercel will show DNS configuration
- Update your GoDaddy DNS records as shown
- Wait 5-60 minutes for DNS propagation

### If DNS is already correct:
- Vercel will detect it automatically
- Domain will connect within a few minutes

## ✅ Step 6: Verify Everything Works

1. **Visit**: `www.maldhari.in` (or your Vercel URL)
2. **Check you see**:
   - ✅ **Three tabs: Email | Google | Mobile OTP**
   - ✅ Login/Register page with all options
   - ✅ Subscription page with UPI payment
   - ✅ All latest features working

3. **Test**:
   - Try Email signup/login
   - Try Google login
   - Try Mobile OTP registration
   - Try UPI payment flow

## 🎯 Benefits of Clean Redeploy

- ✅ No permission issues (proper GitHub account connected)
- ✅ Single clean project (no confusion)
- ✅ Domain properly linked
- ✅ All environment variables correctly set
- ✅ Latest code from GitHub deployed
- ✅ Clean deployment history

## 🔧 Troubleshooting

### If you see "usernamehunter-com" when importing:
- Click "Disconnect GitHub" or "Change GitHub Account"
- Reconnect using **`maldharimilk`** account
- Make sure you're logged into Vercel with the correct account

### If domain doesn't connect:
- Check DNS in GoDaddy matches Vercel's instructions
- Wait up to 60 minutes for DNS propagation
- Use `dig www.maldhari.in` or `nslookup www.maldhari.in` to check DNS

### If build fails:
- Check environment variables are all set
- Check root directory is correct
- Check GitHub repo is accessible

## ✅ After Setup

Once everything works:
- ✅ You'll have ONE clean project
- ✅ Domain properly connected
- ✅ Latest code deployed
- ✅ All features working
- ✅ Future pushes will auto-deploy (from correct GitHub account)
