# Google Calendar Two-Way Sync — Setup

This connects each parent's Google account to a dedicated **"Kivity"** calendar:

- **Outbound:** Kivity activities (yours + co-parent-shared) are pushed into the Kivity Google
  calendar, so they appear in Google Calendar and on Android automatically.
- **Inbound:** events you add or edit in the Kivity Google calendar flow back into Kivity.
- **Safety:** inbound only creates/updates/deletes activities **you own**. Co-parent-shared
  events are mirrored read-only and any drift is re-corrected on the next sync, so the shared
  record cannot be corrupted from one parent's Google account.

> ⚠️ The code in this branch was type-checked but **not live-tested against Google** in the
> build sandbox (no OAuth app / Google network there). Validate on first connect using the
> checklist at the bottom, ideally with a throwaway activity first.

## 1. Run the database migration

In **Supabase → SQL Editor**, run once (after `access_tokens.sql`):
`kivity-app/supabase/google_sync.sql`

## 2. Create the Google OAuth app (Google Cloud Console)

1. **Create / pick a project** at https://console.cloud.google.com.
2. **APIs & Services → Library →** enable **Google Calendar API**.
3. **OAuth consent screen** (the console now calls this **Google Auth Platform**;
   APIs & Services → OAuth consent screen redirects there — click **Get started** if new):
   - **Audience** = **External** (this is the renamed "User type". On a personal Gmail it's
     the only option and may be auto-selected).
   - **Data Access → Add or remove scopes**: add `https://www.googleapis.com/auth/calendar`.
   - **Publishing status: set to "In production"** — do **NOT** leave it in "Testing".
     ⚠️ In *Testing* status Google **expires refresh tokens after 7 days**, which would make
     this background sync stop working after a week. "In production" issues long-lived refresh
     tokens. (Test users only matter in Testing mode; ignore them in production.)
   - The app stays **unverified** (fine for a handful of users, up to the 100-user cap). Each
     parent will see a "Google hasn't verified this app" screen on connect → **Advanced → Go
     to Kivity (unsafe) → Continue**. Submitting for Google verification is only needed to
     remove that screen for the general public.
4. **Clients → Create client → Web application** (older console: Credentials → Create
   credentials → OAuth client ID):
   - Authorized redirect URI: `https://kivity.app/api/google/oauth-callback`
     (use your real domain if different).
   - Save the **Client ID** and **Client secret**.
5. **(Optional, for instant inbound) Push notifications domain verification:**
   `events.watch` requires the webhook domain to be a **verified domain** for push
   notifications (Search Console + Cloud Console domain verification). If you skip this,
   sync still works — inbound just arrives on the cron schedule instead of instantly. The
   code degrades gracefully when watch fails.

## 3. Set environment variables (Vercel → Project → Settings → Environment Variables)

| Variable | Required | Notes |
|----------|----------|-------|
| `GOOGLE_CLIENT_ID` | yes | from step 2.4 |
| `GOOGLE_CLIENT_SECRET` | yes | from step 2.4 |
| `GOOGLE_OAUTH_STATE_SECRET` | recommended | any long random string; falls back to the service role key if unset |
| `GOOGLE_REDIRECT_URI` | optional | defaults to `https://<host>/api/google/oauth-callback` |
| `GOOGLE_DEFAULT_TZ` | optional | IANA tz for new connections, default `Pacific/Auckland` |
| `CRON_SECRET` | optional | protects `/api/google/sync`; set the same value Vercel Cron uses |
| `PUBLIC_BASE_URL` | optional | force the base URL if host auto-detection is ever wrong |

Already required by the rest of the app: `REACT_APP_SUPABASE_URL`,
`SUPABASE_SERVICE_ROLE_KEY`, `REACT_APP_SUPABASE_ANON_KEY`.

## 4. Deploy

Merge the branch → Vercel deploys the endpoints and registers the daily
`/api/google/sync` cron (see `vercel.json`). On the Hobby plan crons run once daily; the
push webhook covers low-latency inbound. For more frequent polling, use Vercel Pro or point
an external cron (cron-job.org) at `POST https://kivity.app/api/google/sync` with header
`Authorization: Bearer <CRON_SECRET>`.

## 5. Connect (as a user)

Open **Settings → Notifications → "Google Calendar (two-way sync)" → Connect Google
Calendar**, complete Google consent, and you're returned to the page with a success banner.

## First-connect verification checklist

1. After connecting, a **"Kivity"** calendar appears in Google Calendar within a minute and
   your existing Kivity activities show up in it (outbound works).
2. Edit an activity's time in Kivity → it updates in Google on the next sync.
3. Create a **test** event directly in the Kivity Google calendar → it appears in Kivity as a
   new activity (inbound works). Delete it in Google → it disappears from Kivity.
4. Confirm a **co-parent-shared** event in your Google calendar, if edited, reverts on the
   next sync (read-only mirror — expected).
5. Toggle **two-way** off in settings → confirm Google edits no longer import (one-way mode).

## Endpoints

| Endpoint | Purpose |
|----------|---------|
| `POST /api/google/oauth-start` | begin OAuth (authenticated) |
| `GET  /api/google/oauth-callback` | Google redirect target |
| `GET  /api/google/status` | connection status for the UI |
| `POST /api/google/settings` | toggle two-way / timezone |
| `POST /api/google/disconnect` | remove calendar + connection |
| `POST /api/google/notifications` | Google push webhook |
| `GET/POST /api/google/sync` | cron reconciliation (CRON_SECRET) |

## Known MVP limitations

- Recurring events sync **outbound** (RRULE) but inbound recurring edits are imported as
  single events. Manage recurrence in Kivity.
- Timed events assume same-day start/end. Multi-day timed events are imported as start-only.
- One Google account per Kivity user.
