# Android App - Google Play Store Requirements

## Overview

This document outlines the requirements and configurations for publishing the Kivity Android app to Google Play Store.

## Google Play Requirements Checklist

### ✅ Completed Requirements

1. **App Signing**
   - ✅ Release keystore configured (`kivity-release-key.keystore`)
   - ✅ Signing config in `build.gradle`
   - ✅ ProGuard rules configured

2. **App Metadata**
   - ✅ App name: "Kivity - Family Activity Manager"
   - ✅ Package name: `app.kivity.mobile`
   - ✅ Version code: 11
   - ✅ Version name: 1.10.9
   - ✅ App description configured

3. **Privacy & Legal**
   - ✅ Privacy Policy URL: `https://kivity-anz.web.app/privacy`
   - ✅ Terms of Service URL: `https://kivity-anz.web.app/terms`
   - ✅ Support email: `support@kivity.app`
   - ✅ Privacy policy metadata in AndroidManifest.xml

4. **Permissions**
   - ✅ Internet permission (required)
   - ✅ Network state permission
   - ✅ WiFi state permission
   - ✅ Optional: Push notifications (if enabled)
   - ✅ Camera, location marked as optional (not required)

5. **Content Rating**
   - ✅ Content rating: "Everyone" (suitable for all ages)
   - ✅ No restricted content

6. **Technical Requirements**
   - ✅ Target SDK: Latest (API 34+)
   - ✅ Min SDK: API 22 (Android 5.1+)
   - ✅ MultiDex enabled
   - ✅ ProGuard/R8 enabled for release builds
   - ✅ Code obfuscation enabled
   - ✅ Resource shrinking enabled

7. **Offline Support**
   - ✅ Service Worker for offline caching
   - ✅ IndexedDB for data persistence
   - ✅ Network-first, cache-fallback strategy
   - ✅ Automatic cache cleanup

8. **Security**
   - ✅ Network security config (HTTPS only)
   - ✅ Cleartext traffic disabled
   - ✅ Secure storage for sensitive data

## Build Configuration

### Release Build

```bash
cd android
./gradlew assembleRelease
```

The signed APK will be located at:
```
android/app/build/outputs/apk/release/app-release.apk
```

### App Bundle (Recommended for Play Store)

```bash
cd android
./gradlew bundleRelease
```

The AAB file will be located at:
```
android/app/build/outputs/bundle/release/app-release.aab
```

## Play Store Listing Requirements

### Required Information

1. **App Title**: Kivity - Family Activity Manager (50 characters max)
2. **Short Description**: 80 characters max
   - "Transform family chaos into harmony. Smart activity manager for busy families."
3. **Full Description**: 4000 characters max
   - See `play-store-assets/PLAY_STORE_LISTING.md` for full description
4. **App Icon**: 512x512 PNG (no transparency)
5. **Feature Graphic**: 1024x500 PNG
6. **Screenshots**: 
   - Phone: At least 2, up to 8 (16:9 or 9:16)
   - Tablet: Optional (16:9 or 9:16)
   - Minimum: 320px, Maximum: 3840px
7. **Privacy Policy**: Required URL
8. **Content Rating**: Everyone
9. **Category**: Productivity / Lifestyle / Education
10. **Contact Details**: Support email required

### Content Rating

- **Rating**: Everyone
- **No restricted content**: No violence, sexual content, or mature themes
- **Family-friendly**: Suitable for all ages

### Target Audience

- **Age Group**: All ages
- **Primary Audience**: Parents managing children's activities
- **Secondary Audience**: Co-parents coordinating schedules

## Permissions Justification

### Required Permissions

1. **INTERNET**: Required for Firebase and API calls
2. **ACCESS_NETWORK_STATE**: Required to check connectivity for offline mode
3. **ACCESS_WIFI_STATE**: Required for network optimization

### Optional Permissions

1. **POST_NOTIFICATIONS**: For push notifications (Android 13+)
   - Justification: Activity reminders and co-parent updates
2. **CAMERA**: Not required (marked as optional)
3. **LOCATION**: Not required (marked as optional)

## Data Safety Section (Google Play Console)

### Data Collection

1. **Personal Information**
   - Email address (for authentication)
   - Name (optional, user-provided)
   - Children's names and ages (user-provided)

2. **Data Usage**
   - Authentication and account management
   - Activity scheduling and reminders
   - Co-parent coordination
   - Data is encrypted in transit (HTTPS)
   - Data is stored securely in Firebase

3. **Data Sharing**
   - Data is shared only with co-parents (user-initiated)
   - No data is sold to third parties
   - No data is used for advertising

4. **Data Security**
   - Encryption in transit (HTTPS/TLS)
   - Firebase security rules
   - Secure authentication (Firebase Auth)

### Privacy Policy Requirements

The privacy policy must cover:
- What data is collected
- How data is used
- How data is stored
- How data is shared
- User rights (access, deletion, etc.)
- Contact information for privacy concerns

## Testing Requirements

### Pre-Launch Testing

1. **Internal Testing**
   - Test on multiple Android versions (5.1+)
   - Test on different screen sizes
   - Test offline functionality
   - Test all core features

2. **Closed Beta Testing**
   - Invite beta testers via Play Console
   - Collect feedback
   - Fix critical issues

3. **Open Beta Testing** (Optional)
   - Public beta for wider testing
   - Gather user feedback

### Test Checklist

- [ ] App installs successfully
- [ ] App launches without crashes
- [ ] Login/Registration works
- [ ] Offline mode works
- [ ] Data syncs when back online
- [ ] Push notifications work (if enabled)
- [ ] All features accessible
- [ ] No performance issues
- [ ] No security vulnerabilities

## Release Process

### 1. Prepare Release

```bash
# Build release bundle
cd android
./gradlew bundleRelease

# Verify the bundle
bundletool build-apks --bundle=app/build/outputs/bundle/release/app-release.aab \
  --output=app-release.apks \
  --mode=universal
```

### 2. Upload to Play Console

1. Go to Google Play Console
2. Select "Kivity" app
3. Go to "Production" → "Create new release"
4. Upload the AAB file
5. Fill in release notes
6. Review and roll out

### 3. Release Notes Template

```
Version 1.10.9

New Features:
- Enhanced offline support with IndexedDB caching
- Improved service worker for better offline experience
- Comprehensive security enhancements

Improvements:
- Better performance and stability
- Enhanced UI/UX
- Bug fixes and optimizations
```

## Monitoring & Maintenance

### Post-Launch Monitoring

1. **Crash Reports**: Monitor via Firebase Crashlytics
2. **Analytics**: Track via Firebase Analytics
3. **User Reviews**: Respond to reviews in Play Console
4. **Performance**: Monitor app performance metrics

### Update Process

1. Increment version code in `build.gradle`
2. Update version name
3. Build new release bundle
4. Upload to Play Console
5. Test in internal/closed testing
6. Roll out to production

## Troubleshooting

### Common Issues

1. **App Rejected - Privacy Policy**
   - Ensure privacy policy URL is accessible
   - Ensure privacy policy covers all data collection

2. **App Rejected - Permissions**
   - Justify all permissions in Play Console
   - Mark optional permissions as not required

3. **App Rejected - Content Rating**
   - Complete content rating questionnaire
   - Ensure rating matches app content

4. **Build Errors**
   - Check ProGuard rules
   - Verify signing configuration
   - Check dependencies

## Resources

- [Google Play Console](https://play.google.com/console)
- [Play Store Policy](https://play.google.com/about/developer-content-policy/)
- [App Bundle Guide](https://developer.android.com/guide/app-bundle)
- [Data Safety Section](https://support.google.com/googleplay/android-developer/answer/10787469)

## Support

For issues or questions:
- Email: support@kivity.app
- Website: https://kivity-anz.web.app
- Privacy Policy: https://kivity-anz.web.app/privacy
- Terms of Service: https://kivity-anz.web.app/terms
