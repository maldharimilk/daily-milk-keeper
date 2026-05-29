# Public Bill Viewing Setup Guide

## ✅ What You Get

**ONE permanent link per customer** that they can use to view their bill anytime, without login!

Example: `https://yourapp.com/view/bill/8f3KxP9QwL`

- ✅ No app download needed
- ✅ No login required
- ✅ Shows current month automatically
- ✅ Updates daily as you add entries
- ✅ Works forever (same link every month)

---

## 🚀 Setup Steps

### Step 1: Add `view_token` Column to Database

1. Go to your **Supabase Dashboard** → **SQL Editor**
2. Copy and paste the contents of `ADD_VIEW_TOKEN_COLUMN.sql`
3. Click **Run**

This will:
- Add `view_token` column to `customers` table
- Generate tokens for existing customers
- Create an index for faster lookups

### Step 2: Set Up Security (RLS Policies)

1. In **Supabase SQL Editor**, copy and paste the contents of `PUBLIC_BILL_RLS_POLICIES.sql`
2. Click **Run**

This will:
- Enable Row Level Security (RLS)
- Allow public read access via `view_token` only
- **Block all write operations** (safe!)

### Step 3: Deploy Your App

The code is already added! Just deploy:

```bash
git push
```

Vercel will automatically deploy the changes.

---

## 📱 How to Use

### For You (Milk Supplier):

1. Go to any customer's detail page
2. Click **"Copy View Link"** button
3. Share the link via WhatsApp/SMS
4. **That's it!** Same link works forever

### For Your Customers:

1. Open the link you sent
2. See their current month's bill
3. Use arrow buttons to check previous months
4. Bookmark the link for easy access

---

## 🔒 Security Features

✅ **Read-only access** - Customers can only view, never edit  
✅ **Unique tokens** - Each customer has a random, unguessable token  
✅ **RLS policies** - Supabase blocks unauthorized access  
✅ **No authentication** - No login needed (perfect for village customers)

---

## 📋 What Customers See

- Customer name and contact info
- Current month's daily milk entries
- Total liters and amount
- Payments made this month
- Remaining balance
- Month selector (to check previous months)

---

## 🎯 Key Features

1. **Auto Current Month** - Shows current month by default
2. **Month Selector** - Customers can check previous months
3. **Real-time Updates** - New entries appear automatically
4. **Mobile Friendly** - Works perfectly on phones
5. **No Login** - Zero friction for customers

---

## ⚠️ Important Notes

- **One link per customer** - Don't create monthly links
- **Token never changes** - Same link works forever
- **Bill items** (ghee, etc.) are currently only visible in your admin view
- **Payments** are shown for reference

---

## 🐛 Troubleshooting

### "Invalid link" error?
- Make sure you ran `ADD_VIEW_TOKEN_COLUMN.sql`
- Check if customer has a `view_token` in database

### Link not working?
- Verify RLS policies are set up (`PUBLIC_BILL_RLS_POLICIES.sql`)
- Check Supabase logs for errors

### Customer can't see data?
- Ensure customer has entries in `daily_entries` table
- Check that `view_token` matches in the URL

---

## 📞 Support

If you need help, check:
1. Supabase SQL Editor for any errors
2. Browser console for frontend errors
3. Vercel deployment logs

---

**That's it! Your customers can now view their bills 24/7 without any hassle! 🎉**
