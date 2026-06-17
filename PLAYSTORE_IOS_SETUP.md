# Play Store and App Store subscription setup

Maldhari uses different payment methods per channel (required by Google and Apple):

| Channel | Subscription payment | Milk bill UPI on PDF |
|---------|---------------------|----------------------|
| maldhari.in (web/PWA) | UPI, admin approves | Your customer UPI |
| Google Play app | Google Play Billing | Your customer UPI |
| Apple App Store app | Apple In-App Purchase | Your customer UPI |

Do not show direct UPI for app subscription inside Play Store or App Store builds.

## Subscription model (Google + Web)

One row on `users` — app only checks `subscription_expiry` and `subscription_status`.

| Rule | Behavior |
|------|----------|
| Payment events | `subscription_payments` ledger (UPI, Google Play, Apple) |
| Latest payment wins | Update `users` only when `new_expiry > current_expiry` |
| Mixed Google + Web | No conflict — longer expiry stays active |
| Play app | Must NOT show UPI subscription UI (already handled by `subscriptionPlatform.ts`) |

Run `ADD_SUBSCRIPTION_SOURCE.sql` in Supabase once (adds `subscription_source` + `period_end` on payments).


- Subscription page shows UPI when `VITE_APP_DISTRIBUTION=web` (default).
- Env: `VITE_UPI_ID=yourmerchant@upi`

## Google Play (Android)

### Play Console

1. Create app in Google Play Console.
2. Monetize, Products, Subscriptions: `maldhari_monthly` (299/month), `maldhari_yearly` (2999/year).
3. Link Google Merchant account.
4. Privacy policy URL: **https://maldhari.in/privacy** (required in Play Console).
5. Terms (recommended): **https://maldhari.in/terms**
6. Contact / support email: **maldhari.in@gmail.com** (also on https://maldhari.in/contact)

### Flutter WebView bridge

```javascript
window.MaldhariNative = {
  platform: 'google-play',
  purchaseSubscription: async (plan, productId) => ({
    success: true,
    plan,
    productId,
    transactionId: purchaseTokenFromPlay,
  }),
};
```

### Build env

```
VITE_APP_DISTRIBUTION=google-play
VITE_GOOGLE_PLAY_MONTHLY_SKU=maldhari_monthly
VITE_GOOGLE_PLAY_YEARLY_SKU=maldhari_yearly
```

Test: `https://maldhari.in/subscription?distribution=google-play`

### Vercel env

- `GOOGLE_PLAY_PACKAGE_NAME` (e.g. in.maldhari.app)
- `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`
- `STORE_BILLING_DEV_MODE=true` (dev only, never production)

Run `ADD_SUBSCRIPTION_PAYMENT_CHANNEL.sql` in Supabase once.

## Apple App Store (later)

- Create auto-renewable subscriptions in App Store Connect.
- Bridge: `platform: 'apple'` with `receiptData` + `transactionId`.
- Vercel: `APPLE_SHARED_SECRET`
- Build: `VITE_APP_DISTRIBUTION=apple`

## API

`POST /api/verify-store-subscription` verifies Play or Apple purchase, saves to `subscription_payments`, activates user immediately (no admin step).
