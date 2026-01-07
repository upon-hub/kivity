# iOS App Store Submission Checklist

## Overview

This checklist covers all requirements for submitting Kivity iOS app to the App Store. Complete each section before submission.

## App Store Connect Setup

### 1. App Information

- [ ] **App Name**: "Kivity - Family Activity Manager" (50 characters max)
- [ ] **Subtitle**: 30 characters max (optional but recommended)
  - Example: "Smart family activity organizer"
- [ ] **Primary Language**: English
- [ ] **Bundle ID**: `app.kivity.mobile` (must match Xcode project)
- [ ] **SKU**: Unique identifier (e.g., `kivity-ios-001`)
- [ ] **Category**: 
  - Primary: Productivity
  - Secondary: Lifestyle (optional)

### 2. Pricing and Availability

- [ ] **Price**: Free
- [ ] **Availability**: 
  - [ ] All countries, OR
  - [ ] Selected countries only
- [ ] **In-App Purchases**: 
  - [ ] Premium upgrade ($4.99 one-time)
  - [ ] Configure in App Store Connect
  - [ ] Set up product ID and pricing

### 3. App Privacy

- [ ] **Privacy Policy URL**: `https://kivity-anz.web.app/privacy`
  - Must be accessible and complete
  - Required for submission
- [ ] **Privacy Practices**: 
  - [ ] Complete privacy questionnaire
  - [ ] Disclose data collection (if any)
  - [ ] Specify data usage purposes
  - [ ] Indicate tracking status (Kivity does not track)

**Data Collection Disclosure:**
- Email address: User-provided, for authentication
- Names: User-provided, for profiles
- No tracking across apps or websites
- No third-party analytics

### 4. App Review Information

- [ ] **Contact Information**:
  - First Name: [Your Name]
  - Last Name: [Your Name]
  - Phone Number: [Your Phone]
  - Email: support@kivity.app
- [ ] **Demo Account** (if login required):
  - Username: [Test Account Email]
  - Password: [Test Account Password]
  - Notes: "This is a demo account for App Store review"
- [ ] **Notes for Reviewer**:
  - Explain app functionality
  - Mention any special features
  - Note if app requires specific setup

### 5. Version Information

- [ ] **Version**: 1.10.9
- [ ] **Build**: 11
- [ ] **What's New in This Version**:
  ```
  Version 1.10.9 - Initial Release

  • Smart family activity management
  • Beautiful calendar views
  • Co-parent coordination (Premium)
  • Multiple children profiles (Premium)
  • Conflict detection and reminders
  • PDF calendar export
  • Offline support
  • Enhanced security features
  ```

## App Store Listing

### 6. Screenshots (Required)

**iPhone Screenshots:**
- [ ] At least 2 screenshots required
- [ ] Up to 10 screenshots allowed
- [ ] Sizes needed:
  - 6.7" iPhone (1290 x 2796 pixels) - Required
  - 6.5" iPhone (1242 x 2688 pixels) - Optional
  - 5.5" iPhone (1242 x 2208 pixels) - Optional
- [ ] Recommended screenshots:
  1. Dashboard/Home screen
  2. Calendar view
  3. Activities list
  4. Child profiles
  5. Co-parent management (if applicable)

**iPad Screenshots:**
- [ ] Optional but recommended
- [ ] 12.9" iPad Pro (2048 x 2732 pixels)
- [ ] 11" iPad Pro (1668 x 2388 pixels)

**Screenshot Guidelines:**
- No text overlays or borders
- Show actual app interface
- Use device frames (optional)
- Highlight key features
- Consistent design style

### 7. App Preview Video (Optional)

- [ ] Create video (optional but recommended)
- [ ] 15-30 seconds
- [ ] Show key features
- [ ] Same sizes as screenshots
- [ ] Upload to App Store Connect

### 8. App Description

- [ ] **Description** (4000 characters max):
  ```
  Transform family chaos into harmony with Kivity, the smart activity manager designed for busy families.

  KEY FEATURES:
  
  📅 Smart Calendar Management
  - Beautiful calendar views (daily, weekly, monthly)
  - Color-coded activities per child
  - Recurring activity support
  - PDF calendar export
  
  👨‍👩‍👧‍👦 Family Coordination
  - Multiple children profiles
  - Co-parent real-time sync (Premium)
  - Shared schedules between households
  - Activity conflict detection
  
  📋 Activity Tracking
  - Create and manage activities
  - Set reminders and notifications
  - Track weekly activity hours
  - Add notes and locations
  
  🎯 Premium Features
  - Co-parent coordination
  - Multiple children support
  - Advanced conflict detection
  - Priority support
  
  PERFECT FOR:
  - Busy parents managing multiple children
  - Co-parents coordinating schedules
  - Families with packed activity calendars
  - Anyone who wants organized family life
  
  WHY KIVITY?
  - No expensive hardware required
  - Access anywhere, anytime
  - Real-time sync between devices
  - Beautiful, intuitive interface
  - One-time premium payment ($4.99)
  
  Join thousands of organized families today!
  ```

- [ ] **Keywords** (100 characters max):
  ```
  family, calendar, activities, schedule, co-parent, children, organizer, planning
  ```

- [ ] **Promotional Text** (170 characters max, optional):
  ```
  New: Enhanced offline support and security features. Organize your family's busy schedule with ease!
  ```

- [ ] **Support URL**: `mailto:support@kivity.app` or `https://kivity-anz.web.app`

- [ ] **Marketing URL** (optional): `https://kivity-anz.web.app`

### 9. App Icon

- [ ] **App Icon**: 1024 x 1024 pixels
  - PNG format
  - No transparency
  - No rounded corners (iOS adds them)
  - No text or borders
  - High quality, recognizable at small sizes

**Icon Requirements:**
- Must represent the app
- Should match Android icon (if applicable)
- Follow Apple's Human Interface Guidelines
- Test at various sizes

### 10. Content Rating

- [ ] **Complete Content Rating Questionnaire**
- [ ] **Expected Rating**: 4+ (Everyone)
- [ ] **No Restricted Content**:
  - No violence
  - No sexual content
  - No mature themes
  - No gambling
  - No alcohol/drug references

**Questionnaire Answers:**
- Medical/Treatment Information: No
- Unrestricted Web Access: No (app uses HTTPS only)
- Gambling/Contests: No
- Horror/Fear Themes: No
- Profanity/Crude Humor: No
- Sexual Content/Nudity: No
- Violence: No
- Alcohol/Tobacco/Drugs: No
- Mature/Suggestive Themes: No
- Simulated Gambling: No

## Technical Requirements

### 11. Build and Archive

- [ ] **Version Numbers**: 1.10.9 (Marketing) / 11 (Build)
- [ ] **Bundle ID**: `app.kivity.mobile`
- [ ] **Signing**: Configured with Apple Developer team
- [ ] **Archive Created**: Successfully built in Xcode
- [ ] **Uploaded to App Store Connect**: No errors

### 12. App Capabilities

- [ ] **Push Notifications**: Configured (if used)
- [ ] **Background Modes**: Configured (if used)
- [ ] **Associated Domains**: Configured (if using Universal Links)
- [ ] **In-App Purchases**: Set up in App Store Connect

### 13. Compliance

- [ ] **Export Compliance**: 
  - App uses standard encryption (HTTPS/TLS)
  - Set `ITSAppUsesNonExemptEncryption` to `false` in Info.plist
- [ ] **Content Rights**: 
  - All content is original or properly licensed
  - No copyright violations
- [ ] **Advertising Identifier**: 
  - Not used (Kivity does not track)

## Pre-Submission Testing

### 14. Device Testing

- [ ] **Tested on Physical iPhone**: 
  - Latest iOS version
  - Previous iOS version (if supporting)
- [ ] **Tested on iPad** (if supported):
  - Verify layout and functionality
- [ ] **All Features Work**:
  - [ ] Login/Registration
  - [ ] Calendar views
  - [ ] Activity creation/editing
  - [ ] Child profiles
  - [ ] Co-parent features (Premium)
  - [ ] Offline functionality
  - [ ] Firebase connectivity

### 15. App Store Connect Testing

- [ ] **TestFlight** (Optional but recommended):
  - [ ] Internal testing completed
  - [ ] External testing completed (if applicable)
  - [ ] Feedback collected and addressed

## Submission Process

### 16. Final Review

- [ ] All checklist items completed
- [ ] Screenshots uploaded
- [ ] Description finalized
- [ ] Privacy policy accessible
- [ ] Support contact information correct
- [ ] Version information accurate

### 17. Submit for Review

1. [ ] Go to App Store Connect
2. [ ] Navigate to your app
3. [ ] Go to **App Store** tab
4. [ ] Select version 1.10.9
5. [ ] Click **Submit for Review**
6. [ ] Answer any export compliance questions
7. [ ] Confirm submission

### 18. Post-Submission

- [ ] **Review Status**: In Review (typically 24-48 hours)
- [ ] **Monitor Email**: For review updates
- [ ] **Be Ready to Respond**: To any reviewer questions
- [ ] **Prepare for Rejection**: Have fixes ready if needed

## Common Rejection Reasons

**To Avoid:**
- Missing privacy policy URL
- Incomplete app description
- Missing screenshots
- App crashes on launch
- Broken functionality
- Missing demo account (if login required)
- Incomplete metadata
- Violation of App Store guidelines

## Resources

- **App Store Connect**: https://appstoreconnect.apple.com
- **App Store Review Guidelines**: https://developer.apple.com/app-store/review/guidelines/
- **Human Interface Guidelines**: https://developer.apple.com/design/human-interface-guidelines/
- **App Store Connect Help**: https://help.apple.com/app-store-connect/

## Support

For submission issues:
- Check App Store Connect status
- Review rejection reasons (if applicable)
- Contact Apple Developer Support
- Review App Store Review Guidelines

---

*App Store Submission Checklist for Kivity iOS App v1.10.9*
*Last Updated: January 2025*
