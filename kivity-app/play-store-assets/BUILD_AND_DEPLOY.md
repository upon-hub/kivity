# Kivity - Android Build & Deployment Guide
**Version:** 1.10.9
**Last Updated:** January 2025

---

## 🚀 Quick Start - Build APK/AAB

### Prerequisites

```bash
# Required Tools
- Node.js 18+
- npm 9+
- Java JDK 17+
- Android SDK (via Android Studio)
- Gradle 8.11.1+
```

### Environment Setup

```bash
# Set JAVA_HOME (Windows)
set JAVA_HOME=C:\Program Files\Java\jdk-17

# Set ANDROID_HOME (Windows)
set ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk

# Verify installations
java -version
gradle -v
```

---

## 📦 Build Commands

### Step 1: Build Web App

```bash
cd kivity-app
npm install
npm run build-force
```

**Output:** Optimized production build in `build/` folder

### Step 2: Sync to Android

```bash
npx cap sync android
```

**What this does:**
- Copies web assets to Android project
- Updates Capacitor configuration
- Syncs all Capacitor plugins
- Prepares Android project for build

### Step 3: Build APK (Debug)

```bash
cd android
./gradlew assembleDebug
```

**Output Location:**
```
android/app/build/outputs/apk/debug/app-debug.apk
```

**Use Case:** Testing on devices, internal distribution

### Step 4: Build APK (Release)

```bash
cd android
./gradlew assembleRelease
```

**Output Location:**
```
android/app/build/outputs/apk/release/app-release.apk
```

**Features:**
✓ Code minified with R8
✓ Resources shrunk
✓ Signed with release keystore
✓ Optimized for production

**File Size:** ~15-25 MB (vs ~40-50 MB debug)

### Step 5: Build AAB (App Bundle) - Recommended for Play Store

```bash
cd android
./gradlew bundleRelease
```

**Output Location:**
```
android/app/build/outputs/bundle/release/app-release.aab
```

**Why AAB?**
- ✓ **Smaller Downloads** - Google Play generates optimized APKs
- ✓ **Dynamic Delivery** - Users only download what they need
- ✓ **Required for Play Store** - Google's preferred format
- ✓ **Better Performance** - Smaller install size

**File Size:** ~10-15 MB (AAB), ~8-12 MB (delivered APK)

---

## 🔐 Signing Configuration

### Current Keystore Info

**Location:** `android/app/kivity-release-key.keystore`

**Configuration (in build.gradle):**
```gradle
signingConfigs {
    release {
        storeFile file('kivity-release-key.keystore')
        storePassword '<set in android/signing.properties>'
        keyAlias 'kivity-key'
        keyPassword '<set in android/signing.properties>'
    }
}
```

### ⚠️ Security Best Practices

**For Production:**
1. **NEVER commit keystore to git**
2. **NEVER hardcode passwords in build.gradle**
3. **Use environment variables or gradle.properties**

**Recommended Setup:**

Create `android/keystore.properties`:
```properties
storePassword=YOUR_STORE_PASSWORD
keyPassword=YOUR_KEY_PASSWORD
keyAlias=kivity-key
storeFile=kivity-release-key.keystore
```

Update `android/app/build.gradle`:
```gradle
def keystorePropertiesFile = rootProject.file("keystore.properties")
def keystoreProperties = new Properties()
keystoreProperties.load(new FileInputStream(keystorePropertiesFile))

android {
    signingConfigs {
        release {
            storeFile file(keystoreProperties['storeFile'])
            storePassword keystoreProperties['storePassword']
            keyAlias keystoreProperties['keyAlias']
            keyPassword keystoreProperties['keyPassword']
        }
    }
}
```

Add to `.gitignore`:
```
keystore.properties
*.keystore
```

---

## 🧪 Testing the Build

### Install APK on Device

**Via USB (ADB):**
```bash
adb install android/app/build/outputs/apk/release/app-release.apk
```

**Via File Transfer:**
1. Copy APK to device
2. Enable "Install from Unknown Sources"
3. Open APK file on device
4. Follow installation prompts

### Test Checklist

- [ ] App launches successfully
- [ ] All screens load correctly
- [ ] Login/Registration works
- [ ] Firebase connection successful
- [ ] Calendar displays activities
- [ ] Color coding visible
- [ ] Navigation works smoothly
- [ ] No crashes or errors
- [ ] Performance is acceptable
- [ ] Splash screen displays correctly
- [ ] Status bar color is cyan (#06B6D4)
- [ ] App icon appears correctly

---

## 🏪 Google Play Console Deployment

### First Time Setup

1. **Create Play Console Account**
   - Go to https://play.google.com/console
   - Pay $25 one-time registration fee
   - Complete developer profile

2. **Create New App**
   - Click "Create app"
   - App name: "Kivity - Family Activity Manager"
   - Default language: English (United States)
   - App or game: App
   - Free or paid: Free (with in-app purchases)

3. **Complete Store Listing**
   - Upload app icon (512x512)
   - Upload feature graphic (1024x500)
   - Add screenshots (minimum 2)
   - Write descriptions (use PLAY_STORE_LISTING.md)
   - Set category: Productivity
   - Add contact details
   - Privacy policy URL: https://kivity.app/privacy

4. **Set Up Content Rating**
   - Complete questionnaire
   - Target age: Everyone
   - Submit for rating

5. **Set Up Pricing & Distribution**
   - Countries: Select all (or target markets)
   - Pricing: Free
   - In-app purchases: Yes
   - Ads: No
   - Target audience: General

### Upload AAB

1. **Navigate to Production Track**
   - Go to "Production" in left menu
   - Click "Create new release"

2. **Upload App Bundle**
   - Click "Upload"
   - Select `app-release.aab`
   - Wait for processing

3. **Add Release Notes**
   ```
   Version 1.10.9 - Initial Release

   • Smart family activity management
   • Beautiful calendar views
   • Co-parent coordination (Premium)
   • Multiple children profiles (Premium)
   • Conflict detection and reminders
   • PDF calendar export
   • Offline support

   Join 1,000+ organized families today!
   ```

4. **Review & Rollout**
   - Review all information
   - Choose rollout percentage (start with 10-20%)
   - Click "Start rollout to Production"

5. **Review Process**
   - Google review typically takes 1-3 days
   - Check email for approval/rejection
   - Address any issues if rejected

---

## 🔄 Update Process (Subsequent Releases)

### Version Bump

1. **Update version in `build.gradle`:**
   ```gradle
   versionCode 12  // Increment by 1
   versionName "1.11.0"  // Update version number
   ```

2. **Update package.json:**
   ```json
   "version": "1.11.0"
   ```

3. **Update LanguageContext.tsx:**
   ```typescript
   'landing.footer.version': 'v 1.11.0'
   ```

### Build & Upload

```bash
# Build web app
npm run build-force

# Sync to Android
npx cap sync android

# Build AAB
cd android && ./gradlew bundleRelease

# Upload to Play Console
# Navigate to Play Console > Production > Create new release
# Upload new AAB
# Add release notes
# Submit for review
```

---

## 🐛 Troubleshooting

### Build Failures

**"Could not find or load main class org.gradle.wrapper.GradleWrapperMain"**
```bash
cd android
gradle wrapper
```

**"SDK location not found"**
Create `android/local.properties`:
```properties
sdk.dir=C\:\\Users\\YourName\\AppData\\Local\\Android\\Sdk
```

**"Keystore file not found"**
- Ensure `kivity-release-key.keystore` is in `android/app/`
- Check file path in build.gradle

**"Execution failed for task ':app:minifyReleaseWithR8'"**
- Check ProGuard rules are correct
- Review build logs for specific errors
- May need to add keep rules for certain classes

### Runtime Issues

**App crashes on launch**
- Check ProGuard rules aren't removing required classes
- Review crash logs in Android Studio Logcat
- Test debug build to isolate issue

**Firebase not connecting**
- Ensure `google-services.json` is present
- Verify Firebase config is correct
- Check network permissions in AndroidManifest.xml

**White screen / blank page**
- Verify web assets were synced correctly
- Check capacitor.config.ts webDir points to 'build'
- Ensure index.html loads correctly

---

## 📊 Performance Optimization

### Build Time Optimization

**Enable Gradle Daemon:**
```properties
# gradle.properties
org.gradle.daemon=true
org.gradle.parallel=true
org.gradle.caching=true
```

**Use Build Cache:**
```bash
./gradlew assembleRelease --build-cache
```

**Clean Build (if issues):**
```bash
./gradlew clean
./gradlew assembleRelease
```

### APK Size Optimization

**Current optimizations enabled:**
- ✓ R8 code shrinking
- ✓ Resource shrinking
- ✓ ProGuard obfuscation
- ✓ APK/ABI splitting
- ✓ WebP images
- ✓ Vector drawables

**Further optimization:**
- Use Android App Bundle (AAB) for dynamic delivery
- Enable density splits in build.gradle
- Optimize images in web build
- Remove unused dependencies

---

## 🔍 Build Analysis

### Analyze APK Size

```bash
# Build analyzer in Android Studio
# Open > Analyze APK > Select app-release.apk

# Command line
./gradlew assembleRelease --scan
```

**What to check:**
- Total APK size (target: <20 MB)
- Largest files/folders
- Unused resources
- Duplicate files

### Performance Profiling

```bash
# Build with profiling
./gradlew assembleRelease --profile

# Report location:
android/build/reports/profile/
```

---

## 📝 Build Checklist

### Pre-Build
- [ ] Web app code is tested and working
- [ ] Version numbers updated (build.gradle, package.json)
- [ ] Release notes prepared
- [ ] Keystore file is available
- [ ] Firebase config is correct
- [ ] All dependencies updated

### Build Process
- [ ] Web app built successfully (`npm run build-force`)
- [ ] Capacitor synced (`npx cap sync android`)
- [ ] Release build completed (`./gradlew bundleRelease`)
- [ ] No build warnings or errors
- [ ] AAB file generated successfully

### Post-Build
- [ ] APK/AAB installed and tested on device
- [ ] App launches without crashes
- [ ] All features work correctly
- [ ] Performance is acceptable
- [ ] Signing configuration verified
- [ ] Upload to Play Console completed
- [ ] Release notes added
- [ ] Submitted for review

---

## 🚀 Continuous Deployment (Future)

### GitHub Actions (Recommended)

Create `.github/workflows/android-release.yml`:

```yaml
name: Android Release Build

on:
  push:
    tags:
      - 'v*'

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
    - uses: actions/checkout@v2

    - name: Set up Node.js
      uses: actions/setup-node@v2
      with:
        node-version: '18'

    - name: Set up JDK
      uses: actions/setup-java@v2
      with:
        java-version: '17'
        distribution: 'adopt'

    - name: Install dependencies
      run: |
        cd kivity-app
        npm install

    - name: Build web app
      run: |
        cd kivity-app
        npm run build-force

    - name: Sync Capacitor
      run: |
        cd kivity-app
        npx cap sync android

    - name: Build AAB
      run: |
        cd kivity-app/android
        ./gradlew bundleRelease

    - name: Upload to Play Console
      # Use play-store-upload action or manual upload
```

---

## 📞 Support & Resources

**Official Documentation:**
- Capacitor: https://capacitorjs.com/docs
- Android: https://developer.android.com
- Google Play: https://play.google.com/console/about/guides

**Kivity Specific:**
- Main repo: [Your Git Repository]
- Issues: [Your Issue Tracker]
- Documentation: https://kivity.app/docs

---

*Build & Deployment Guide for Kivity Android App v1.10.9*
*Last Updated: January 2025*
