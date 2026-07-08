# Changelog

All notable changes to the Kivity project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

---

## [Unreleased] - 2026-07-08

### Status
- **Not yet deployed** — Kivity is on GitHub (`upon-hub/kivity`) but not hosted on any VM. Next step: deploy to a VM with Cloudflare Tunnel (pattern from iknow/nexpert).
- **Domain**: `kivity.app` (Cloudflare zone active, not yet routed to a tunnel)

---

## [0.4.0] - 2026-06-30

### Changed
- **Repo structure cleanup** (commit 7393ac0) — centralized logging with existing `logger.ts` utility, extracted i18n translations from 1862-line `LanguageContext.tsx` into `src/locales/en.json` + `src/locales/zh.json`, fixed test runner from `react-scripts` to `vitest`, reduced `console.log` usage across top files

### Fixed
- **Payment system consolidated to Stripe** (commit fca8792) — removed all PayPal code from frontend service, Express controller, and Prisma schema. Updated `Payment` model with `stripeCheckoutSessionId`, `stripeSubscriptionId`, `stripeCustomerId`. Updated all components (PaymentHistory, PaymentInvoice, PremiumSuccess, PaymentManagement, SystemSettings, Privacy). Zero PayPal references remain. New Prisma migration added.
- **Dead backend removed** (commit c36a72e) — deleted unreferenced `backend/` Express+Prisma app (the real backend is `kivity-app/api/` Vercel serverless functions). Moved `prisma/schema.prisma` to `kivity-app/prisma/`. Removed dead files: `PERFORMANCE_FINDINGS.txt` (0 bytes), `test-db.ts/js`, `drop-rls.js`, old scripts, `test-supabase.ts/js`, `users.json`, `child-profile.json`.

---

## [0.3.0] - 2026-05-31

### Added
- **Protocol-native sync layer** (PR #2) — production-grade integration layer:
  - **ICS feed** (`api/calendar/[token].ts` + `api/_lib/ics.ts`) — RFC 5545 compliant calendar feed with VALARM, RRULE, folding, escaping. Unit-tested.
  - **Google Calendar two-way sync** (`api/_lib/google.ts` + `api/_lib/googleSync.ts`) — full bidirectional reconciliation with echo suppression (content signatures), outbound push, inbound pull (owned activities only), watch-channel renewal, incremental sync tokens. Unit-tested.
  - **MCP server** (`mcp-server/`) — 5 tools (`list_children`, `list_activities`, `whats_next`, `find_conflicts`, `create_activity`), stdio transport, token-scoped. Dockerfile + systemd unit provided.
  - **Chrome extension** (`chrome-extension/`) — popup/options/add pages + `kivity-client.js` using same `ext` token model. Functional.
  - **Shared access-token model** — single `access_tokens` table (kinds: ics/mcp/ext) shared across all sync surfaces. SQL migrations provided.

### Removed
- **Firebase references** (commit 7c2cfa2) — Supabase migration is complete. Only 3 non-code Firebase references remained (`.claude/settings.local.json`, `google-services.json` for Android push). All application code uses Supabase.

---

## [0.2.0] - 2026-05-01 to 2026-05-25

### Added
- **Modern GUI redesign** (commits 4387758, f16bbc4, a847dd2) — bento dashboard, command palette, 3-state dark mode (light/dark/system), optimistic UI via `useOptimisticMutation` hook, progressive disclosure activity form, 5-step onboarding wizard, framer-motion scroll-reveal animations
- **Dashboard & activities UI redesign** (commit 7a515ac) — reduced clutter, improved density
- **Landing page redesign** (commit 620835b) — warm palette, component extraction, conversion optimizations
- **Path B portfolio mode** (commit 4a3bcb4) — integrity fixes, gamification removal, paywall mute

### Fixed
- **Safari push notifications** (commit f25ac8b) — email pipeline and SMTP config UI
- **Timezone/onboardingCompleted** (commit edd5eaa) — moved into preferences JSON column
- **Calendar PDF** (commit 94e10a2) — orientation/layout wiring, grid readability
- **Activities Invalid Date & recurrence display** (commit 94e10a2)
- **Activities page showing only today** (commit b9b799d) — stale localStorage dateFilter
- **Calendar activity edit/update** (commit 45e708e) — clean UpdateActivityData, deep copy, state reset

---

## [0.1.0] - 2026-04-02 to 2026-04-04

### Added
- **Vite migration** (commit 58a8b9f) — migrated from CRA (react-scripts) to Vite
- **Android versionCode 13, versionName 1.11.0** (commit 8ce5760)

### Fixed
- **ChildCard color bar overflow** (commits 6c68438, 5e6d5b3, dc131f7)
- **Missing Activities and Calendar modules** (commit ece0075)
- **Stale dayjs import** (commit 326ae5f)
- **Cron schedule** (commit 7874a46) — changed to daily for Vercel Hobby plan

---

## Architecture

- **Stack**: React 18 + TypeScript + MUI v5 + Vite + Supabase (PostgreSQL) + Vercel serverless
- **Mobile**: Capacitor 7 (Android + iOS), PWA service worker
- **Backend**: Vercel serverless functions (`kivity-app/api/`) — the `backend/` Express app was removed as dead code
- **Sync**: ICS feed + Google Calendar two-way sync + MCP server + Chrome extension — all sharing a single access-token model
- **Payments**: Stripe only (PayPal removed)
- **i18n**: JSON locale files (`src/locales/en.json`, `src/locales/zh.json`) — extracted from inline LanguageContext
- **Tests**: Vitest (sync layer has unit tests; frontend component tests still needed)
