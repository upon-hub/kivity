# iOS App Build Instructions

## Current Status

- **Version**: 1.10.9
- **Build Number**: 11
- **Bundle ID**: app.kivity.mobile
- **Minimum iOS**: 14.0
- **Target Devices**: iPhone and iPad

## Prerequisites

### Required Software

1. **Xcode** (Latest version, 14.0+)
   - Download from Mac App Store
   - Includes iOS SDK and simulators
   - Required for building and archiving

2. **CocoaPods** (Dependency manager)
   ```bash
   sudo gem install cocoapods
   ```
   - Verify installation: `pod --version`

3. **Node.js and npm** (For web app build)
   - Node.js 18+ recommended
   - npm 9+ recommended

4. **Apple Developer Account** ($99/year)
   - Required for App Store submission
   - Enables code signing and distribution
   - Sign up at: https://developer.apple.com/programs/

### Required Accounts

- **Apple Developer Program**: Active membership required
- **App Store Connect**: Access to manage app submissions
- **Xcode**: Sign in with Apple ID in Xcode preferences

## Build Steps

### Step 1: Build Web App

```bash
cd kivity-app
npm install
npm run build
```

**Output:** Optimized production build in `build/` folder

### Step 2: Sync Capacitor

```bash
npx cap sync ios
```

**What this does:**
- Copies web assets to iOS project
- Updates Capacitor configuration
- Syncs all Capacitor plugins
- Prepares iOS project for build

### Step 3: Install CocoaPods Dependencies

```bash
cd ios/App
pod install
```

**Important:** Always use `pod install` after syncing Capacitor or when Podfile changes.

**Output:** Creates `App.xcworkspace` (use this, not `.xcodeproj`)

### Step 4: Open Xcode Workspace

```bash
open App.xcworkspace
```

**Critical:** Always open `.xcworkspace`, never `.xcodeproj` directly when using CocoaPods.

### Step 5: Configure Signing

1. In Xcode, select the **App** target
2. Go to **Signing & Capabilities** tab
3. Select your **Team** (Apple Developer account)
4. Ensure **Automatically manage signing** is checked
5. Verify **Bundle Identifier** is `app.kivity.mobile`

**Note:** Xcode will automatically create provisioning profiles if needed.

### Step 6: Select Build Target

1. In Xcode toolbar, select **Any iOS Device** (not a simulator)
2. This is required for creating an archive

### Step 7: Build Archive

1. In Xcode menu: **Product > Archive**
2. Wait for build to complete (may take 5-10 minutes)
3. Xcode Organizer will open automatically

**If Archive is disabled:**
- Ensure "Any iOS Device" is selected (not simulator)
- Check that signing is configured correctly
- Clean build folder: **Product > Clean Build Folder**

### Step 8: Distribute to App Store Connect

1. In Xcode Organizer, select your archive
2. Click **Distribute App**
3. Select **App Store Connect**
4. Click **Next**
5. Choose **Upload** (not Export)
6. Select **Automatically manage signing**
7. Review app information
8. Click **Upload**

**Upload Process:**
- May take 10-30 minutes depending on app size
- Check progress in Xcode Organizer
- Verify upload in App Store Connect

## Alternative: Using Transporter App

If Xcode upload fails, use Transporter:

1. Export archive: **Distribute App > Export**
2. Save `.ipa` file
3. Open **Transporter** app (from Mac App Store)
4. Drag `.ipa` file into Transporter
5. Click **Deliver**

## Version Management

### Update Version Numbers

**In Xcode:**
1. Select **App** target
2. Go to **General** tab
3. Update **Version**: 1.10.9 (Marketing Version)
4. Update **Build**: 11 (Current Project Version)

**Or edit directly:**
- File: `ios/App/App.xcodeproj/project.pbxproj`
- Search for `MARKETING_VERSION` and `CURRENT_PROJECT_VERSION`
- Update both Debug and Release configurations

### Version Numbering

- **Marketing Version** (CFBundleShortVersionString): User-facing version (e.g., 1.10.9)
- **Build Number** (CFBundleVersion): Incremental build number (e.g., 11)

**Rules:**
- Build number must increment for each App Store submission
- Marketing version can stay the same for multiple builds
- Build number must be unique per version

## Troubleshooting

### Build Errors

**Error: "No such module 'Capacitor'"**
```bash
cd ios/App
pod install
```

**Error: "Signing for App requires a development team"**
- Go to Signing & Capabilities
- Select your Apple Developer team
- Ensure "Automatically manage signing" is enabled

**Error: "Archive is disabled"**
- Select "Any iOS Device" (not simulator)
- Check signing configuration
- Clean build folder: Product > Clean Build Folder

**Error: "Code signing is required"**
- Ensure Apple Developer account is signed in Xcode
- Check Signing & Capabilities settings
- Verify bundle identifier matches App Store Connect

### Pod Installation Issues

**Error: "CocoaPods not installed"**
```bash
sudo gem install cocoapods
```

**Error: "Pod install fails"**
```bash
cd ios/App
pod deintegrate
pod install
```

**Error: "Unable to find a specification"**
```bash
pod repo update
pod install
```

### Sync Issues

**Web assets not updating:**
```bash
cd kivity-app
npm run build
npx cap sync ios
cd ios/App
pod install
```

**Capacitor plugins not working:**
- Verify plugins are installed: `npm list @capacitor/`
- Sync again: `npx cap sync ios`
- Reinstall pods: `pod install`

### Upload Issues

**Error: "Invalid Bundle"**
- Check Info.plist for required keys
- Verify version numbers are correct
- Ensure bundle identifier matches App Store Connect

**Error: "Missing Compliance"**
- Answer encryption export compliance in App Store Connect
- Or set `ITSAppUsesNonExemptEncryption` to `false` in Info.plist (already done)

**Error: "Invalid Provisioning Profile"**
- In Xcode: Product > Clean Build Folder
- Re-archive the app
- Ensure signing is configured correctly

## File Locations

- **Xcode Project**: `kivity-app/ios/App/App.xcodeproj`
- **Xcode Workspace**: `kivity-app/ios/App/App.xcworkspace`
- **Info.plist**: `kivity-app/ios/App/App/Info.plist`
- **Podfile**: `kivity-app/ios/App/Podfile`
- **Web Assets**: `kivity-app/ios/App/App/public/`
- **Archive**: `~/Library/Developer/Xcode/Archives/`

## Build Checklist

### Pre-Build
- [ ] Web app built successfully (`npm run build`)
- [ ] Capacitor synced (`npx cap sync ios`)
- [ ] CocoaPods installed (`pod install`)
- [ ] Xcode workspace opened (not .xcodeproj)
- [ ] Signing configured with Apple Developer team
- [ ] Version numbers updated (1.10.9 / 11)

### Build Process
- [ ] Archive created successfully
- [ ] No build errors or warnings
- [ ] App size is reasonable (< 100 MB)

### Post-Build
- [ ] Archive uploaded to App Store Connect
- [ ] Upload completed without errors
- [ ] App appears in App Store Connect
- [ ] Version information is correct
- [ ] Ready for App Store submission

## Next Steps After Build

1. Go to [App Store Connect](https://appstoreconnect.apple.com)
2. Navigate to your app
3. Go to **App Store** tab
4. Create new version or update existing
5. Upload screenshots and metadata
6. Submit for review

See `IOS_APP_STORE_CHECKLIST.md` for detailed submission requirements.

## Support

For build issues:
- Check Xcode build logs
- Review CocoaPods installation
- Verify Apple Developer account status
- Check Capacitor documentation: https://capacitorjs.com/docs/ios

---

*Build Instructions for Kivity iOS App v1.10.9*
*Last Updated: January 2025*
