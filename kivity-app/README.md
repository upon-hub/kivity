# Kivity App

Family activity scheduler — co-parents and parents manage children's activities, with a
shared source of truth that syncs to calendars and AI assistants.

**Stack:** React 18 + TypeScript + MUI v5 (Vite) · Supabase (Postgres + Auth + Storage) ·
Vercel serverless functions · Capacitor (PWA + Android). No Firebase.

## Prerequisites

- Node.js 18+ and npm 9+
- A Supabase project (URL + anon key + service role key)
- A Vercel project for hosting (production) — optional for local dev

## 1. Install

```bash
cd kivity-app
npm install
```

## 2. Environment variables

Copy `.env.example` → `.env.development` and fill it in. All **frontend** vars use the
`VITE_` prefix; server-only secrets (service role, VAPID private, Google secret) are set in
the Vercel dashboard and never exposed to the browser.

Frontend (`.env.development`):

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_ADMIN_EMAILS=admin@example.com
VITE_PAYPAL_CLIENT_ID=your-paypal-client-id
VITE_VAPID_PUBLIC_KEY=your-vapid-public-key
```

Server-only (Vercel → Settings → Environment Variables):

```
REACT_APP_SUPABASE_URL=https://your-project.supabase.co   # used by api/* functions
REACT_APP_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key            # api/* only — never frontend
RESEND_API_KEY=your-resend-key                            # email (api/email, api/_lib/email)
VAPID_PUBLIC_KEY=... / VAPID_PRIVATE_KEY=... / VAPID_EMAIL=...   # web push
CRON_SECRET=your-random-cron-secret                       # protects cron endpoints
# Google Calendar two-way sync (optional) — see docs/GOOGLE_SYNC_SETUP.md
GOOGLE_CLIENT_ID=... / GOOGLE_CLIENT_SECRET=... / GOOGLE_OAUTH_STATE_SECRET=...
```

## 3. Authentication (Supabase Auth)

Email/password and Google OAuth are handled by **Supabase Auth** (not Firebase):

1. Supabase dashboard → **Authentication → Providers → Google** → enable, and add your
   OAuth client ID/secret (created in Google Cloud Console → OAuth consent screen + credentials).
2. Add redirect URLs: `http://localhost:3000` (dev) and your production domain.
3. The client is initialised in `src/config/supabase.ts`.

## 4. Database

Tables (`User`, `ChildProfile`, `Activity`, `ChildShare`, `CoParentInvitation`, …) live in
Supabase Postgres. Row Level Security policies are applied via SQL in `backend/scripts/` and
one-off migrations in `supabase/` (run them in **Supabase → SQL Editor**). New protocol
features add: `supabase/access_tokens.sql` and `supabase/google_sync.sql`.

## 5. Email

Transactional email is sent via **Resend** from the serverless route `api/email/send`
(shared helper `api/_lib/email.ts`). Configure `RESEND_API_KEY` (or SMTP settings in the
`SystemSetting` table). No Firebase Functions involved.

## Development

```bash
npm start          # Vite dev server (http://localhost:3000)
npm run build      # type-check (tsc --noEmit) + Vite build → /build
npm run build-force # build ignoring TS errors
```

## Serverless functions

REST endpoints live in `api/` and run as Vercel serverless functions, e.g.
`api/calendar/*` (ICS feed, agenda, quick-add), `api/google/*` (Calendar sync),
`api/push/*`, `api/email/*`, `api/payments/*`. They read `REACT_APP_SUPABASE_URL` +
`SUPABASE_SERVICE_ROLE_KEY`. Cron jobs are declared in `vercel.json`.

## Building for production (Vercel)

```bash
# Pushing to the production branch auto-deploys on Vercel.
vercel --prod      # or trigger a manual deploy with the Vercel CLI
```

Set all server-side env vars in the Vercel dashboard before deploying.

## Mobile (Capacitor)

```bash
npx cap sync android
cd android && ./gradlew bundleRelease
```

## Related docs

- `CLAUDE.md` — detailed technical overview (source of truth for app internals)
- `../MVP_DEPLOY.md` — calendar feed / MCP / extension / Google sync deploy guide
- `../docs/GOOGLE_SYNC_SETUP.md` — Google Calendar two-way sync setup
