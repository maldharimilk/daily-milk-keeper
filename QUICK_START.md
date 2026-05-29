# Quick Start Guide - Supabase + Vercel Setup

## 🚀 Quick Setup Steps

### 1. Supabase Setup (5 minutes)

1. **Create Supabase Project**
   - Go to [supabase.com](https://supabase.com) and sign up/login
   - Click "New Project"
   - Name: `maldhari-milk-management`
   - Choose region and set database password
   - Wait for project creation

2. **Run Database Schema**
   - In Supabase dashboard, go to **SQL Editor**
   - Open `supabase-schema.sql` from this project
   - Copy entire content and paste in SQL Editor
   - Click **Run** (or Ctrl+Enter)
   - Verify tables created in **Table Editor**

3. **Get API Keys**
   - Go to **Settings** → **API**
   - Copy:
     - **Project URL** (e.g., `https://xxxxx.supabase.co`)
     - **anon/public key** (starts with `eyJ...`)

### 2. Local Development Setup

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Create Environment File**
   ```bash
   cp .env.example .env
   ```

3. **Add Supabase Credentials to `.env`**
   ```
   VITE_SUPABASE_URL=https://xxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```

4. **Run Development Server**
   ```bash
   npm run dev
   ```

### 3. Vercel Deployment (5 minutes)

1. **Push to GitHub** (if not already done)
   ```bash
   git add .
   git commit -m "Add Supabase integration"
   git push origin main
   ```

2. **Deploy to Vercel**
   - Go to [vercel.com](https://vercel.com)
   - Click "Add New..." → "Project"
   - Import `maldharimilk/daily-milk-keeper` repository
   - Configure:
     - Framework: Vite (auto-detected)
     - Root Directory: `daily-milk-keeper-main` (if needed)
     - Build Command: `npm run build`
     - Output Directory: `dist`

3. **Add Environment Variables in Vercel**
   - Before deploying, click **Environment Variables**
   - Add:
     - `VITE_SUPABASE_URL` = Your Supabase URL
     - `VITE_SUPABASE_ANON_KEY` = Your Supabase anon key
   - Select all environments (Production, Preview, Development)

4. **Deploy**
   - Click **Deploy**
   - Wait 2-3 minutes
   - Your app will be live at `https://your-app.vercel.app`

## ✅ Verification

After deployment:
1. Visit your Vercel URL
2. Register with mobile number
3. Complete subscription
4. Add a customer
5. Check Supabase dashboard → Table Editor to see data

## 📝 Notes

- **Data Sync**: App uses localStorage for immediate access, syncs to Supabase in background
- **Offline Support**: Works offline with localStorage, syncs when online
- **Security**: RLS (Row Level Security) enabled - users can only access their own data

## 🆘 Troubleshooting

**Build fails?**
- Check environment variables are set in Vercel
- Verify Supabase URL and key are correct

**Data not syncing?**
- Check browser console for errors
- Verify Supabase credentials
- Check Supabase project is active (not paused)

**Need help?**
- See `DEPLOYMENT.md` for detailed guide
- Check Supabase docs: [supabase.com/docs](https://supabase.com/docs)
- Check Vercel docs: [vercel.com/docs](https://vercel.com/docs)
