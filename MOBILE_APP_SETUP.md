# Mobile App (APK) Setup Guide

## Overview
This guide will help you convert your React web app into an Android APK for Google Play Store using **Capacitor**. 

**✅ Good News:** 
- **No data changes needed** - Your localStorage and Supabase setup will work exactly the same
- **No code changes needed** - Your existing React code will work as-is
- **Same functionality** - All features will work in the mobile app

## Prerequisites

1. **Node.js** (already installed)
2. **Android Studio** - Download from: https://developer.android.com/studio
3. **Java JDK 11 or higher** - Usually comes with Android Studio

## Step 1: Install Capacitor

```bash
npm install @capacitor/core @capacitor/cli
npm install @capacitor/android
```

## Step 2: Initialize Capacitor

```bash
npx cap init
```

When prompted:
- **App name:** Maldhari Milk Management (or your preferred name)
- **App ID:** com.maldhari.milk (or your preferred package name - must be unique)
- **Web dir:** dist (this is where Vite builds your app)

## Step 3: Update Vite Config for Mobile

Update `vite.config.ts` to set the base path:

```typescript
export default defineConfig({
  base: './', // Add this line
  server: {
    host: "::",
    port: 8080,
  },
  // ... rest of config
});
```

## Step 4: Build Your App

```bash
npm run build
```

This creates the `dist` folder with your production build.

## Step 5: Add Android Platform

```bash
npx cap add android
```

This creates the `android` folder with native Android project.

## Step 6: Sync Your App

```bash
npx cap sync
```

This copies your web app files to the Android project.

## Step 7: Open in Android Studio

```bash
npx cap open android
```

This opens your project in Android Studio.

## Step 8: Configure Android App

### 8.1 Update App Name and Package

1. In Android Studio, open `android/app/src/main/res/values/strings.xml`
2. Update the app name:
```xml
<resources>
    <string name="app_name">Maldhari Milk</string>
</resources>
```

### 8.2 Update Package Name (if needed)

1. Right-click on `android/app/src/main/java/com/maldhari/milk`
2. Refactor → Rename to your desired package name
3. Update `AndroidManifest.xml` and `build.gradle` files with new package name

### 8.3 Set App Icon

1. Use Android Asset Studio: https://romannurik.github.io/AndroidAssetStudio/
2. Generate icons and replace files in `android/app/src/main/res/mipmap-*` folders

## Step 9: Build APK

### Option A: Debug APK (for testing)

1. In Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK(s)**
2. APK will be in: `android/app/build/outputs/apk/debug/app-debug.apk`

### Option B: Release APK (for Play Store)

1. **Build → Generate Signed Bundle / APK**
2. Choose **APK**
3. Create a new keystore (save this securely - you'll need it for updates!)
4. Fill in keystore details
5. Build release APK

## Step 10: Test on Device

1. Enable **Developer Options** on your Android phone:
   - Go to Settings → About Phone
   - Tap "Build Number" 7 times
2. Enable **USB Debugging** in Developer Options
3. Connect phone via USB
4. In Android Studio, click the "Run" button (green play icon)
5. Select your device and run

## Step 11: Prepare for Play Store

### 11.1 Create App Bundle (AAB) - Recommended by Google

1. **Build → Generate Signed Bundle / APK**
2. Choose **Android App Bundle**
3. Use your keystore
4. Upload the `.aab` file to Play Console

### 11.2 Required Information for Play Store

- App name and description
- Screenshots (at least 2, up to 8)
- App icon (512x512px)
- Feature graphic (1024x500px)
- Privacy policy URL (required)
- Content rating questionnaire

## Important Notes

### Data Persistence
- ✅ **localStorage works** - Your data will persist in the app
- ✅ **Supabase works** - Cloud sync will work normally
- ✅ **No changes needed** - Your existing code works as-is

### Updates
- When you update your web app code:
  1. Run `npm run build`
  2. Run `npx cap sync`
  3. Open Android Studio and rebuild APK

### Environment Variables
- For production, you may want to hardcode your Supabase URLs in the app
- Or use Capacitor's environment variables feature

## Troubleshooting

### Issue: "Command not found: cap"
**Solution:** Use `npx cap` instead of just `cap`

### Issue: Build fails
**Solution:** 
- Make sure Android Studio is fully installed
- Check that Java JDK is properly configured
- Clean and rebuild: `cd android && ./gradlew clean`

### Issue: App crashes on launch
**Solution:**
- Check Android Studio's Logcat for errors
- Make sure all environment variables are set
- Verify network permissions in `AndroidManifest.xml`

## Next Steps

1. Test the app thoroughly on real devices
2. Set up Google Play Console account ($25 one-time fee)
3. Prepare app store listing materials
4. Submit for review

## Resources

- Capacitor Docs: https://capacitorjs.com/docs
- Android Developer Guide: https://developer.android.com/guide
- Google Play Console: https://play.google.com/console

---

**Your data is safe!** All your customer data, entries, and payments will work exactly the same in the mobile app. No changes needed to your data storage code.
