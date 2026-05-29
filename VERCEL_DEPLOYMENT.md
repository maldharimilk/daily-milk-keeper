# Vercel Deployment Guide - Step by Step

## 🚀 Quick Deployment Steps

### Step 1: Deploy to Vercel (5 minutes)

1. **Go to Vercel Dashboard**
   - Visit: https://vercel.com/dashboard
   - Make sure you're logged in with your GitHub account

2. **Import Your Project**
   - Click **"Add New..."** → **"Project"**
   - Find and select: `maldharimilk/daily-milk-keeper`
   - Click **"Import"**

3. **Configure Project Settings**
   - **Framework Preset**: Vite (should auto-detect)
   - **Root Directory**: `daily-milk-keeper-main` (if your repo structure requires it)
   - **Build Command**: `npm run build` (should be auto-filled)
   - **Output Directory**: `dist` (should be auto-filled)
   - **Install Command**: `npm install` (should be auto-filled)

4. **Add Environment Variables** (IMPORTANT!)
   - Before clicking "Deploy", click **"Environment Variables"**
   - Add these two variables:
   
     **Variable 1:**
     - **Name**: `VITE_SUPABASE_URL`
     - **Value**: `https://prhmthkkqnfzwlnhvmwf.supabase.co`
     - **Environments**: ✅ Production, ✅ Preview, ✅ Development (check all)
   
     **Variable 2:**
     - **Name**: `VITE_SUPABASE_ANON_KEY`
     - **Value**: `sb_publishable_F-Qz3ued5wQrXmvGWAxHRQ__CY-0K4e`
     - **Environments**: ✅ Production, ✅ Preview, ✅ Development (check all)

5. **Deploy**
   - Click **"Deploy"**
   - Wait 2-3 minutes for build to complete
   - Your app will be live at: `https://your-app-name.vercel.app`

### Step 2: Connect GoDaddy Domain (10 minutes)

1. **In Vercel Dashboard**
   - Go to your project
   - Click **"Settings"** tab
   - Click **"Domains"** in left sidebar

2. **Add Your Domain**
   - Enter your GoDaddy domain (e.g., `maldharimilk.com` or `www.maldharimilk.com`)
   - Click **"Add"**

3. **Configure DNS in GoDaddy**
   - Vercel will show you DNS records to add
   - You'll see something like:
     ```
     Type: A
     Name: @
     Value: 76.76.21.21
     
     Type: CNAME
     Name: www
     Value: cname.vercel-dns.com
     ```

4. **Update GoDaddy DNS**
   - Go to: https://www.godaddy.com
   - Login to your account
   - Go to **"My Products"** → **"DNS"** → Select your domain
   - **Delete existing A and CNAME records** (if any)
   - **Add new records** as shown by Vercel:
     - Click **"Add"** → Select **"A"** record
       - Name: `@` (or leave blank)
       - Value: `76.76.21.21` (Vercel's IP - check Vercel for exact value)
       - TTL: 600 (or default)
     - Click **"Add"** → Select **"CNAME"** record
       - Name: `www`
       - Value: `cname.vercel-dns.com` (check Vercel for exact value)
       - TTL: 600 (or default)
   - **Save** all changes

5. **Wait for DNS Propagation**
   - DNS changes can take 5 minutes to 48 hours
   - Usually works within 1-2 hours
   - Vercel will show "Valid Configuration" when ready

6. **Verify Domain**
   - Go back to Vercel → Your project → Domains
   - Wait for status to show **"Valid Configuration"** (green checkmark)
   - Your site will be live at your custom domain!

### Step 3: Update Database Schema (5 minutes)

**IMPORTANT**: Add password column to your Supabase database:

1. **Go to Supabase SQL Editor**
   - https://supabase.com/dashboard/project/prhmthkkqnfzwlnhvmwf/sql/new

2. **Run This SQL**:
   ```sql
   ALTER TABLE users 
   ADD COLUMN IF NOT EXISTS password_hash TEXT;
   ```

3. **Verify**
   - Go to Table Editor
   - Check `users` table has `password_hash` column

### Step 4: Test Your Live Site

1. **Visit Your Domain**
   - Go to your custom domain (or Vercel URL)
   - Test registration with OTP
   - Test login with password/MPIN

2. **Check Supabase**
   - Verify data is syncing to Supabase
   - Check Table Editor for new users/data

## ✅ Checklist Before Going Live

- [ ] Code pushed to GitHub
- [ ] Vercel project created and deployed
- [ ] Environment variables added in Vercel
- [ ] GoDaddy DNS configured
- [ ] Domain connected in Vercel
- [ ] Database schema updated (password_hash column)
- [ ] Tested registration flow
- [ ] Tested login flow
- [ ] Verified Supabase sync

## 🔧 Troubleshooting

### Build Fails
- Check Vercel build logs
- Verify environment variables are set
- Ensure `package.json` has correct build script

### Domain Not Working
- Wait 1-2 hours for DNS propagation
- Verify DNS records in GoDaddy match Vercel's requirements
- Check Vercel domain status shows "Valid Configuration"

### OTP Not Working
- Check browser console for OTP (development mode)
- For production, integrate real SMS service (Twilio, etc.)

### Database Errors
- Verify Supabase credentials in environment variables
- Check Supabase project is active
- Run database schema SQL if needed

## 📞 Support

- Vercel Docs: https://vercel.com/docs
- Supabase Docs: https://supabase.com/docs
- GoDaddy DNS Help: https://www.godaddy.com/help
