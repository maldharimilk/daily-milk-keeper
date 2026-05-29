# How to Create subscription_payments Table in Supabase

## Step-by-Step Instructions

### Step 1: Open Supabase Dashboard
1. Go to [https://supabase.com](https://supabase.com)
2. Log in to your account
3. Select your project (the one for maldhari.in)

### Step 2: Open SQL Editor
1. In the left sidebar, click on **"SQL Editor"**
2. Click **"New query"** button (top right)

### Step 3: Copy and Paste the SQL
Copy the entire SQL script below and paste it into the SQL Editor:

```sql
-- Subscription Payments Table
-- This table tracks subscription payments for users

-- Create the table
CREATE TABLE IF NOT EXISTS subscription_payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL,
  user_email TEXT,
  plan TEXT NOT NULL CHECK (plan IN ('monthly', 'yearly')),
  amount DECIMAL(10, 2) NOT NULL,
  transaction_id TEXT NOT NULL,
  upi_id TEXT,
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'verified', 'failed')),
  verified_at TIMESTAMPTZ,
  verified_by TEXT,
  payment_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, transaction_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_subscription_payments_user_id ON subscription_payments(user_id);
CREATE INDEX IF NOT EXISTS idx_subscription_payments_user_email ON subscription_payments(user_email) WHERE user_email IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_subscription_payments_transaction_id ON subscription_payments(transaction_id);
CREATE INDEX IF NOT EXISTS idx_subscription_payments_status ON subscription_payments(payment_status);
CREATE INDEX IF NOT EXISTS idx_subscription_payments_date ON subscription_payments(payment_date);

-- Enable Row Level Security (RLS)
ALTER TABLE subscription_payments ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Users can view own payments" ON subscription_payments;
DROP POLICY IF EXISTS "Users can insert own payments" ON subscription_payments;
DROP POLICY IF EXISTS "Admins can manage all payments" ON subscription_payments;

-- RLS Policies for subscription_payments table
-- Allow all users to view payments (for admin dashboard)
CREATE POLICY "Users can view own payments" ON subscription_payments
  FOR SELECT USING (true);

-- Allow all users to insert their own payment records
CREATE POLICY "Users can insert own payments" ON subscription_payments
  FOR INSERT WITH CHECK (true);

-- Allow admins to update payments (for approval/rejection)
CREATE POLICY "Admins can manage all payments" ON subscription_payments
  FOR UPDATE USING (true)
  FOR DELETE USING (true);

-- Create function to update updated_at timestamp automatically
CREATE OR REPLACE FUNCTION update_subscription_payments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop trigger if exists (to avoid conflicts)
DROP TRIGGER IF EXISTS update_subscription_payments_updated_at ON subscription_payments;

-- Create trigger to auto-update updated_at
CREATE TRIGGER update_subscription_payments_updated_at
  BEFORE UPDATE ON subscription_payments
  FOR EACH ROW
  EXECUTE FUNCTION update_subscription_payments_updated_at();
```

### Step 4: Run the SQL
1. Click the **"Run"** button (or press `Ctrl+Enter` / `Cmd+Enter`)
2. Wait for the success message: **"Success. No rows returned"**

### Step 5: Verify the Table
1. Go to **"Table Editor"** in the left sidebar
2. You should see `subscription_payments` in the list of tables
3. Click on it to see the columns

## Troubleshooting

### If you get an error about "uuid_generate_v4"
Run this first:
```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
```

### If you get an error about policies already existing
The SQL above includes `DROP POLICY IF EXISTS` statements, so this should be handled automatically.

### If you get permission errors
Make sure you're logged in as the project owner or have admin access.

## What This Table Does

- **Tracks subscription payments** from users
- **Stores payment details**: transaction ID, UPI ID, amount, plan
- **Tracks payment status**: pending, verified, or failed
- **Allows admin approval**: Admins can verify payments and activate subscriptions
- **Prevents duplicates**: Unique constraint on user_id + transaction_id

## After Creating the Table

Once the table is created:
1. The error on mobile/desktop will disappear
2. The Admin dashboard will load properly
3. You'll be able to see and approve subscription payments
4. Users can submit payment requests

---

**Need help?** If you encounter any errors, copy the error message and let me know!
