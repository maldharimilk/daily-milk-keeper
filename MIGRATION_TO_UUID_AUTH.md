# Migration Plan: Mobile-Based Auth → UUID-Based Auth

## Current System
- Uses mobile numbers (TEXT) as `user_id`
- Custom OTP-based authentication
- RLS relies on custom headers

## Target System
- Use UUID from Supabase Auth as `user_id`
- Leverage `auth.uid()` in RLS (cryptographically secure)
- No custom headers needed

## Migration Steps

### Step 1: Add UUID column to users table
```sql
ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_uuid UUID REFERENCES auth.users(id);
CREATE INDEX IF NOT EXISTS idx_users_auth_uuid ON users(auth_uuid);
```

### Step 2: Create Supabase Auth users for existing users
- For each user in `users` table, create a Supabase Auth user
- Link `auth_uuid` to `auth.users.id`
- Keep mobile number for backward compatibility

### Step 3: Update dairy_purchases table
```sql
-- Add new UUID column
ALTER TABLE dairy_purchases ADD COLUMN IF NOT EXISTS user_uuid UUID REFERENCES users(auth_uuid);

-- Migrate existing data
UPDATE dairy_purchases dp
SET user_uuid = u.auth_uuid
FROM users u
WHERE dp.user_id = u.mobile;

-- Make user_uuid NOT NULL after migration
ALTER TABLE dairy_purchases ALTER COLUMN user_uuid SET NOT NULL;

-- Update RLS policies to use auth.uid()
DROP POLICY IF EXISTS "Users can view own dairy purchases" ON dairy_purchases;
CREATE POLICY "Users can view own dairy purchases"
ON dairy_purchases FOR SELECT
USING (user_uuid = auth.uid());
```

### Step 4: Update application code
- Use `supabase.auth.getUser()` to get UUID
- Update all queries to use `user_uuid` instead of `user_id`
- Keep `user_id` (mobile) for backward compatibility during transition

### Step 5: Remove old column (after full migration)
```sql
ALTER TABLE dairy_purchases DROP COLUMN user_id;
```

## Benefits
✅ Cryptographically secure (can't be spoofed)
✅ No custom headers needed
✅ Standard Supabase pattern
✅ Better performance (UUID indexes)

## Risks
⚠️ Requires creating Auth users for all existing users
⚠️ Requires code changes in application
⚠️ Migration downtime if not done carefully

## Recommendation
**For now**: Use the enhanced RLS solution (FIX_DAIRY_PURCHASES_SECURITY_ENHANCED.sql)
**Long-term**: Plan migration to UUID-based auth when you have time for full testing
