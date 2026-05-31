# Kivity MVP — Deploy Guide

Two lightweight, no-new-app features that put Kivity where the value actually is
(see `tasks/goal.md` for the strategy):

- **Feature A — Calendar Sync Feed (ICS):** each parent gets a private URL that publishes
  their children's activities (their own **and** everything a co-parent shared) as a live
  calendar. Subscribe once in Apple/Google/Android → it stays in sync and the phone fires
  the reminders. No app to install, no push servers.
- **Feature B — Kivity MCP Server:** a self-hostable server that lets a parent's **own AI
  assistant** read and add to the shared family schedule. Kivity stays the source of truth;
  the AI is just a front-end.

Both are built to your **live stack: Supabase (Postgres) + Vercel serverless functions**.
Nothing here touches Firebase.

---

## What I need from you (first place)

1. **One SQL file**, run once in **Supabase → SQL Editor**:
   `kivity-app/supabase/access_tokens.sql`
   (creates the `access_tokens` table that maps a secret token → a user).
2. **Confirm two Vercel env vars exist** (they are already used by your push/email
   functions, so almost certainly yes):
   - `REACT_APP_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   Optional: `PUBLIC_BASE_URL=https://kivity.app` (only if the auto-detected host is ever wrong).
3. **Deploy** by merging this branch (Vercel auto-deploys on push to your production branch).

That's the entire requirement for Feature A. Feature B needs a host + 3 env vars (below).

---

## Feature A — go live (calendar sync)

1. Run `kivity-app/supabase/access_tokens.sql` in Supabase.
2. Merge → Vercel builds and deploys.
3. In the app: **Settings → Notifications → "Sync to Your Calendar (no app needed)"**.
   - Tap **Add to Apple Calendar** (one-tap `webcal://`), or **Add to Google Calendar**,
     or **Show QR** and scan with a phone.
   - Android: add it to Google Calendar once; it then shows on the phone.
4. Verify: create/change an activity in Kivity → it appears in the subscribed calendar
   (calendar apps refresh on their own schedule, typically every 15 min–few hours).

**How it works under the hood**
- `POST /api/calendar/link` (authenticated) mints/returns the user's stable feed token and URL.
- `GET /api/calendar/<token>.ics` returns a standard iCalendar document built by the tested
  `api/_lib/ics.ts`. It includes owned + co-parent-shared activities, recurrence (RRULE),
  and a 30-minute reminder (VALARM) so the device notifies natively.
- The token is a secret bearer credential; the card has a **Reset link** action to revoke
  and reissue if a URL ever leaks.

---

## Feature B — deploy the MCP server (AI assistant access)

Full detail in `mcp-server/README.md`. Short version:

1. Ensure `access_tokens` table exists (step above).
2. Mint an **mcp** token — run `mcp-server/sql/mint-mcp-token.sql` in Supabase (it returns a
   token), or call `POST /api/calendar/link` with body `{ "kind": "mcp" }`.
3. On your chosen host (local machine, Ubuntu VPS, Azure VM, or Docker):
   ```bash
   cd mcp-server
   npm install && npm run build
   cp .env.example .env     # set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, KIVITY_API_TOKEN
   node --env-file=.env dist/index.js   # smoke test → "running on stdio"
   ```
4. Point your AI client at it. For **Claude Desktop**, add the `kivity` server block from
   `mcp-server/README.md` to `claude_desktop_config.json`, restart, then ask
   *"What's on the family schedule this week?"* or *"Add swimming for Emma Saturday 9am."*

**Hosting note:** MCP over stdio is launched on demand by the AI client, so a single user
does not need an always-on server. Host it remotely (systemd unit provided) only if you
want a shared HTTP endpoint behind TLS — and keep `SUPABASE_SERVICE_ROLE_KEY` server-side only.

---

## Feature C — install the Chrome extension (browser agenda + capture)

Full detail in `chrome-extension/README.md`. Short version:

1. Ensure `access_tokens` table exists (Feature A step).
2. Mint an **ext** token — run `chrome-extension/sql/mint-ext-token.sql` in Supabase, or call
   `POST /api/calendar/link` with body `{ "kind": "ext" }`.
3. `chrome://extensions` → Developer mode → **Load unpacked** → select `chrome-extension/`.
4. Open the extension → **Settings** → paste the token → **Save & test connection**.
5. Use it: the popup shows your agenda + a quick-add form; select text on any page and
   right-click **Add to Kivity** to capture an activity.

The extension talks to two new serverless endpoints (`GET /api/calendar/agenda`,
`POST /api/calendar/quick-add`), which ship with this branch and deploy automatically.

## Feature D — Google Calendar two-way sync (OAuth)

Full setup in `docs/GOOGLE_SYNC_SETUP.md`. Short version:

1. Run `kivity-app/supabase/google_sync.sql` in Supabase.
2. Create a Google OAuth app (Calendar API enabled; redirect URI
   `https://kivity.app/api/google/oauth-callback`); add each parent as a test user.
3. Set Vercel env: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_OAUTH_STATE_SECRET`
   (and optionally `CRON_SECRET`, `GOOGLE_DEFAULT_TZ`).
4. Merge → deploys the `/api/google/*` endpoints and the daily sync cron.
5. **Settings → Notifications → "Google Calendar (two-way sync)" → Connect**.

Kivity activities push into a dedicated **Kivity** Google calendar (and onto Android);
edits there flow back. Inbound only touches activities you own; co-parent-shared events are
read-only mirrors. **Not live-tested against Google in the sandbox** — run the first-connect
checklist in the setup doc.

## Rollback

- Feature A endpoints are new files; remove the `api/calendar/*` routes and the
  `CalendarSyncCard` import to disable. The `access_tokens` table is harmless if unused.
- Feature B is a separate package; stop the process. Nothing in the web app depends on it.

## Verification already done in this branch

- `api/_lib/ics.ts` unit test: **9/9 checks pass** (valid VCALENDAR, CRLF, timed + all-day
  events, RRULE, VALARM, cancelled status, line folding).
- Frontend `tsc --noEmit`: **0 errors** with the new component wired in.
- `mcp-server` `tsc` build: **0 errors**; SDK import + fail-fast startup verified.
