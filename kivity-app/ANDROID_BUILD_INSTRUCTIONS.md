# Android App Build Instructions

## Current Status

- **Version Code**: 11
- **Version Name**: 1.10.9
- **Package ID**: app.kivity.mobile
- **Target SDK**: 35 (Android 15)
- **Min SDK**: 23 (Android 5.1)

## Prerequisites

1. **Java Development Kit (JDK)**
   - Required: JDK 11 or higher
   - Check: `java -version`

2. **Android Studio** (Optional but recommended)
   - For GUI-based building and testing
   - Download: https://developer.android.com/studio

3. **Android SDK**
   - Included with Android Studio
   - Or install via command line tools

4. **Gradle**
   - Included in project (gradlew wrapper)
   - No separate installation needed

## Build Steps

### Step 1: Sync Capacitor (Update Web Assets)

```bash
cd kivity-app
npm run build
npx cap sync android
```

This copies the latest web build to the Android app.

### Step 2: Build Android App Bundle (AAB) for Google Play

**Windows (PowerShell):**
```powershell
cd android
.\gradlew.bat bundleRelease
```

**Mac/Linux:**
```bash
cd android
./gradlew bundleRelease
```

**Output Location:**
```
android/app/build/outputs/bundle/release/app-release.aab
```

### Step 3: Build APK (Alternative - for direct installation)

**Windows (PowerShell):**
```powershell
cd android
.\gradlew.bat assembleRelease
```

**Mac/Linux:**
```bash
cd android
./gradlew assembleRelease
```

**Output Location:**
```
android/app/build/outputs/apk/release/app-release.apk
```

## Build Configuration

### Signing Configuration

The app is configured with a release keystore:
- **Keystore**: `android/app/kivity-release-key.keystore`
- **Key Alias**: `kivity-key`
- **Passwords**: Configured in `build.gradle`

⚠️ **IMPORTANT**: Keep the keystore file secure. You'll need it for all future updates.

### ProGuard/R8

- **Enabled**: Yes (for release builds)
- **Rules**: `android/app/proguard-rules.pro`
- **Optimization**: Code minification and obfuscation enabled

### Build Features

- ✅ MultiDex enabled
- ✅ Code obfuscation (R8)
- ✅ Resource shrinking
- ✅ APK/AAB signing
- ✅ Zip alignment

## Google Play Store Upload

### Before Uploading

1. **Verify Build**
   - Check version code and name
   - Test on device/emulator
   - Verify all features work

2. **Prepare Store Listing**
   - App name: "Kivity - Family Activity Manager"
   - Short description (80 chars max)
   - Full description (4000 chars max)
   - Screenshots (at least 2, up to 8)
   - Feature graphic (1024x500)
   - App icon (512x512)

3. **Complete Data Safety Section**
   - Data collection details
   - Data usage purposes
   - Data sharing information
   - Security practices

### Upload Process

1. Go to [Google Play Console](https://play.google.com/console)
2. Select "Kivity" app (or create new)
3. Go to "Production" → "Create new release"
4. Upload the AAB file: `android/app/build/outputs/bundle/release/app-release.aab`
5. Fill in release notes
6. Review and roll out

### Release Notes Template

```
Version 1.10.9

New Features:
- Enhanced offline support with IndexedDB caching
- Comprehensive security enhancements (DDoS protection, rate limiting)
- Professional business consultant landing page
- Improved service worker for better offline experience

Improvements:
- Better performance and stability
- Enhanced UI/UX with modern animations
- Bug fixes and optimizations
- Google Play Store compliance updates
```

## Troubleshooting

### Build Errors

**Error: "SDK location not found"**
- Solution: Create `android/local.properties` with:
  ```
  sdk.dir=C:\\Users\\YourName\\AppData\\Local\\Android\\Sdk
  ```

**Error: "Gradle sync failed"**
- Solution: Run `cd android && gradlew clean` then rebuild

**Error: "Keystore not found"**
- Solution: Ensure `kivity-release-key.keystore` exists in `android/app/`

### Common Issues

1. **Build takes too long**
   - First build downloads dependencies (one-time)
   - Subsequent builds are faster

2. **Out of memory errors**
   - Increase Gradle memory in `android/gradle.properties`:
     ```
     org.gradle.jvmargs=-Xmx4096m
     ```

3. **Signing errors**
   - Verify keystore file exists
   - Check passwords in `build.gradle`

## File Locations

- **AAB (App Bundle)**: `android/app/build/outputs/bundle/release/app-release.aab`
- **APK (Installation)**: `android/app/build/outputs/apk/release/app-release.apk`
- **Keystore**: `android/app/kivity-release-key.keystore`
- **ProGuard Rules**: `android/app/proguard-rules.pro`
- **Manifest**: `android/app/src/main/AndroidManifest.xml`

## Next Steps After Build

1. ✅ Test the AAB/APK on a device
2. ✅ Verify all features work correctly
3. ✅ Check app size (should be reasonable)
4. ✅ Upload to Google Play Console
5. ✅ Complete store listing information
6. ✅ Submit for review

## Support

For build issues:
- Check Android Studio logs
- Review Gradle build output
- Verify all dependencies are installed
- Ensure Java/JDK is properly configured
