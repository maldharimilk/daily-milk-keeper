# Deployment Guide - Maldhari Milk Management

This guide will help you deploy the Maldhari Milk Management app to Vercel with Supabase backend.

## Prerequisites

1. **Supabase Account**: Sign up at [supabase.com](https://supabase.com)
2. **Vercel Account**: Sign up at [vercel.com](https://vercel.com)
3. **GitHub Account**: Your code should be on GitHub

## Step 1: Set Up Supabase Database

### 1.1 Create a New Supabase Project

1. Go to [app.supabase.com](https://app.supabase.com)
2. Click "New Project"
3. Fill in:
   - **Name**: `maldhari-milk-management` (or your preferred name)
   - **Database Password**: Choose a strong password (save it!)
   - **Region**: Choose closest to your users
4. Click "Create new project"
5. Wait for the project to be created (takes 1-2 minutes)

### 1.2 Run Database Schema

1. In your Supabase project, go to **SQL Editor** (left sidebar)
2. Click "New Query"
3. Copy and paste the entire contents of `supabase-schema.sql`
4. Click "Run" (or press Ctrl+Enter)
5. Verify tables are created by going to **Table Editor** (left sidebar)

### 1.3 Get Your Supabase Credentials

1. Go to **Settings** → **API** (left sidebar)
2. You'll see:
   - **Project URL**: Copy this (e.g., `https://xxxxx.supabase.co`)
   - **anon/public key**: Copy this (starts with `eyJ...`)

## Step 2: Configure Environment Variables

### 2.1 Local Development

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Open `.env` and add your Supabase credentials:
   ```
   VITE_SUPABASE_URL=https://xxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```

### 2.2 Vercel Deployment

You'll add these in Step 3.

## Step 3: Deploy to Vercel

### 3.1 Connect GitHub Repository

1. Go to [vercel.com](https://vercel.com)
2. Click "Add New..." → "Project"
3. Import your GitHub repository: `maldharimilk/daily-milk-keeper`
4. Click "Import"

### 3.2 Configure Project Settings

1. **Framework Preset**: Vite (should auto-detect)
2. **Root Directory**: `daily-milk-keeper-main` (if your repo structure requires it)
3. **Build Command**: `npm run build` (should be auto-filled)
4. **Output Directory**: `dist` (should be auto-filled)
5. **Install Command**: `npm install` (should be auto-filled)

### 3.3 Add Environment Variables

Before deploying, click "Environment Variables" and add:

- **Name**: `VITE_SUPABASE_URL`
  - **Value**: Your Supabase Project URL (from Step 1.3)
  - **Environments**: Production, Preview, Development (check all)

- **Name**: `VITE_SUPABASE_ANON_KEY`
  - **Value**: Your Supabase anon key (from Step 1.3)
  - **Environments**: Production, Preview, Development (check all)

### 3.4 Deploy

1. Click "Deploy"
2. Wait for the build to complete (2-3 minutes)
3. Once deployed, you'll get a URL like: `https://your-app.vercel.app`

## Step 4: Test Your Deployment

1. Visit your Vercel deployment URL
2. Register with a mobile number
3. Complete subscription payment
4. Add a customer
5. Create a daily entry
6. Verify data is saved in Supabase:
   - Go to Supabase Dashboard → Table Editor
   - Check `users`, `customers`, `daily_entries` tables

## Step 5: Custom Domain (Optional)

1. In Vercel project settings, go to **Domains**
2. Add your custom domain
3. Follow DNS configuration instructions
4. Wait for DNS propagation (can take up to 48 hours)

## Troubleshooting

### Build Fails on Vercel

- Check build logs in Vercel dashboard
- Ensure all environment variables are set
- Verify `package.json` has correct build script

### Database Connection Issues

- Verify Supabase URL and key are correct
- Check Supabase project is active (not paused)
- Ensure RLS policies are set correctly

### Data Not Syncing

- Check browser console for errors
- Verify Supabase credentials in environment variables
- Check Supabase logs in dashboard

## Support

For issues or questions:
- Check Supabase documentation: [supabase.com/docs](https://supabase.com/docs)
- Check Vercel documentation: [vercel.com/docs](https://vercel.com/docs)
- GitHub Issues: [github.com/maldharimilk/daily-milk-keeper](https://github.com/maldharimilk/daily-milk-keeper)
