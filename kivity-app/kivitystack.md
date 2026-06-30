# Kivity — Technology Stack

> Historical note: Kivity originally ran on Firebase/Firestore. It has been fully migrated
> to **Supabase (PostgreSQL) + Vercel**. No Firebase services remain. This document
> describes the current stack and the rationale for it.

## Current stack

```
Frontend
- React 18 + TypeScript
- Material-UI v5 (Emotion)
- Vite (build + dev server)
- FullCalendar, Recharts, date-fns

Backend / Data
- Supabase PostgreSQL          (relational database)
- Supabase Auth                (email/password + Google OAuth)
- Supabase Storage             (file/photo uploads)
- Row Level Security (RLS)     (server-side access control in Postgres)
- Vercel serverless functions  (api/* — calendar, google, push, email, payments)
- Prisma (schema in `kivity-app/prisma/schema.prisma`) — schema source for the Supabase DB

Hosting
- Vercel                       (static frontend + serverless functions + cron)

Integrations
- PayPal                       (payments)
- Resend                       (transactional email)
- Web Push (VAPID)             (browser notifications)
- Google Calendar API          (two-way calendar sync)
- MCP                          (AI-assistant access — mcp-server/)

Mobile
- Capacitor 7 (PWA + Android)
```

## Why Supabase + Vercel

### Relational data fits the domain
Kivity is inherently relational: users ↔ children ↔ activities, plus co-parent sharing
(`ChildShare` junction) and invitations. Postgres models this cleanly with foreign keys,
joins, and constraints — and RLS enforces "you see your own + co-parent-shared rows"
declaratively at the database layer, which is exactly the trust boundary the product needs.

### Row Level Security as the security model
Access rules live in Postgres policies (see `kivity-app/backend/scripts/*.sql` and `kivity-app/supabase/*.sql`), enforced on every
query regardless of client. The shared, multi-party record (the product's core value) is
protected server-side, not in app code.

### Vercel for frontend + serverless + cron
The Vite frontend and the `api/*` functions deploy together on push, with built-in cron
(`vercel.json`) for reminders and Google sync reconciliation. No separate functions
platform to operate.

### Open, portable, SQL-first
Supabase is hosted Postgres — standard SQL, standard tooling, no proprietary query model.
Service-role access powers server-side integrations (calendar feed, Google sync, MCP)
without weakening client-side RLS.

## Where things live

| Concern | Location |
|---------|----------|
| Supabase client | `src/config/supabase.ts` |
| Auth + `uid` shim | `src/contexts/AuthContext.tsx` |
| DB operations | `src/services/*` |
| Serverless functions | `api/*` (Vercel) |
| RLS policies / SQL | `kivity-app/backend/scripts/*.sql`, `kivity-app/supabase/*.sql` |
| Prisma schema | `kivity-app/prisma/schema.prisma` |
| Cron jobs | `vercel.json` |

## Migration summary (Firebase → Supabase)

- Firestore (NoSQL) → Supabase PostgreSQL (relational, with RLS).
- Firebase Auth → Supabase Auth; a legacy `uid` shim maps `supabase.id → uid` for code that
  predates the migration.
- Firebase Functions → Vercel serverless functions (`api/*`) + Express/Prisma backend.
- Firebase Hosting → Vercel.
- Firebase Cloud Messaging → Web Push (VAPID) + Capacitor local notifications.

All Firebase/Firestore code, config (`.firebaserc`, `firestore.rules`,
`firestore.indexes.json`), and environment variables have been removed.
