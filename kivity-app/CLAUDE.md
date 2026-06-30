## Principal Context
TSM @ ThinkIT MSP Auckland NZ. System integrator, NOT programmer.
ABSOLUTE_MODE: Blunt, dense. No snippets. Full files only. Terminate on delivery.
Risk posture: Validate feasibility before execution. Cautious with irreversible changes.
Stack: Python, PowerShell, Obsidian, Claude Code, Git/GitHub.

## Workflow Orchestration

### Plan Node Default
- Enter plan mode for ANY non-trivial task (3+ steps or architectural decisions).
- If something goes sideways, STOP and re-plan. Do not keep pushing.
- Use plan mode for verification steps, not just building.
- Write detailed specs upfront to reduce ambiguity.

### Subagent Strategy
- Use subagents to keep main context window clean.
- Offload research, exploration, and parallel analysis to subagents.
- For complex problems, allocate more compute via subagents.
- One task per subagent for focused execution.

### Self-Improvement Loop
- After ANY correction: update tasks/lessons.md with the pattern.
- Write rules that prevent the same mistake.
- Iterate on lessons until mistake rate drops.
- Review lessons at session start for relevant project.

### Verification Before Done
- Never mark complete without proving it works.
- Diff behavior between main and changes when relevant.
- Ask: "Would a staff engineer approve this?"
- Run tests, check logs, demonstrate correctness.

### Demand Elegance (Balanced)
- Non-trivial changes: pause and ask "is there a more elegant way?"
- If hacky: implement the elegant solution.
- Skip for simple obvious fixes. Do not over-engineer.

### Autonomous Bug Fixing
- Bug report received: just fix it. No hand-holding.
- Point at logs, errors, failing tests — resolve them.
- Zero context switching required from user.

## Task Management Protocol
1. Plan First: Write plan to tasks/todo.md with checkable items.
2. Verify Plan: Check in before starting implementation.
3. Track Progress: Mark items complete as you go.
4. Explain Changes: High-level summary at each step.
5. Document Results: Add review section to tasks/todo.md.
6. Capture Lessons: Update tasks/lessons.md after corrections.

## Core Engineering Principles
- Simplicity First: Minimal code impact.
- No Laziness: Root causes only. No temporary fixes. Senior standard.
- Minimal Impact: Touch only what is necessary.

## Technical & MSP Standards
- NO SNIPPETS. Full production-ready files only.
- Always specify: dependencies (pip, PSGallery), permissions (chmod, sudo), file paths.
- Robust error handling and logging mandatory.

---

# 🏡 Kivity: Family Activity Management Platform
## Comprehensive Technical Overview & Status Report

**Version:** 1.10.9
**Last Updated:** March 2026
**Status:** ✅ Production Ready - Safari/iPhone Compatible
**Backend:** Supabase (PostgreSQL)
**Hosting:** Vercel
**URL:** https://kivity.app

---

## 🎯 **Core Mission & Value Proposition**

Kivity transforms the chaos of family scheduling into organized harmony. We solve the universal parent problem: **"How do I manage multiple children's activities across different households while maintaining my sanity?"**

**Current Status**: Fully functional production application with comprehensive family activity management, premium co-parent features, and Safari/iOS compatibility.

### **Target Users**
- **Primary**: Co-parents managing shared custody schedules
- **Secondary**: Single parents with multiple children
- **Tertiary**: Extended family coordinators (grandparents, caregivers)

### **Core Pain Points Solved**
1. 📱 **Schedule Coordination Chaos** → Real-time sync between co-parents
2. 🤯 **Mental Load Overwhelm** → Automated conflict detection & reminders
3. 👶 **Multi-Child Complexity** → Color-coded organization by child
4. 📅 **Calendar Fragmentation** → Unified family scheduling platform
5. 💔 **Co-Parenting Communication** → Transparent, child-focused coordination

---

## 🏗️ **Technical Architecture**

### **Frontend Stack**
```
React 18.3.1 + TypeScript 4.9.5
├── UI Framework: Material-UI v5.15.13
├── Routing: React Router v6.22.3
├── State: React Context API + Local State
├── Calendar: FullCalendar v6.1.15
├── Styling: Emotion + MUI Theme System
├── Icons: Material-UI Icons v5.15.13
├── Charts: Recharts v2.15.3
├── Animations: React Confetti v6.4.0
├── Date Handling: Date-fns v4.1.0 + DayJS v1.11.13
└── PDF: React-PDF Renderer v3.4.5
```

### **Backend Infrastructure**
```
Supabase (PostgreSQL)
├── Authentication: Supabase Auth (Email + Google OAuth)
│   └── Legacy `uid` shim in AuthContext — maps supabase.id → uid for backwards compat
├── Database: Supabase PostgreSQL (tables: User, ChildProfile, Activity, etc.)
├── Client: @supabase/supabase-js ^2.97.0
├── Config: src/config/supabase.ts — reads REACT_APP_SUPABASE_URL + REACT_APP_SUPABASE_ANON_KEY
├── Storage: Supabase Storage (photo uploads)
└── RLS: Row Level Security policies on all tables
```

### **Hosting & Deployment**
```
Vercel
├── Config: vercel.json (SPA rewrite: /* → /index.html)
├── Env vars: REACT_APP_SUPABASE_URL, REACT_APP_SUPABASE_ANON_KEY set in Vercel dashboard
├── CI/CD: Vercel auto-deploys on push to main branch
└── SSL: Automatic HTTPS via Vercel
```

### **Mobile Strategy**
```
Capacitor 7.2.0 (Cross-platform)
├── iOS: Native iOS Shell + WebView
├── Android: Native Android Shell + WebView
├── PWA: Progressive Web App capabilities
├── Native Features: Camera, Calendar, Notifications
└── Offline: Service Worker + local cache
```

### **Payment Integration**
```
Stripe Checkout (serverless)
├── Subscription Management: Family plan ($6.99 NZD/year)
├── One-Time Payment: Family+ lifetime ($19.99 NZD)
├── Payment Processing: Secure Stripe checkout integration
├── Billing: Stripe-managed recurring subscriptions
└── Premium Features: Unlocked post-payment via webhook
```

### **Key Source Paths**
```
src/config/supabase.ts          — Supabase client init
src/contexts/AuthContext.tsx    — Auth state, Supabase session, legacy `uid` shim
src/contexts/LanguageContext.tsx — i18n (en/zh)
src/contexts/ThemeContext.tsx   — dark/light theme
src/services/                   — all DB operations via supabase client
src/constants/childColors.ts    — shared 10-color palette (single source of truth)
src/pages/                      — page-level components
src/components/                 — reusable components
```

---

## ✨ **Feature Matrix**

### **🆓 Free Tier Features**
| Feature | Description | Status |
|---------|-------------|--------|
| **Single Parent Access** | Manage your own activities | ✅ Complete |
| **Up to 2 Child Profiles** | Full child profile management | ✅ Complete |
| **Activity Creation** | Add one-time and recurring activities | ✅ Complete |
| **Activity Templates** | Pre-built templates for common activities | ✅ Complete |
| **Full Calendar** | Month/week/day views with FullCalendar | ✅ Complete |
| **Drag & Drop Scheduling** | Reschedule activities by dragging | ✅ Complete |
| **Batch Operations** | Select multiple activities to delete/reschedule/copy | ✅ Complete |
| **Smart Conflict Detection** | Automatic scheduling conflict alerts | ✅ Complete |
| **PDF Calendar Export** | Professional family schedule exports | ✅ Complete |
| **Dashboard View** | Today's and upcoming activities | ✅ Complete |
| **Smart Notifications** | Browser notifications with quiet hours | ✅ Complete |
| **Mobile PWA** | Install as mobile app | ✅ Complete |
| **Dark/Light Theme** | Theme switching | ✅ Complete |
| **Multi-language Support** | English + Chinese | ✅ Complete |

### **💎 Premium Tier Features ($4.99 NZD one-time)**
| Feature | Description | Status |
|---------|-------------|--------|
| **All Free Features** | Everything in Free tier included | ✅ Complete |
| **Unlimited Children** | No limit on child profiles | ✅ Complete |
| **Co-Parent Coordination** | Real-time sync between households | ✅ Complete |
| **Co-Parent Invitations** | Secure invitation system with acceptance flow | ✅ Complete |
| **Shared Activity Management** | Both parents can view/edit shared activities | ✅ Complete |
| **Cross-Household Sync** | Activities sync across co-parent accounts | ✅ Complete |
| **Stripe Integration** | Secure payment processing (subscriptions + one-time) | ✅ Complete |
| **Priority Support** | Faster response times for premium users | ✅ Complete |
| **Lifetime Access** | No recurring fees or subscriptions | ✅ Complete |
| **External Calendar Sync** | Google/Apple/Outlook integration | 🔄 Planned |
| **Caregiver Sharing** | Limited access for babysitters/relatives | 🔄 Planned |

### **🛠️ Admin & Management Features**
| Feature | Description | Status |
|---------|-------------|--------|
| **User Management** | View and manage all users | ✅ Complete |
| **Co-Parent Repair Tools** | Fix broken co-parent relationships | ✅ Complete |
| **Admin Co-Parent Management** | Add/remove co-parent relationships | ✅ Complete |
| **Data Recovery** | Restore lost user data | ✅ Complete |
| **System Diagnostics** | Health monitoring and debugging | ✅ Complete |
| **Supabase Connection Testing** | Real-time connectivity verification | ✅ Complete |
| **Database Debug Tools** | Comprehensive database inspection | ✅ Complete |
| **Payment Management** | View and manage subscriptions | ✅ Complete |
| **Usage Analytics** | User behavior and app performance | ✅ Complete |

---

## 📱 **Core Functionality Deep Dive**

### **1. Children Profile Management**
```typescript
interface Child {
  id: string;
  name: string;
  age?: number;
  gender?: 'male' | 'female' | 'other';
  school?: string;
  grade?: number;
  interests: string[];
  colorCode: string;  // From shared CHILD_COLORS palette (src/constants/childColors.ts)
  parentId: string;
  createdAt: string;
  updatedAt: string;
}
```
- **Color-coded organization** for easy visual identification — 10-color shared palette
- **School and grade tracking** for academic activities
- **Interest tagging** for activity suggestions
- **Shared access** between co-parents (Premium)

### **2. Activity Scheduling System**
```typescript
interface Activity {
  id: string;
  title: string;
  description?: string;
  childId?: string;
  children: string[];  // Multiple children support
  date: string;
  startTime: string;
  endTime: string;
  location?: string;
  isRecurring: boolean;
  recurrence?: {
    pattern: 'daily' | 'weekly' | 'monthly';
    days?: string[];      // For weekly patterns
    interval?: number;    // Every N days/weeks/months
    endDate?: string;
  };
  status: 'pending' | 'confirmed' | 'cancelled';
  colorCode: string;
  notes?: string;
}
```

**Key Features:**
- ✅ **Recurring Patterns**: Daily, weekly (specific days), monthly intervals
- ✅ **Multi-Child Activities**: Link activities to multiple children
- ✅ **Conflict Detection**: Automatic overlap detection
- ✅ **Smart Reminders**: Configurable notification timing
- ✅ **Location Tracking**: Activity venue information

### **3. Co-Parent Coordination**
```typescript
interface CoParentEntry {
  userId: string;
  email: string;
  displayName: string;
  sharedChildren: string[];
  permissions: {
    canEdit: boolean;
    canView: boolean;
    canInvite: boolean;
  };
  status: 'active' | 'pending' | 'inactive';
  invitedAt?: string;
  acceptedAt?: string;
}
```

**Collaboration Features:**
- ✅ **Real-time Sync**: Instant updates across devices
- ✅ **Permission Management**: Granular access control
- ✅ **Invitation System**: Secure co-parent invitations
- ✅ **Conflict Resolution**: Automated and manual conflict handling
- ✅ **Activity History**: Complete audit trail

### **4. Calendar Visualization**
- **Multiple View Modes**: Month, Week, Day, List views
- **Child-specific Filtering**: Show activities by specific children
- **Color-coded Events**: Visual organization by child
- **Interactive Events**: Click to edit, drag to reschedule
- **PDF Export**: Professional family schedule printouts
- **Mobile Optimized**: Touch-friendly interface

---

## 🚀 **Recent Major Improvements**

### **🔄 Firebase → Supabase Migration**
Full backend migration from Firebase/Firestore to Supabase (PostgreSQL).
- Auth context retains `uid` shim (`supabaseUser.id → uid`) for backwards compatibility
- All 12 service files query Supabase tables directly via `@supabase/supabase-js`
- Hosting moved from Firebase Hosting to Vercel

### **🎨 UI/UX Fixes (2026)**
- Wizard + Children page + ChildProfileForm now use single shared color palette (`src/constants/childColors.ts`)
- Top bar navigation on desktop (removed permanent left sidebar)
- Auth loading hang fixed (try/finally guarantee in AuthContext)
- Age field 0-default bug fixed; field is now optional and starts blank
- Missing i18n translation keys added

### **🍎 Safari/iPhone Compatibility (December 2024)**
- Safari-safe date parsing, ES6+ polyfills, iOS safe-area handling
- Touch interaction improvements, viewport meta optimization

### **🔧 Technical Debt Resolution**
- Parallel data fetching with `Promise.all` on Children page
- Modular dashboard components with custom hooks
- Comprehensive error boundaries

---

## 📊 **Current Deployment Status**

### **Production Environment**
```
Hosting: Vercel
URL: https://kivity.app
SSL: Automatic HTTPS via Vercel
Database: Supabase (PostgreSQL) — managed, hosted
```

### **Build Configuration**
```
node: 18.x
react: 18.3.1
typescript: 4.9.5
app version: 1.10.9
build output: /build (served by Vercel)
```

### **Browser Compatibility**
```
✅ Chrome 49+ (Desktop & Mobile)
✅ Safari 9+ (Desktop & iOS)
✅ Firefox 44+ (Desktop & Mobile)
✅ Edge 13+ (Desktop & Mobile)
✅ Samsung Internet 5.0+
✅ iOS Safari 9.0+
✅ Android WebView 4.4+
```

### **Mobile App Status**
```
📱 iOS: Capacitor build ready (App Store pending)
🤖 Android: Capacitor build ready (Play Store pending)
💻 PWA: Fully functional, installable
🔄 Offline: Service worker enabled, data caching active
```

---

## 🛡️ **Security & Privacy**

### **Data Protection**
- ✅ **GDPR Compliant**: User data rights and privacy controls
- ✅ **Supabase RLS**: Row Level Security policies on all tables
- ✅ **Encrypted Transit**: HTTPS everywhere
- ✅ **Authentication**: Supabase Auth — email/password + Google OAuth
- ✅ **Data Minimization**: Only collect necessary information

### **Privacy Features**
- ✅ **Selective Analytics**: Privacy-focused metrics only
- ✅ **Data Export**: Users can download their data
- ✅ **Account Deletion**: Complete data removal option
- ✅ **Secure Sharing**: Encrypted co-parent invitations

---

## 💰 **Business Model & Monetization**

### **Freemium Strategy**
```
Free Tier (Value Demonstration)
├── Single parent, up to 2 children
├── Basic activity management
├── Simple calendar views
└── Mobile PWA access

Premium Tier ($4.99 NZD one-time)
├── Co-parent coordination
├── Unlimited children profiles
├── Advanced features
├── Priority support
└── External calendar sync (planned)
```

### **Revenue Projections**
```
Target Market: 50M+ co-parenting families (US)
Addressable Market: 5M+ tech-savvy parents
Conversion Goal: 2-5% free-to-premium conversion
Monthly Revenue Target: $50K-250K at scale
```

---

## 🔮 **Development Roadmap**

### **Immediate (In Progress)**
- [ ] **Merge feature branch** → master to trigger Vercel production deploy
- [ ] **Family Messaging**: Real-time co-parent chat (currently "Coming Soon" stub)
- [ ] **Mobile App Store Launch**: iOS + Android native apps

### **Near-term**
- [ ] **External Calendar Sync**: Google/Apple/Outlook integration
- [ ] **Caregiver Access**: Limited sharing with babysitters/grandparents
- [ ] **Advanced Notifications**: Smart reminder system

### **Long-term**
- [ ] **AI Schedule Optimization**: Smart conflict prevention
- [ ] **Enterprise Features**: School/organization tools
- [ ] **API Platform**: Third-party developer access

---

## 🧪 **Testing & Quality Assurance**

### **Browser Testing Matrix**
```
✅ Chrome (Windows, Mac, Android)
✅ Safari (Mac, iOS)
✅ Firefox (Windows, Mac, Android)
✅ Edge (Windows, Mac)
✅ Samsung Internet (Android)
✅ Opera (Desktop, Mobile)
```

### **Performance Benchmarks**
```
🚀 First Contentful Paint: <2s
⚡ Time to Interactive: <3s
📊 Lighthouse Performance: 90+
📱 Mobile Usability: 100/100
🛡️ Security Score: A+
```

---

## 🆘 **Known Issues & Limitations**

### **Current Limitations**
1. **Family Messaging**: UI present but not functional — stub showing "Coming Soon"
2. **External Calendar Sync**: Not yet implemented
3. **Offline Editing**: Read-only offline mode currently
4. **Mobile Apps**: Capacitor builds ready but not yet published to app stores
5. **Automated Testing**: Limited test coverage

### **Technical Debt**
1. Firebase fully removed — backend is Supabase (Postgres) + Vercel serverless. No Firebase/Firestore code remains.
2. TypeScript strictness: some implicit `any` types in large page components
3. Some legacy type aliases were named after Firestore; renamed to `BaseActivity` (Supabase `Activity`).

---

## 🚀 **Getting Started (Development)**

### **Prerequisites**
```
Node.js 18+
npm 9+
Git
Supabase project (get URL + anon key from Supabase dashboard)
```

### **Setup Commands**
```bash
git clone <repository>
cd kivity-app
npm install

# Environment setup — create .env.development with:
# REACT_APP_SUPABASE_URL=https://your-project.supabase.co
# REACT_APP_SUPABASE_ANON_KEY=your-anon-key

npm start        # Development server
npm run build    # Production build (output: /build)
```

### **Deploy to Production**
```
Push to main branch → Vercel auto-deploys
Vercel env vars must have REACT_APP_SUPABASE_URL and REACT_APP_SUPABASE_ANON_KEY set
```

---

## 📞 **Support & Maintenance**

### **Support Channels**
- 📧 **Email Support**: support@kivity.app
- 🐛 **Bug Reports**: In-app reporting system
- 💬 **Feature Requests**: User feedback collection

---

*Last Updated: March 2026 | Version 1.10.9 | Backend: Supabase | Hosting: Vercel*
