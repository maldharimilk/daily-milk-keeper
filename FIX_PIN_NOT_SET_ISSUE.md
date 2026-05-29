# 🔒 Fix: PIN Not Set After Logout

## ❌ Problem
After creating a PIN and logging out, when users tried to log back in, they got "PIN not set" error even though the PIN was created successfully.

## 🔍 Root Cause
When logging in via PIN, the code was:
1. Creating a user object with `passwordHash: ''` (empty string) for security
2. Calling `saveUserAsync()` with this object
3. The `saveUser()` function saw `passwordHash !== undefined` (empty string is not undefined)
4. It then did `passwordHash || null` which evaluated to `null` (empty string is falsy)
5. This **cleared the password_hash in the database**!

## ✅ Fix Applied

### 1. Updated `saveUser()` in `supabaseService.ts`
**Before:**
```typescript
if (user.passwordHash !== undefined) {
  updateData.password_hash = user.passwordHash || null; // ❌ Empty string becomes null!
}
```

**After:**
```typescript
// Only update if explicitly provided (not undefined AND not empty string)
// Empty string means "don't store locally for security" - we should NOT update the database
if (user.passwordHash !== undefined && user.passwordHash !== '') {
  updateData.password_hash = user.passwordHash; // Only update if non-empty
} else if (existingUser?.password_hash) {
  updateData.password_hash = existingUser.password_hash; // Preserve existing
}
```

### 2. Updated `Login.tsx` - Removed `passwordHash: ''`
**Before:**
```typescript
const localUser: User = {
  // ...
  passwordHash: '', // ❌ This was clearing the database!
  // ...
};
```

**After:**
```typescript
const localUser: User = {
  // ...
  // CRITICAL: Don't include passwordHash at all (not even empty string)
  // This ensures saveUser preserves the existing password_hash from database
  // ...
};
```

## ✅ Result
- PIN is now **preserved** in the database after logout
- Empty string `passwordHash` is treated as "don't update"
- Only `undefined` or non-empty hash values trigger updates
- Users can now log in with their PIN after logout

## 🛡️ Data Protection
- `password_hash` is **never cleared** unless explicitly set to `null`
- Empty strings are treated as "preserve existing value"
- PIN data is safe from accidental deletion
