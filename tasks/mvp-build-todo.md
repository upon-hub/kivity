# MVP Build — Calendar Sync Feed + Kivity MCP Server

Goal & value position: see `tasks/goal.md`. Deploy steps: see `MVP_DEPLOY.md`.

## Feature A — Calendar Sync Feed (ICS) — DONE (code)

- [x] `access_tokens` table SQL (`kivity-app/supabase/access_tokens.sql`)
- [x] Pure, tested iCalendar builder (`kivity-app/api/_lib/ics.ts`)
- [x] Unit test, 9 checks passing (`kivity-app/api/_lib/ics.test.ts`)
- [x] Shared data layer: token resolve + owned/co-parent-shared activity fetch (`kivity-app/api/_lib/kivityData.ts`)
- [x] Public feed endpoint `GET /api/calendar/<token>.ics` (`kivity-app/api/calendar/[token].ts`)
- [x] Authenticated link mint/rotate `POST /api/calendar/link` (`kivity-app/api/calendar/link.ts`)
- [x] Frontend `CalendarSyncCard` with copy / Apple / Google / QR / reset (`src/components/Notifications/CalendarSyncCard.tsx`)
- [x] Wired into Notification Settings page
- [x] `tsc --noEmit` frontend — 0 errors

## Feature B — Kivity MCP Server — DONE (code)

- [x] Standalone package `mcp-server/` (TypeScript, builds clean)
- [x] Data layer scoped by `mcp` token, RLS rules re-implemented (`src/kivity.ts`)
- [x] Tools: `list_children`, `list_activities`, `whats_next`, `find_conflicts`, `create_activity` (`src/index.ts`)
- [x] Fails fast with clear message when env missing (verified)
- [x] `.env.example`, `README.md`, `Dockerfile`, systemd unit, token-mint SQL
- [x] `npm run build` — 0 errors; SDK import + startup smoke verified

## Feature C — Chrome extension (browser agenda + capture) — DONE (code)

- [x] `resolveToken` generalised to accept multiple kinds; `ext` token mintable via `/api/calendar/link`
- [x] `GET /api/calendar/agenda` JSON endpoint (token-auth, CORS) — `kivity-app/api/calendar/agenda.ts`
- [x] `POST /api/calendar/quick-add` write endpoint (token-auth, CORS, validation) — `kivity-app/api/calendar/quick-add.ts`
- [x] Shared `createActivityForUser` + `userCanUseChild` helpers in `api/_lib/kivityData.ts`
- [x] Manifest V3 extension, vanilla JS, no build step (`chrome-extension/`)
- [x] Popup agenda + quick add; options/token setup; right-click "Add to Kivity" capture window
- [x] Generated PNG icons; `mint-ext-token.sql`; README
- [x] Verified: api files `tsc` 0 errors; manifest valid JSON; all extension JS `node --check` clean

## Feature D — Google Calendar two-way sync (OAuth) — DONE (code, not live-tested vs Google)

- [x] `google_connections` + `google_event_links` tables (`supabase/google_sync.sql`)
- [x] Google API client: OAuth, token refresh, calendar/event CRUD, watch channels, mapping (`api/_lib/google.ts`)
- [x] Reconciliation engine: outbound authoritative, inbound owned-only, echo suppression (`api/_lib/googleSync.ts`)
- [x] Endpoints: oauth-start, oauth-callback, status, settings, disconnect, notifications (webhook), sync (cron)
- [x] Shared JWT auth helper (`api/_lib/auth.ts`); activity update/delete helpers in kivityData
- [x] `GoogleSyncCard` (connect / two-way toggle / disconnect / callback banner) wired into NotificationSettings
- [x] Daily `/api/google/sync` cron registered in vercel.json
- [x] Setup guide `docs/GOOGLE_SYNC_SETUP.md` (Cloud Console + env + first-connect checklist)
- [x] Verified: api tsc 0 errors; frontend tsc 0 errors; vercel.json valid
- [ ] NOT done here: live OAuth round-trip against real Google creds — run the checklist on first connect

Decision resolved: principal chose **Google Calendar two-way sync** (not full CalDAV).

## What the principal must do (cannot be done from here)

- [ ] Supabase SQL Editor: run `kivity-app/supabase/access_tokens.sql`
- [ ] Confirm Vercel env has `SUPABASE_SERVICE_ROLE_KEY` + `REACT_APP_SUPABASE_URL` (already used by push/email)
- [ ] Merge branch → Vercel auto-deploys Feature A
- [ ] Smoke test: open Notification Settings → "Sync to Your Calendar" → subscribe on a phone
- [ ] (Feature B) Mint an `mcp` token, set the 3 env vars, point Claude Desktop / host at it

## Review / notes

- Live stack confirmed Supabase + Vercel serverless (CLAUDE.md's "Firebase" is stale).
- `api/` is excluded from the app tsconfig, so serverless TS does not affect the web build;
  Vercel compiles it via `@vercel/node`.
- ICS uses floating local time + VALARM so native calendars do the reminders — no push infra.
- Feed shows owned + co-parent-shared activities (mirrors RLS), which is the differentiator.
- Not done (by design, deferred): Chrome extension, two-way CalDAV write-back, MCP HTTP/SSE gateway.
