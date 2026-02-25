# Changelog

All notable changes to the Kivity Family Activity Management Platform will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [2.0.0] - 2026-01-21
### Added
- **Self-Hosted Architecture**: Fully independent Node.js + PostgreSQL backend architecture.
- **Admin Portal**: Dedicated system administration dashboard (`/admin`).
- **User Management**: Creating, editing, and managing user roles (`USER`, `ADMIN`).
- **System Settings**: Dynamic configuration for SMTP and Payment gateways via UI.
- **Database Tools**: One-click database backup (`pg_dump`) directly from the Admin console.
- **Payment History**: New module for tracking simplified payment logs.
- **Mobile Polish**:
  - **Offline Mode**: Native-like offline handling with status indicators.
  - **Navigation**: Android hardware back button support.
  - **UI/UX**: Keyboard-aware layouts hiding bottom navigation to prevent overlap.
  - **Safe Area**: Optimized for notched devices (iPhone X+).
- **PDF Modernization**:
  - Added support for **Landscape (16:9)** and **Portrait (A4)** orientations.
  - Introduced new **Grid Layout** (timetable style) option.
  - Improved export dialog with customization controls.

### Changed
- **Migration**: Moved from Supabase/Render (PostgreSQL (via Supabase)/Functions) to Relational Database (PostgreSQL).
- **Authentication**: Replaced Supabase Auth with self-hosted JWT authentication.
- **API**: Frontend now communicates via REST API using Axios.

### Removed
- Supabase/Render Cloud Functions and PostgreSQL (via Supabase) dependencies.

---

## [1.10.9] - 2025-10-14

### Added
- Complete Chinese translation support for Co-Parent Management components
  - Added 44 translation keys for CoParentInvitations component (English + Chinese)
  - Added 16 translation keys for CoParentList component (English + Chinese)
  - Translation keys for invitation management (sent/received invitations, status labels)
  - Translation keys for co-parent list operations (add, edit, remove, shared children)
- Complete Chinese translation support for Settings page
  - Added 40+ translation keys covering all settings sections (English + Chinese)
  - Includes translations for notifications, appearance, calendar integration, and premium features
  - Added billing and payment history section translations
  - Translation keys for theme switching, notification preferences, and calendar sync
- Translation keys for dynamic messages with variable interpolation using string concatenation pattern
  - Example: `${t('coparent.list.successRemoved')} ${selectedCoParent.name}`

### Changed
- Updated CoParentInvitations component (`src/components/CoParent/CoParentInvitations.tsx`)
  - Imported and initialized `useLanguage` hook from LanguageContext
  - Replaced all 44+ hardcoded English strings with translation keys
  - Updated tab labels, buttons, dialog content, status messages, and error messages
  - Example: `<Tab label="Sent Invitations" />` â†?`<Tab label={t('coparent.invitation.sentTab')} />`
- Updated CoParentList component (`src/components/CoParent/CoParentList.tsx`)
  - Imported and initialized `useLanguage` hook from LanguageContext
  - Replaced all 16+ hardcoded English strings with translation keys
  - Updated list titles, dialog content, button labels, and snackbar messages
  - Implemented string concatenation for messages with variables (e.g., success/error messages with names)
- Updated Settings page (`src/pages/Settings.tsx`)
  - Imported and initialized `useLanguage` hook from LanguageContext
  - Replaced all 40+ hardcoded English strings with translation keys
  - Updated page title, section headers, toggle labels, descriptions, and button text
  - Updated snackbar messages to use translation keys dynamically
- Improved user menu responsiveness in AppLayout component (`src/components/Layout/AppLayout.tsx`)
  - Replaced complex closure pattern with direct callback handlers
  - Removed artificial setTimeout delays (50ms) for immediate response
  - Implemented proper React `useCallback` hooks for optimized performance
  - Created separate handlers: `handleProfileClick`, `handleSettingsClick`, `handleAboutClick`, `handleLogoutClick`
  - Each handler now directly sets menu state and navigates without delays
- Enhanced LanguageContext (`src/contexts/LanguageContext.tsx`)
  - Added 140+ new translation keys total (70+ English, 70+ Chinese)
  - Comprehensive translation coverage for co-parent features and settings
  - All translation keys follow consistent naming pattern: `section.subsection.key`

### Removed
- Removed "Go to Admin Portal" button from CoParentInvitations component
  - Button was inappropriately placed in co-parent management section (lines 551-563)
  - Admin portal access remains available through user profile section
  - Improved UI consistency and reduced navigation clutter

### Fixed
- Fixed Chinese translations not applying to Co-Parent Management page
  - **Issue**: CoParentInvitations showed English text ("Sent Invitations", "Received Invitations", "Send your first invitation", etc.)
  - **Issue**: CoParentList showed English text ("No co-parents found", "Current Co-Parents", etc.)
  - **Root Cause**: Child components (CoParentInvitations, CoParentList) were not using translation system, only parent component was
  - **Solution**: Added `useLanguage` hook to both child components and replaced all hardcoded strings
- Fixed user menu unresponsiveness in Settings and User Profile pages
  - **Issue**: Top right user icon and menu were not responding until page refresh
  - **Root Cause**: Complex `handleMenuItemClick` function factory with setTimeout delays created closure pattern causing React state issues
  - **Solution**: Replaced with direct callback handlers using `useCallback` for immediate response
  - **Impact**: Menu now responds instantly without requiring page refresh, improved user experience
- Fixed translation function parameter usage
  - **Issue**: TypeScript compilation error when trying to pass template variables as second parameter to `t()` function
  - **Error**: `TS2554: Expected 1 arguments, but got 2`
  - **Root Cause**: Translation function signature only accepts one parameter (key): `t(key: string): string`
  - **Solution**: Implemented string concatenation pattern for dynamic messages
  - **Example**: `message: \`${t('coparent.list.successRemoved')} ${selectedCoParent.name}\``

### Improved
- **Consistency**: Complete internationalization support across all co-parent and settings features
- **User Experience**: Immediate menu responsiveness without artificial delays or page refreshes
- **Code Quality**: Cleaner, more maintainable callback handlers with proper React optimization
- **Translation Coverage**: Comprehensive Chinese language support for all user-facing text
- **Component Architecture**: Proper hook usage patterns with `useCallback` for performance optimization

### Technical Details
- Translation keys added to LanguageContext.tsx:
  - Co-parent Invitations: 44 keys (sent/received tabs, invitation management, status labels, error messages)
  - Co-parent List: 16 keys (list title, edit/remove dialogs, shared children management, buttons)
  - Settings Page: 40+ keys (notifications, appearance, calendar sync, premium features, billing)
- Component updates with full internationalization:
  - `src/components/CoParent/CoParentInvitations.tsx`: Full i18n support with `useLanguage` hook
  - `src/components/CoParent/CoParentList.tsx`: Full i18n support with `useLanguage` hook
  - `src/pages/Settings.tsx`: Full i18n support with `useLanguage` hook
- Performance improvements:
  - `src/components/Layout/AppLayout.tsx`: Refactored event handlers with `useCallback` hooks
  - Removed setTimeout delays for instant UI responsiveness
  - Proper dependency tracking in callback hooks
- Translation pattern established:
  - Simple translations: `{t('section.key')}`
  - Dynamic translations with variables: `\`${t('section.key')} ${variable}\``
  - Dialog content with interpolation: `{\`${t('key')} ${variable}:\`}`

### Translation Coverage Summary
All user-facing text now supports both English and Chinese in:
- âœ?Co-parent invitation management (sent/received invitations, status labels)
- âœ?Co-parent list management (add, edit, remove operations, shared children)
- âœ?Settings page (notifications, appearance, calendar sync, premium features, billing)
- âœ?All dialog boxes, buttons, labels, and status messages in these sections
- âœ?Dynamic success/error messages with user names and contextual information

---

## [1.2.3] - 2025-01-12

### Added
- Centralized logging service (`src/utils/logger.ts`)
  - Environment-aware logging (debug/info disabled in production)
  - Specialized logging methods (Supabase/Render, performance, userAction)
  - Ready for remote error tracking integration (Sentry, LogRocket)
- Comprehensive project documentation
  - ARCHITECTURE.md - Complete system architecture documentation
  - CODE_QUALITY_REPORT.md - Detailed QC audit with actionable recommendations
  - FEATURES_DIRECTORY.md - Complete catalog of all 24+ features
  - PROJECT_SUMMARY.md - Comprehensive handoff documentation
  - WEEKLY_HOURS_BAR_ANALYSIS.md - Feature analysis with 10 enhancement priorities
  - IMPROVEMENTS_COMPLETED.md - Sprint summary and impact metrics
  - CHANGELOG.md - This file

### Changed
- **BREAKING:** Supabase/Render configuration now validates all required environment variables
  - App will fail to start if required env vars are missing
  - No more fallback values that could expose API keys
  - Clear error messages guide developers to fix configuration
- Improved error handling in Supabase/Render.ts
  - Better error messages with context
  - Graceful failure with user-friendly messages
  - Enhanced Safari/iOS compatibility logging

### Fixed
- Critical security issue: Removed hardcoded API key fallbacks
- Improved logging consistency across Supabase/Render initialization
- Enhanced error tracking and debugging capabilities

### Security
- **CRITICAL FIX:** Removed hardcoded API key fallbacks (Security Score: B+ â†?A-)
- Implemented strict environment variable validation
- Enhanced error logging without exposing sensitive data
- Ready for production error tracking integration

### Performance
- Minimal bundle size impact (+1 KB for logger utility)
- Debug/info logs automatically disabled in production
- No performance degradation

### Documentation
- Added 6,000+ lines of comprehensive documentation
- Documented all 24 completed features with implementation details
- Created architecture decision records (ADRs)
- Provided migration guides for developers
- Established roadmap for future enhancements

---

## [1.2.2] - 2024-12-20

### Added
- Safari/iOS compatibility improvements
  - Date parsing polyfills for Safari
  - ES6+ polyfills (Array.prototype.find, String.prototype.includes, etc.)
  - iOS safe area handling
  - Touch interaction optimizations
- Safari-specific performance monitoring
- Network resource preloading

### Fixed
- Blank screen issue on Safari/iPhone browsers
- Date format compatibility issues (DD/MM/YYYY to MM/DD/YYYY)
- iOS status bar overlay issues
- Memory management issues on mobile Safari

### Performance
- Lazy loading implementation for better mobile performance
- Bundle splitting optimization
- Safari memory monitoring

---

## [1.2.1] - 2024-11-15

### Added
- Co-parent relationship repair tools (Admin)
- Database debugging tools (Admin)
- Enhanced admin portal with user management

### Fixed
- Co-parent bidirectional link issues
- Missing child profile sharing between co-parents
- Orphaned activities not syncing properly
- Stuck co-parent invitations

### Improved
- Co-parent diagnostics with automatic repair
- Admin tools for data recovery
- System health monitoring

---

## [1.2.0] - 2024-10-30

### Added
- Multi-language support framework
  - Language context provider
  - Language switcher component
  - Translation system (English default)
- Enhanced dashboard components
  - Today's activities widget
  - Upcoming activities widget
  - Quick actions panel
  - Activity statistics
- Custom React hooks
  - useCalendarEvents - Calendar data fetching
  - useDashboardData - Dashboard data aggregation
  - useActivityFilters - Activity filtering logic
  - useNotificationPreferences - Notification settings

### Changed
- Refactored dashboard into modular components
- Improved component architecture with separation of concerns
- Enhanced TypeScript type definitions

### Performance
- Memoized expensive dashboard calculations
- Optimized activity data fetching
- Reduced unnecessary re-renders

---

## [1.1.0] - 2024-09-15

### Added
- PayPal premium subscription integration
  - Monthly recurring payments ($4.99/month)
  - Payment history and invoice management
  - Subscription management (cancel/upgrade)
- Premium features
  - Unlimited child profiles
  - Co-parent coordination
  - Multi-child activity assignments
  - Advanced conflict detection
  - Enhanced PDF exports
- Confetti celebration animation on premium upgrade

### Fixed
- Payment webhook reliability
- Subscription renewal issues
- Invoice generation accuracy

### Security
- Secure PayPal API integration
- Payment data encryption
- PCI compliance measures

---

## [1.0.5] - 2024-08-20

### Added
- Advanced conflict detection system
  - Time overlap detection
  - Travel time calculation
  - Recurring activity conflict checks
- Conflict resolution UI
  - Visual conflict indicators
  - Conflict resolution suggestions
  - Smart scheduling recommendations

### Fixed
- Activity time validation issues
- Recurring activity generation bugs
- Conflict detection false positives

### Improved
- Calendar performance with large datasets
- Activity filtering and search
- Mobile calendar responsiveness

---

## [1.0.4] - 2024-07-15

### Added
- Co-parent invitation system
  - Email-based invitations
  - Invitation acceptance/decline workflow
  - Automatic child profile sharing
  - Automatic activity synchronization
- Real-time data synchronization
  - Instant updates between co-parents
  - PostgreSQL (via Supabase) real-time listeners
  - Offline support with sync on reconnect

### Changed
- Improved co-parent permission system
  - Granular access control
  - View/edit permissions
  - Invitation management

### Fixed
- Co-parent data sync delays
- Invitation email delivery issues
- Permission inheritance bugs

---

## [1.0.3] - 2024-06-10

### Added
- Enhanced PDF export functionality
  - Professional formatting
  - Custom date ranges
  - Multi-child support
  - Activity filtering options
  - Color-coded activities
- Mobile calendar export (iOS/Android)
- Calendar printing optimization

### Improved
- PDF generation performance
- Export UI/UX
- Mobile export experience

### Fixed
- PDF layout issues on different page sizes
- Color printing compatibility
- Export crash with large datasets

---

## [1.0.2] - 2024-05-05

### Added
- Recurring activity support
  - Daily patterns
  - Weekly patterns (specific days)
  - Monthly patterns
  - Custom intervals
  - End date configuration
- Activity templates
  - Quick activity creation
  - Common activity types
- Bulk activity operations
  - Multi-select activities
  - Bulk edit
  - Bulk delete

### Changed
- Activity form redesigned for recurring activities
- Calendar view optimized for recurring events
- Improved activity list filtering

### Fixed
- Recurring activity generation edge cases
- Timezone handling for recurring activities
- Calendar rendering performance with many recurring events

---

## [1.0.1] - 2024-04-01

### Added
- Notification system
  - Activity reminders (15/30/60 minutes before)
  - Co-parent action notifications
  - System notifications
  - Notification preferences
  - Mark as read/unread
- Notification settings page
  - Customize reminder timing
  - Enable/disable notification types
  - Email notifications (future)

### Fixed
- Notification delivery reliability
- Notification display issues on mobile
- Notification permission handling

### Improved
- Notification UI/UX
- Notification grouping
- Notification history

---

## [1.0.0] - 2024-03-01

### Added - Initial Release

#### Core Features
- User authentication
  - Email/password registration and login
  - Google OAuth sign-in
  - Email verification
  - Password reset
  - Profile management
- Child profile management
  - Create/edit/delete child profiles
  - Child information (name, age, gender, school, grade)
  - Interest tagging
  - Color-coding for visual organization
- Activity management
  - Create one-time activities
  - Basic recurring activities
  - Edit and delete activities
  - Activity details (title, date, time, location, notes)
  - Activity status (pending, confirmed, cancelled)
- Calendar views
  - Month view
  - Week view
  - Day view
  - List view
  - Interactive event display
  - Color-coded by child
- Dashboard
  - Today's activities overview
  - Upcoming activities
  - Quick activity creation
  - Basic statistics
- Progressive Web App (PWA)
  - Installable on mobile devices
  - Offline support (basic)
  - App icon and splash screen
  - Service worker caching
- Theme customization
  - Light mode
  - Dark mode
  - Automatic theme detection
  - Theme persistence

#### Technical Implementation
- Frontend: React 18.3.1 + TypeScript 4.9.5
- UI Library: Material-UI v5.15.13
- Backend: Supabase/Render (Authentication, PostgreSQL (via Supabase), Functions, Hosting)
- Calendar: FullCalendar v6.1.15
- Mobile: Capacitor 7.2.0 (native mobile apps)
- State Management: React Context API
- Routing: React Router v6.22.3

#### Infrastructure
- Supabase/Render Hosting + Global CDN
- Cloud PostgreSQL (via Supabase) (NoSQL database)
- Cloud Functions (Node.js 18 serverless)
- Supabase Authentication
- Cloud Storage
- Automatic HTTPS/SSL

#### Security
- Supabase/Render Security Rules implemented
- Email verification required
- Strong password requirements
- HTTPS/TLS encryption
- Secure session management

---

## Development Guidelines

### Version Numbering

We follow Semantic Versioning (MAJOR.MINOR.PATCH):
- **MAJOR** version: Incompatible API changes or significant feature overhauls
- **MINOR** version: New features in a backwards-compatible manner
- **PATCH** version: Backwards-compatible bug fixes

### Changelog Categories

- **Added**: New features
- **Changed**: Changes in existing functionality
- **Deprecated**: Soon-to-be removed features
- **Removed**: Removed features
- **Fixed**: Bug fixes
- **Security**: Security improvements or fixes
- **Performance**: Performance improvements
- **Documentation**: Documentation changes

### How to Update This Changelog

1. Add changes to [Unreleased] section as you work
2. When releasing a new version:
   - Move [Unreleased] changes to a new version section
   - Update version number and date
   - Create git tag matching version number
   - Deploy to production

---

## Migration Guides

### Migrating to 1.2.3 (Current)

**Required Actions:**

1. **Environment Variables (CRITICAL)**
   ```bash
   # Required - App will not start without these
   REACT_APP_Supabase/Render_API_KEY=your_api_key
   REACT_APP_Supabase/Render_AUTH_DOMAIN=your_auth_domain
   REACT_APP_Supabase/Render_PROJECT_ID=your_project_id
   REACT_APP_Supabase/Render_STORAGE_BUCKET=your_storage_bucket
   REACT_APP_Supabase/Render_MESSAGING_SENDER_ID=your_sender_id
   REACT_APP_Supabase/Render_APP_ID=your_app_id

   # Optional
   REACT_APP_Supabase/Render_MEASUREMENT_ID=your_measurement_id
   REACT_APP_LOG_ENDPOINT=your_logging_endpoint
   ```

2. **Update Logging Statements**
   ```typescript
   // Old (still works but deprecated)
   console.log('Debug message');
   console.error('Error message');

   // New (recommended)
   import { logger } from '../utils/logger';
   logger.debug('Debug message');
   logger.error('Error message', error);
   ```

3. **Verify Deployment**
   - Test that app starts with valid environment variables
   - Test that app fails gracefully with missing environment variables
   - Verify no API keys in browser console
   - Check that logs are clean in production

**Breaking Changes:**
- Supabase/Render configuration now strictly requires environment variables
- App will fail to start if required environment variables are missing
- No more fallback values (was a security risk)

**Benefits:**
- Improved security (no hardcoded API keys)
- Better error messages for configuration issues
- Centralized logging for better debugging
- Ready for production error tracking

---

## Support & Resources

### Documentation
- [Architecture Documentation](./ARCHITECTURE.md)
- [Feature Directory](./FEATURES_DIRECTORY.md)
- [Code Quality Report](./CODE_QUALITY_REPORT.md)
- [Project Summary](./PROJECT_SUMMARY.md)
- [Weekly Hours Analysis](./WEEKLY_HOURS_BAR_ANALYSIS.md)

### Development
- Repository: [Internal Git Repository]
- Issue Tracker: [GitHub Issues]
- Documentation: This repository
- Supabase/Render Console: https://console.Supabase/Render.google.com/project/kivity-anz

### Production
- Website: https://kivity.app
- Status Page: [To be created]
- Support Email: support@kivity.app

---

## Contributors

### Core Team
- **Senior Architecture Team** - Architecture, QC, Documentation
- **Development Team** - Feature implementation
- **Product Team** - Feature planning, roadmap

### Special Thanks
- All users providing feedback and bug reports
- Supabase/Render team for excellent platform
- Material-UI team for component library

---

**Last Updated:** January 12, 2025
**Current Version:** 1.2.3
**Status:** Production Ready
**Next Planned Release:** 1.3.0 (Q1 2025)

---

## Future Roadmap

### Q1 2025 (v1.3.0)
- External calendar integration (Google/Apple/Outlook)
- Weekly hours bar enhancements (Phases 1-2)
- Mobile app store launch (iOS + Android)
- Advanced notifications system
- Performance optimizations

### Q2 2025 (v1.4.0)
- Caregiver access feature
- Family messaging system
- Activity templates
- Advanced reporting

### Q3 2025 (v2.0.0)
- AI-powered schedule optimization
- Predictive scheduling
- Activity analytics dashboard
- White-label solution (B2B)

### Q4 2025 (v2.1.0)
- International expansion
- Multi-language support expansion
- Enterprise features
- API platform for third-party developers

---

**For detailed technical changes, see:**
- [IMPROVEMENTS_COMPLETED.md](./IMPROVEMENTS_COMPLETED.md) - Latest sprint changes
- [CODE_QUALITY_REPORT.md](./CODE_QUALITY_REPORT.md) - Detailed QC findings
- [ARCHITECTURE.md](./ARCHITECTURE.md) - Architecture decisions and ADRs
