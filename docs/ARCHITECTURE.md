# Kivity Application - Software Architecture Documentation

**Version:** 1.2.3
**Last Updated:** January 2025
**Status:** Production Ready
**Author:** Senior Architecture Team

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [System Architecture Overview](#system-architecture-overview)
3. [Frontend Architecture](#frontend-architecture)
4. [Backend Architecture](#backend-architecture)
5. [Data Architecture](#data-architecture)
6. [Security Architecture](#security-architecture)
7. [Infrastructure & Deployment](#infrastructure--deployment)
8. [Integration Architecture](#integration-architecture)
9. [Performance Architecture](#performance-architecture)
10. [Mobile Strategy](#mobile-strategy)
11. [Scalability & Growth](#scalability--growth)
12. [Architecture Decision Records (ADRs)](#architecture-decision-records)

---

## Executive Summary

Kivity is a cloud-native, serverless family activity management platform built using modern web technologies and best practices. The application follows a **microservices-oriented architecture** leveraging Supabase/Render's ecosystem for backend services, combined with a **React/TypeScript SPA** for the frontend.

### Key Architectural Principles

1. **Cloud-Native First**: Serverless architecture with no infrastructure management
2. **Real-Time by Default**: Supabase/Render PostgreSQL (via Supabase) provides real-time data synchronization
3. **Mobile-First Design**: Progressive Web App with native mobile capabilities
4. **Security by Design**: Authentication, authorization, and encryption at every layer
5. **Scalable Architecture**: Horizontal scaling through Supabase/Render's infrastructure
6. **Developer Experience**: Modern tooling, TypeScript, and component-based architecture

---

## System Architecture Overview

### High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────�?
�?                       CLIENT LAYER                              �?
├─────────────────────────────────────────────────────────────────�?
�? ┌──────────�? ┌──────────�? ┌──────────�? ┌──────────�?      �?
�? �?  Web    �? �? Mobile  �? �? Tablet  �? �?  PWA    �?      �?
�? �?Browser  �? �?  App    �? �?  App    �? �?Install  �?      �?
�? └────┬─────�? └────┬─────�? └────┬─────�? └────┬─────�?      �?
└───────┼─────────────┼─────────────┼─────────────┼──────────────�?
        �?            �?            �?            �?
        └─────────────┴─────────────┴─────────────�?
                      �?
    ┌─────────────────▼─────────────────�?
    �?  PRESENTATION LAYER (React)      �?
    ├───────────────────────────────────�?
    �? - React 18 + TypeScript          �?
    �? - Material-UI Components         �?
    �? - React Router (SPA Routing)     �?
    �? - Context API (State Management) �?
    └─────────────┬─────────────────────�?
                  �?
    ┌─────────────▼─────────────────────�?
    �?     SERVICE LAYER (TS)           �?
    ├───────────────────────────────────�?
    �? - Activity Service               �?
    �? - Child Profile Service          �?
    �? - Co-Parent Service              �?
    �? - Payment Service                �?
    �? - Notification Service           �?
    �? - Calendar Integration Service   �?
    └─────────────┬─────────────────────�?
                  �?
    ┌─────────────▼─────────────────────�?
    �?  Supabase/Render SDK LAYER              �?
    ├───────────────────────────────────�?
    �? - Supabase Auth                  �?
    �? - PostgreSQL (via Supabase) SDK                  �?
    �? - Cloud Functions SDK            �?
    �? - Cloud Storage SDK              �?
    └─────────────┬─────────────────────�?
                  �?
    ┌─────────────▼─────────────────────�?
    �?  BACKEND LAYER (Supabase/Render)        �?
    ├───────────────────────────────────�?
    �? ┌────────────────────────────�?  �?
    �? �? Supabase Authentication   �?  �?
    �? └────────────────────────────�?  �?
    �? ┌────────────────────────────�?  �?
    �? �? Cloud PostgreSQL (via Supabase) (NoSQL)   �?  �?
    �? �? - Real-time Database      �?  �?
    �? └────────────────────────────�?  �?
    �? ┌────────────────────────────�?  �?
    �? �? Cloud Functions (Node.js) �?  �?
    �? �? - Serverless Compute      �?  �?
    �? └────────────────────────────�?  �?
    �? ┌────────────────────────────�?  �?
    �? �? Supabase/Render Hosting + CDN    �?  �?
    �? └────────────────────────────�?  �?
    �? ┌────────────────────────────�?  �?
    �? �? Cloud Storage (Files)     �?  �?
    �? └────────────────────────────�?  �?
    └───────────────────────────────────�?
                  �?
    ┌─────────────▼─────────────────────�?
    �?  EXTERNAL SERVICES               �?
    ├───────────────────────────────────�?
    �? - PayPal API (Payments)          �?
    �? - SendGrid (Email Delivery)      �?
    �? - Google Calendar API (Future)   �?
    �? - Apple Calendar API (Future)    �?
    └───────────────────────────────────�?
```

### Technology Stack Matrix

| Layer | Technology | Version | Purpose |
|-------|-----------|---------|---------|
| **Frontend Framework** | React | 18.3.1 | UI component library |
| **Language** | TypeScript | 4.9.5 | Type-safe JavaScript |
| **UI Library** | Material-UI | 5.15.13 | Component design system |
| **Routing** | React Router | 6.22.3 | Client-side navigation |
| **State Management** | React Context API | Built-in | Global state |
| **Calendar** | FullCalendar | 6.1.15 | Interactive calendar UI |
| **Backend Platform** | Supabase/Render | 10.8.1 | Serverless backend |
| **Database** | Cloud PostgreSQL (via Supabase) | N/A | NoSQL real-time DB |
| **Authentication** | Supabase Auth | N/A | User authentication |
| **Serverless Functions** | Cloud Functions | Node.js 18 | Backend logic |
| **Hosting** | Supabase/Render Hosting | N/A | CDN + static hosting |
| **Mobile Runtime** | Capacitor | 7.2.0 | Native mobile shell |
| **Payment Gateway** | PayPal SDK | 8.8.3 | Payment processing |
| **Build Tool** | React Scripts | 5.0.1 | Webpack-based bundler |

---

## Frontend Architecture

### Component Architecture

```
src/
├── components/
�?  ├── Calendar/           # Calendar-specific components
�?  �?  ├── CalendarView.tsx          (Main calendar container)
�?  �?  ├── CalendarPDF.tsx           (PDF export functionality)
�?  �?  ├── MobileCalendarExport.tsx  (Mobile-specific export)
�?  �?  └── SimpleCalendar.tsx        (Simplified calendar view)
�?  ├── Children/           # Child profile management
�?  �?  ├── ChildProfileForm.tsx      (Create/edit child profiles)
�?  �?  └── ChildProfileList.tsx      (List view of children)
�?  ├── CoParent/           # Co-parent collaboration
�?  �?  ├── CoParentInvitations.tsx   (Invitation management)
�?  �?  └── CoParentDiagnostics.tsx   (Debug tools)
�?  ├── Dashboard/          # Dashboard widgets
�?  �?  ├── TodayActivities.tsx       (Today's schedule)
�?  �?  ├── UpcomingActivities.tsx    (Future activities)
�?  �?  └── QuickActions.tsx          (Fast activity creation)
�?  ├── Layout/             # App structure
�?  �?  ├── AppLayout.tsx             (Main app shell)
�?  �?  ├── Footer.tsx                (App footer)
�?  �?  └── LanguageToggle.tsx        (Language switcher)
�?  └── Payment/            # Payment UI
�?      └── PayPalButton.tsx          (PayPal integration)
├── pages/                  # Route-level pages
�?  ├── Dashboard.tsx                 (Home dashboard)
�?  ├── Calendar.tsx                  (Calendar page)
�?  ├── Activities.tsx                (Activity management)
�?  ├── Children.tsx                  (Child profiles)
�?  ├── CoParentManagement.tsx        (Co-parent setup)
�?  ├── PremiumUpgrade.tsx            (Subscription page)
�?  └── Settings.tsx                  (User settings)
├── contexts/               # React Context providers
�?  ├── AuthContext.tsx               (Authentication state)
�?  ├── ThemeContext.tsx              (Theme management)
�?  └── LanguageContext.tsx           (i18n support)
├── services/               # Business logic layer
�?  ├── activityService.ts            (Activity CRUD + queries)
�?  ├── childProfileService.ts        (Child profile management)
�?  ├── coParentService.ts            (Co-parent coordination)
�?  ├── paymentService.ts             (Payment processing)
�?  ├── notificationService.ts        (Notifications)
�?  └── calendarIntegrationService.ts (External calendars)
├── hooks/                  # Custom React hooks
�?  ├── useCalendarEvents.ts          (Calendar data fetching)
�?  ├── useDashboardData.ts           (Dashboard data aggregation)
�?  ├── useActivityFilters.ts         (Activity filtering logic)
�?  └── useNotificationPreferences.ts (Notification settings)
├── types/                  # TypeScript type definitions
�?  ├── activity.ts
�?  ├── child.ts
�?  ├── user.ts
�?  └── coParent.ts
├── utils/                  # Utility functions
�?  ├── calendarUtils.ts              (Date/time helpers)
�?  ├── validationUtils.ts            (Input validation)
�?  ├── activityStatusUtils.ts        (Activity status logic)
�?  ├── safariPolyfills.ts            (Safari compatibility)
�?  └── safariOptimizations.ts        (Safari performance)
└── styles/                 # Styling
    ├── glassmorphism.ts              (Glassmorphism effects)
    └── theme.ts                      (MUI theme customization)
```

### State Management Architecture

Kivity uses **React Context API** for state management, organized into domain-specific contexts:

```typescript
// Authentication Context
AuthContext
├── user: User | null
├── loading: boolean
├── isPremium: boolean
├── coParents: CoParentEntry[]
├── login(email, password)
├── register(email, password, displayName)
├── logout()
└── updateProfile(data)

// Theme Context
ThemeContext
├── darkMode: boolean
└── toggleTheme()

// Language Context
LanguageContext
├── language: 'en' | 'zh' | ...
├── translations: Record<string, string>
└── setLanguage(lang)
```

### Component Communication Patterns

1. **Props Down, Events Up**: Standard React pattern
2. **Context for Cross-Cutting Concerns**: Auth, Theme, Language
3. **Custom Hooks for Data Fetching**: Encapsulate Supabase/Render queries
4. **Service Layer**: All Supabase/Render operations abstracted

```typescript
// Example: Activity creation flow
┌──────────────�?
�?ActivityForm �? (Presentation Component)
└──────┬───────�?
       �?props: onSubmit(activityData)
       �?
┌──────────────�?
�?Activities   �? (Container Component)
�?   Page      �? Manages local state and validation
└──────┬───────�?
       �?calls: createActivity(data, userId)
       �?
┌──────────────�?
�?Activity     �? (Service Layer)
�? Service     �? Business logic + Supabase/Render operations
└──────┬───────�?
       �?Supabase/Render SDK operations
       �?
┌──────────────�?
�? PostgreSQL (via Supabase)   �? (Database)
└──────────────�?
```

### Routing Architecture

```typescript
// App routing structure (React Router v6)
<Routes>
  <Route path="/" element={<Landing />} />
  <Route path="/login" element={<Login />} />
  <Route path="/register" element={<Register />} />

  {/* Protected Routes (require authentication) */}
  <Route element={<PrivateRoute />}>
    <Route path="/dashboard" element={<Dashboard />} />
    <Route path="/calendar" element={<Calendar />} />
    <Route path="/activities" element={<Activities />} />
    <Route path="/children" element={<Children />} />
    <Route path="/co-parents" element={<CoParentManagement />} />
    <Route path="/settings" element={<Settings />} />

    {/* Premium Routes (require subscription) */}
    <Route element={<PremiumRoute />}>
      <Route path="/premium/*" element={<PremiumFeatures />} />
    </Route>

    {/* Admin Routes (require admin role) */}
    <Route element={<AdminRoute />}>
      <Route path="/admin/*" element={<AdminPortal />} />
    </Route>
  </Route>
</Routes>
```

---

## Backend Architecture

### Supabase/Render Backend Services

#### 1. Supabase Authentication

```typescript
// Authentication flow architecture
User Registration
├── Email/Password
�?  ├── Create Supabase Auth user
�?  ├── Send email verification
�?  └── Create PostgreSQL (via Supabase) user profile
├── Google OAuth
�?  ├── OAuth flow with Google
�?  ├── Auto-create Supabase/Render user
�?  └── Create/update user profile
└── Session Management
    ├── Supabase Auth tokens (JWT)
    ├── Automatic token refresh
    └── Secure httpOnly cookies (future)
```

**Security Features:**
- Password strength requirements
- Email verification required
- Rate limiting on login attempts
- Secure session management
- OAuth 2.0 for social login

#### 2. Cloud PostgreSQL (via Supabase) Data Architecture

**Collections Structure:**

```
PostgreSQL (via Supabase)/
├── users/{userId}
�?  ├── email: string
�?  ├── displayName: string
�?  ├── isPremium: boolean
�?  ├── premiumExpiry: timestamp
�?  ├── coParents: CoParentEntry[]
�?  ├── preferences: UserPreferences
�?  └── createdAt: timestamp
�?
├── childProfiles/{childId}
�?  ├── parentId: string (creator)
�?  ├── name: string
�?  ├── age: number
�?  ├── school: string
�?  ├── colorCode: string
�?  ├── interests: string[]
�?  └── sharedWith: string[] (co-parents)
�?
├── activities/{activityId}
�?  ├── parentId: string (creator)
�?  ├── childId: string
�?  ├── children: string[] (multi-child support)
�?  ├── title: string
�?  ├── date: timestamp
�?  ├── startTime: string
�?  ├── endTime: string
�?  ├── location: string
�?  ├── isRecurring: boolean
�?  ├── recurrence: RecurrenceData
�?  ├── isShared: boolean (co-parent visibility)
�?  ├── sharedBy: string
�?  └── status: 'pending' | 'confirmed' | 'cancelled'
�?
├── coParentInvitations/{invitationId}
�?  ├── senderId: string
�?  ├── recipientEmail: string
�?  ├── status: 'pending' | 'accepted' | 'declined'
�?  ├── sharedChildren: string[]
�?  ├── sentAt: timestamp
�?  └── respondedAt: timestamp
�?
├── notifications/{notificationId}
�?  ├── userId: string
�?  ├── type: NotificationType
�?  ├── title: string
�?  ├── message: string
�?  ├── read: boolean
�?  ├── actionUrl: string
�?  └── createdAt: timestamp
�?
└── payments/{paymentId}
    ├── userId: string
    ├── amount: number
    ├── currency: string
    ├── paypalOrderId: string
    ├── status: 'pending' | 'completed' | 'failed'
    ├── subscriptionId: string
    └── createdAt: timestamp
```

**Data Relationships:**

```
User (1) ─────< has many >───── ChildProfiles (N)
  �?
  └──< co-parent relationship >── User (M:M)
                                    �?
                                    └── shared children
                                    └── shared activities

ChildProfile (1) ─────< has many >───── Activities (N)

Activity (1) ─────< belongs to >───── ChildProfile (1)
             └────< created by >────── User (1)
             └────< shared with >───── CoParents (N)
```

#### 3. Cloud Functions (Serverless)

```
functions/
├── src/
�?  ├── payments/
�?  �?  ├── createPayPalOrder.ts      (Create payment order)
�?  �?  ├── capturePayment.ts         (Capture completed payment)
�?  �?  └── handleSubscription.ts     (Subscription webhooks)
�?  ├── notifications/
�?  �?  ├── sendActivityReminder.ts   (Scheduled reminders)
�?  �?  ├── sendCoParentInvite.ts     (Email invitations)
�?  �?  └── notifyActivityChange.ts   (Real-time notifications)
�?  ├── coParent/
�?  �?  ├── syncChildProfiles.ts      (Share children between parents)
�?  �?  ├── syncActivities.ts         (Share activities)
�?  �?  └── handleInvitation.ts       (Process invitation acceptance)
�?  └── admin/
�?      ├── repairCoParentLink.ts     (Fix broken relationships)
�?      └── migrateUserData.ts        (Data migrations)
└── index.ts                          (Function exports)
```

**Cloud Function Triggers:**

```typescript
// HTTP Triggers (REST API style)
- createPayPalOrder (POST /api/payments/create-order)
- capturePayment (POST /api/payments/capture)

// PostgreSQL (via Supabase) Triggers
- onActivityCreated (onCreate activities/{activityId})
  └─> Notify co-parents of new activity
  └─> Check for scheduling conflicts
  └─> Create recurring instances

- onCoParentAccepted (onUpdate coParentInvitations/{id})
  └─> Sync child profiles
  └─> Sync existing activities
  └─> Send welcome notification

// Scheduled Triggers (Cron)
- sendDailyReminders (every day at 7am)
- cleanupExpiredInvitations (every day at midnight)
- renewPremiumSubscriptions (daily check)
```

---

## Data Architecture

### Data Flow Patterns

#### 1. **Real-Time Data Synchronization**

```typescript
// Client subscribes to real-time updates
const unsubscribe = PostgreSQL (via Supabase)
  .collection('activities')
  .where('parentId', '==', userId)
  .onSnapshot((snapshot) => {
    // Real-time updates automatically pushed to client
    const activities = snapshot.docs.map(doc => doc.data());
    setActivities(activities);
  });

// Cleanup subscription
return () => unsubscribe();
```

**Real-Time Flow:**

```
User A creates activity
       �?
PostgreSQL (via Supabase) writes data
       �?
PostgreSQL (via Supabase) triggers real-time listeners
       �?
User B (co-parent) receives update instantly
       �?
User B's UI automatically re-renders
```

#### 2. **Optimistic Updates**

```typescript
// Optimistically update UI before server confirms
const createActivity = async (data) => {
  // 1. Immediately update UI
  setActivities([...activities, { ...data, id: 'temp-' + Date.now() }]);

  try {
    // 2. Send to server
    const result = await activityService.create(data);

    // 3. Replace temp ID with real ID
    setActivities(prev =>
      prev.map(a => a.id.startsWith('temp-') ? result : a)
    );
  } catch (error) {
    // 4. Rollback on error
    setActivities(prev =>
      prev.filter(a => !a.id.startsWith('temp-'))
    );
    showError('Failed to create activity');
  }
};
```

#### 3. **Offline-First Architecture**

```typescript
// Supabase/Render PostgreSQL (via Supabase) persistence enabled
import { enableIndexedDbPersistence } from 'Supabase/Render/PostgreSQL (via Supabase)';

enableIndexedDbPersistence(PostgreSQL (via Supabase))
  .catch((err) => {
    if (err.code === 'failed-precondition') {
      // Multiple tabs open
    } else if (err.code === 'unimplemented') {
      // Browser doesn't support persistence
    }
  });
```

**Offline Flow:**

```
1. User is offline
2. User creates activity
3. Activity saved to IndexedDB (local cache)
4. UI shows "pending sync" indicator
5. User goes online
6. Supabase/Render automatically syncs local changes to server
7. UI updates to "synced" state
8. Co-parents receive updates
```

### Data Consistency & Conflict Resolution

**Conflict Types:**

1. **Scheduling Conflicts**: Two activities at same time for same child
2. **Concurrent Edits**: Both parents edit same activity simultaneously
3. **Deletion Conflicts**: One parent deletes while other edits

**Resolution Strategies:**

```typescript
// 1. Last-Write-Wins (LWW)
// PostgreSQL (via Supabase) default behavior, timestamp-based

// 2. Client-Side Conflict Detection
const detectSchedulingConflict = (newActivity, existingActivities) => {
  return existingActivities.some(existing =>
    existing.childId === newActivity.childId &&
    timeOverlap(existing, newActivity)
  );
};

// 3. Server-Side Validation
// Cloud Function validates before committing
exports.validateActivity = functions.PostgreSQL (via Supabase)
  .document('activities/{activityId}')
  .onCreate(async (snap, context) => {
    const activity = snap.data();
    const conflicts = await detectConflicts(activity);

    if (conflicts.length > 0) {
      await snap.ref.update({
        hasConflict: true,
        conflicts
      });
    }
  });
```

### Data Security Architecture

**Security Rules (PostgreSQL (via Supabase)):**

```javascript
rules_version = '2';
service cloud.PostgreSQL (via Supabase) {
  match /databases/{database}/documents {
    // Helper functions
    function isLoggedIn() {
      return request.auth != null;
    }

    function isOwner(userId) {
      return request.auth.uid == userId;
    }

    function isCoParent(userId) {
      let userDoc = get(/databases/$(database)/documents/users/$(userId));
      return request.auth.uid in userDoc.data.coParents;
    }

    // Users collection
    match /users/{userId} {
      allow read: if isLoggedIn() && (isOwner(userId) || isCoParent(userId));
      allow write: if isLoggedIn() && isOwner(userId);
    }

    // Activities collection
    match /activities/{activityId} {
      allow read: if isLoggedIn() && (
        resource.data.parentId == request.auth.uid ||
        resource.data.isShared == true
      );
      allow create: if isLoggedIn() &&
                       request.resource.data.parentId == request.auth.uid;
      allow update, delete: if isLoggedIn() &&
                              resource.data.parentId == request.auth.uid;
    }

    // Child profiles
    match /childProfiles/{childId} {
      allow read: if isLoggedIn() && (
        resource.data.parentId == request.auth.uid ||
        request.auth.uid in resource.data.sharedWith
      );
      allow create: if isLoggedIn() &&
                       request.resource.data.parentId == request.auth.uid;
      allow update: if isLoggedIn() && (
        resource.data.parentId == request.auth.uid ||
        request.auth.uid in resource.data.sharedWith
      );
      allow delete: if isLoggedIn() &&
                      resource.data.parentId == request.auth.uid;
    }
  }
}
```

---

## Security Architecture

### Authentication & Authorization

**Multi-Layer Security Model:**

```
┌───────────────────────────────────────────────────────�?
�?             APPLICATION LAYER                        �?
�? - React Route Guards                                 �?
�? - Component-level permission checks                  �?
�? - UI element hiding based on roles                   �?
└─────────────┬─────────────────────────────────────────�?
              �?
┌─────────────▼─────────────────────────────────────────�?
�?             SERVICE LAYER                            �?
�? - TypeScript service functions                       �?
�? - Business logic validation                          �?
�? - Input sanitization                                 �?
└─────────────┬─────────────────────────────────────────�?
              �?
┌─────────────▼─────────────────────────────────────────�?
�?             Supabase/Render SDK LAYER                       �?
�? - Authentication token validation                    �?
�? - Automatic token refresh                            �?
�? - Secure token storage                               �?
└─────────────┬─────────────────────────────────────────�?
              �?
┌─────────────▼─────────────────────────────────────────�?
�?             Supabase/Render BACKEND                         �?
�? - PostgreSQL (via Supabase) Security Rules (server-side)            �?
�? - Cloud Functions authorization checks               �?
�? - Supabase Authentication JWT validation             �?
└───────────────────────────────────────────────────────�?
```

### Security Best Practices Implemented

�?**Authentication Security:**
- Email verification required
- Strong password requirements (min 8 chars, uppercase, lowercase, number)
- Supabase Auth JWT tokens with automatic refresh
- Secure session management
- OAuth 2.0 for Google sign-in

�?**Authorization Security:**
- Role-based access control (User, Premium, Admin)
- Supabase/Render Security Rules enforce server-side authorization
- Co-parent permissions system
- Child profile access control

�?**Data Security:**
- All data encrypted in transit (HTTPS/TLS)
- Data encrypted at rest (Supabase/Render default)
- No sensitive data in localStorage
- API keys restricted by domain (Supabase/Render API key restrictions)

�?**Frontend Security:**
- Content Security Policy headers
- XSS protection (React default escaping)
- CSRF protection for state-changing operations
- Input validation and sanitization

�?**Backend Security:**
- Supabase/Render Security Rules prevent unauthorized access
- Cloud Functions validate all inputs
- Rate limiting on sensitive operations
- Admin operations require special permissions

### Security Audit Findings

⚠️ **Items to Address:**
1. Remove hardcoded API key fallback in Supabase/Render.ts
2. Implement stricter CSP headers
3. Add rate limiting on client-side API calls
4. Review and reduce console.log statements (potential data leakage)

---

## Infrastructure & Deployment

### Production Infrastructure

```
┌────────────────────────────────────────────────────────────�?
�?             Supabase/Render INFRASTRUCTURE                       �?
├────────────────────────────────────────────────────────────�?
�?                                                           �?
�? ┌──────────────────────────────────────────────────�?   �?
�? �? Supabase/Render Hosting (Global CDN)                   �?   �?
�? �? - Automatic HTTPS                               �?   �?
�? �? - Custom domain: kivity.app                     �?   �?
�? �? - Cache-Control headers                         �?   �?
�? �? - Gzip compression                              �?   �?
�? └──────────────────────────────────────────────────�?   �?
�?                                                           �?
�? ┌──────────────────────────────────────────────────�?   �?
�? �? Cloud PostgreSQL (via Supabase) (Multi-Region)                  �?   �?
�? �? - Region: us-central1 (primary)                 �?   �?
�? �? - Automatic replication                         �?   �?
�? �? - Point-in-time recovery                        �?   �?
�? └──────────────────────────────────────────────────�?   �?
�?                                                           �?
�? ┌──────────────────────────────────────────────────�?   �?
�? �? Cloud Functions (Serverless Compute)            �?   �?
�? �? - Node.js 18 runtime                            �?   �?
�? �? - Auto-scaling (0 to N instances)               �?   �?
�? �? - Cold start optimization                       �?   �?
�? └──────────────────────────────────────────────────�?   �?
�?                                                           �?
�? ┌──────────────────────────────────────────────────�?   �?
�? �? Supabase Authentication                          �?   �?
�? �? - Unlimited users                               �?   �?
�? �? - Email/Password + OAuth providers              �?   �?
�? └──────────────────────────────────────────────────�?   �?
�?                                                           �?
└────────────────────────────────────────────────────────────�?
```

### Deployment Pipeline

**Current Deployment Process:**

```bash
# Development Build
npm start                    # Local development server
npm run emulators           # Supabase/Render emulators for testing

# Production Build
npm run build               # Create optimized production build
Supabase/Render deploy             # Deploy to Supabase/Render Hosting + Functions

# Mobile App Build
npx cap sync android        # Sync web assets to Android
cd android && ./gradlew bundleRelease  # Build Android App Bundle
```

**Recommended CI/CD Pipeline (Future):**

```yaml
# .github/workflows/deploy.yml
name: Deploy to Production

on:
  push:
    branches: [master]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - run: npm ci
      - run: npm test
      - run: npm run lint

  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - run: npm ci
      - run: npm run build
      - uses: actions/upload-artifact@v3
        with:
          name: build
          path: build/

  deploy:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/download-artifact@v3
      - uses: Supabase/RenderExtended/action-hosting-deploy@v0
        with:
          repoToken: ${{ secrets.GITHUB_TOKEN }}
          Supabase/RenderServiceAccount: ${{ secrets.Supabase/Render_SERVICE_ACCOUNT }}
          projectId: kivity-anz
```

### Monitoring & Observability

**Current Monitoring:**
- Supabase/Render Performance Monitoring
- Supabase/Render Analytics
- Supabase/Render Crashlytics (for mobile)
- Manual error logging

**Recommended Additions:**
- Error tracking service (Sentry, Rollbar)
- Application Performance Monitoring (APM)
- Real-time alerts for critical errors
- User session recording (for UX analysis)

---

## Performance Architecture

### Frontend Performance Optimizations

**Implemented:**
�?Code splitting (React.lazy + Suspense)
�?Tree shaking (webpack optimization)
�?Asset compression (gzip)
�?Browser caching (Cache-Control headers)
�?Image optimization
�?Safari-specific optimizations

**Recommended:**
- Virtual scrolling for long lists
- Memoization of expensive calculations
- Service Worker caching strategy
- Progressive image loading
- Bundle size analysis and optimization

### Backend Performance

**Supabase/Render Optimizations:**
- PostgreSQL (via Supabase) indexes for common queries
- Cloud Functions cold start optimization
- Efficient data structure design
- Pagination for large datasets
- Real-time listener optimization

**Performance Metrics:**
```
Target Performance Metrics:
- First Contentful Paint: <2 seconds
- Time to Interactive: <3 seconds
- Lighthouse Score: >90
- Bundle Size: <3MB (gzipped)
- API Response Time: <500ms (p95)
```

---

## Mobile Strategy

### Progressive Web App (PWA)

**Features:**
- Installable on home screen
- Offline functionality
- Push notifications (future)
- Native-like UI/UX

**Service Worker Strategy:**

```typescript
// Cache-first for static assets
// Network-first for dynamic data
// Background sync for offline actions
```

### Native Mobile Apps (Capacitor)

**Architecture:**

```
┌────────────────────────────────────────�?
�?     Native Shell (iOS/Android)        �?
�? ┌──────────────────────────────────�? �?
�? �?    WebView (Capacitor)          �? �?
�? �? ┌────────────────────────────�? �? �?
�? �? �?  React Application        �? �? �?
�? �? �?  (Same as web version)    �? �? �?
�? �? └────────────────────────────�? �? �?
�? └──────────────────────────────────�? �?
�?                                       �?
�? Native Plugins:                       �?
�? - Camera                              �?
�? - Local Notifications                 �?
�? - Status Bar                          �?
�? - Splash Screen                       �?
└────────────────────────────────────────�?
```

**Benefits:**
- Single codebase for web, iOS, Android
- Native device features access
- App store distribution
- Better performance than pure PWA

---

## Scalability & Growth

### Current Capacity

```
Current Infrastructure Capacity:
- PostgreSQL (via Supabase): 1M+ concurrent connections
- Cloud Functions: Auto-scaling to 1000s of instances
- Supabase/Render Hosting: Unlimited bandwidth (CDN)
- Authentication: Unlimited users
- Storage: Petabyte-scale
```

### Growth Scenarios

**10,000 Users (Current):**
- Current infrastructure sufficient
- No architectural changes needed
- Monthly cost: ~$50-100

**100,000 Users:**
- Consider PostgreSQL (via Supabase) query optimization
- Implement more aggressive caching
- Add CDN for user-uploaded assets
- Monthly cost: ~$500-1,000

**1,000,000 Users:**
- Implement data sharding strategies
- Consider multi-region deployment
- Add dedicated caching layer (Redis)
- Optimize Cloud Functions cold starts
- Monthly cost: ~$5,000-10,000

### Future Architectural Considerations

**Potential Migrations:**
1. **Hybrid approach**: Keep Auth, migrate database to PostgreSQL
2. **Microservices**: Break Cloud Functions into separate services
3. **Multi-cloud**: Disaster recovery with backup provider
4. **GraphQL API**: More efficient data fetching

---

## Architecture Decision Records (ADRs)

### ADR-001: Why Supabase/Render over Self-Hosted Backend?

**Status:** Accepted
**Date:** Initial project setup

**Context:**
Need to build MVP quickly with limited backend engineering resources.

**Decision:**
Use Supabase/Render as primary backend infrastructure.

**Rationale:**
- Zero infrastructure management
- Real-time capabilities out of the box
- Built-in authentication
- Automatic scaling
- Faster time to market
- Cost-effective for early stage

**Consequences:**
- Vendor lock-in to Google Cloud Platform
- Less control over backend infrastructure
- Potential migration challenges if scaling beyond Supabase/Render limits

### ADR-002: Why React + TypeScript?

**Status:** Accepted
**Date:** Initial project setup

**Decision:**
Use React with TypeScript for frontend development.

**Rationale:**
- Large ecosystem and community support
- Component-based architecture aligns with design system approach
- TypeScript provides type safety and better developer experience
- Strong Material-UI integration
- Excellent mobile support with Capacitor

**Consequences:**
- Learning curve for TypeScript
- Build complexity
- Bundle size considerations

### ADR-003: Why Capacitor over React Native?

**Status:** Accepted
**Date:** Mobile strategy phase

**Decision:**
Use Capacitor for native mobile apps instead of React Native.

**Rationale:**
- Single codebase for web and mobile (100% code reuse)
- No need to rewrite existing React web app
- Easier to maintain
- Progressive Web App as fallback

**Consequences:**
- Slightly less native performance than React Native
- Limited to web-compatible UI components
- Reliance on WebView performance

### ADR-004: Why Material-UI?

**Status:** Accepted
**Date:** Initial project setup

**Decision:**
Use Material-UI as the primary component library.

**Rationale:**
- Comprehensive component library
- Built-in accessibility
- Responsive design by default
- Theming support (dark/light mode)
- Active maintenance and community

**Consequences:**
- Bundle size increase
- Learning curve for customization
- Potential design constraints

---

## Conclusion

The Kivity application architecture demonstrates sound technical decisions optimized for rapid development, scalability, and maintainability. The serverless, cloud-native approach provides a solid foundation for growth while minimizing operational complexity.

**Key Architectural Strengths:**
�?Modern, type-safe frontend (React + TypeScript)
�?Serverless backend (Supabase/Render)
�?Real-time data synchronization
�?Cross-platform support (Web, iOS, Android)
�?Security-first design
�?Scalable infrastructure

**Recommended Next Steps:**
1. Address critical code quality issues (API key handling, console.logs)
2. Implement comprehensive testing strategy
3. Set up CI/CD pipeline
4. Add monitoring and alerting
5. Document APIs and data schemas
6. Plan for scale (caching, optimization)

---

**Document Version:** 1.0
**Last Updated:** January 2025
**Maintained By:** Senior Architecture Team
**Review Cycle:** Quarterly
