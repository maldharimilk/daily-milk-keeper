# 🔧 Fix: "No API key found in request" Error

## ❌ Error
```
Error: No API key found in request
Failed to load resource: the server responded with a status of 401
```

## 🔍 Root Cause
The custom `fetch` function in `supabase.ts` was overriding Supabase's default headers, which include the required `apikey` header. This caused all Supabase requests to fail with 401 errors.

## ✅ Fix Applied

### Updated `src/lib/supabase.ts`

**Before:**
```typescript
fetch: (url, options = {}) => {
  const currentMobile = getCurrentUserMobile();
  return fetch(url, {
    ...options,
    headers: {
      ...options.headers,
      'x-user-mobile': currentMobile || '',
    },
  });
}
```

**After:**
```typescript
fetch: (url, options = {}) => {
  const currentMobile = getCurrentUserMobile();
  const defaultHeaders: HeadersInit = {
    'apikey': supabaseAnonKey, // CRITICAL: Add API key header
    'Authorization': `Bearer ${supabaseAnonKey}`, // CRITICAL: Add Authorization header
    'x-user-mobile': currentMobile || '',
    ...options.headers, // Preserve any existing headers
  };
  
  return fetch(url, {
    ...options,
    headers: defaultHeaders,
  });
}
```

## 🎯 What This Fixes

1. ✅ **API Key Header**: Now includes `apikey` header in all requests
2. ✅ **Authorization Header**: Includes `Authorization: Bearer <key>` header
3. ✅ **Custom Header**: Still includes `x-user-mobile` for RLS
4. ✅ **Preserves Headers**: Doesn't override existing headers

## ⚠️ Important Notes

1. **Environment Variables**: Make sure these are set:
   - `VITE_SUPABASE_URL` - Your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY` - Your Supabase anon key

2. **Check Local Development**:
   - Create `.env` file in project root
   - Add: `VITE_SUPABASE_URL=...` and `VITE_SUPABASE_ANON_KEY=...`
   - Restart dev server after adding

3. **Check Production (Vercel)**:
   - Go to Vercel Dashboard → Settings → Environment Variables
   - Verify `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set
   - Redeploy after adding/updating variables

## 🧪 Testing

After the fix, these should work:
- ✅ Loading customers
- ✅ Loading dairy purchases
- ✅ Saving user data
- ✅ All Supabase queries

## 📝 Related Files

- `src/lib/supabase.ts` - Supabase client configuration
- `.env` - Local environment variables (not committed to git)
- Vercel Environment Variables - Production environment variables
