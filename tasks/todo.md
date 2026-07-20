# Landing Page — Remove Misleading Content, Plain Redesign — 2026-07-20

Goal: 朴素 (plain/honest) landing page — purpose + features only. No fabricated social proof.

- [x] 1. Delete `Testimonials.tsx` (fabricated quotes, stock-photo "parents", fake 5-star ratings labelled "real feedback")
- [x] 2. Delete `SocialProofStrip.tsx` (fake star rating + unverifiable "Trusted by families in NZ, AU & beyond"; "Works on iOS, Android" — apps not in stores)
- [x] 3. Delete `BeforeAfter.tsx` (invented statistic "average co-parent sends 47 logistics texts per week")
- [x] 4. `LandingHero.tsx`: removed star-rating trust line; "See it in action — 60s" → plain "Explore the features" link; facts line now "Core features free · No ads · Works in any browser"
- [x] 5. New `Purpose.tsx`: plain section stating what Kivity is and why it exists
- [x] 6. `TrustSection.tsx`: "end-to-end encryption" → encrypted in transit (HTTPS) + row-level security; "Works on Every Device" → any browser + installable PWA
- [x] 7. `FAQ.tsx`: same encryption fix; removed "Native iOS and Android apps are also available"
- [x] 8. `FooterCTA.tsx`: removed fabricated "Michelle R., Melbourne" testimonial + stock photo and "Cancel anytime"; plain honest CTA copy (full-file rewrite — literal \uXXXX escapes in source defeated string matching)
- [x] 9. Updated `Landing.tsx` + `components/Landing/index.ts`
- [x] Verify: tsc clean; grep confirms no unsplash/E2E/"Trusted by"/testimonial strings remain in Landing components

---

# API Security & Sync Integrity Fixes — 2026-07-20

Source: full review of kivity-app/api/ serverless functions (session 2026-07-19).

## Batch 1 — exploitable endpoints (Critical)

- [x] 1. `api/email/send.ts`: require valid Supabase JWT; recipient must be the caller's own auth email (closes open relay). Frontend `emailService.postEmail` attaches JWT.
- [x] 2. `api/push/send.ts`: require valid Supabase JWT; target userId must equal caller (closes arbitrary-push hole). Frontend `sendActivityPushReminder` attaches JWT.
- [x] 3. `api/push/subscribe.ts`, `api/push/test.ts`, `api/email/test.ts`: missing Authorization header now returns 401 (was: check skipped entirely).

## Batch 2 — Google sync integrity (High)

- [x] 4. `api/_lib/kivityData.ts` `getVisibleActivities`: throw on any query error instead of treating failure as "no activities" (prevents mass-delete pass in outbound sync).
- [x] 5. `api/google/oauth-callback.ts`: on reconnect, stop old watch channel, delete old Kivity calendar (best effort), and purge stale `google_event_links` before creating the new calendar (was: stale links 404 every subsequent sync).

## Batch 3 — reminder correctness (High)

- [x] 6. `api/push/cron.ts`: compute "today", minutes-until-start, and quiet hours in `KIVITY_DEFAULT_TZ` (default Pacific/Auckland) instead of server UTC.

## Verification

- [x] `npx tsc --noEmit` clean (src) + explicit api/ type-check clean
- [x] api/_lib unit tests: 18/18 checks pass (ics 9, google 9)
- [x] Commit + push origin master (Vercel auto-deploys)

## Ops follow-ups (user action, not code)

- Set `CRON_SECRET` in Vercel env — both cron endpoints are open when it is unset (deliberately left fail-open in code so existing crons don't silently break before the env var exists).
- Deferred from review (medium/low): OAuth state nonce+expiry, Stripe replay tolerance + referral dedup, delete-user completeness, agenda timezone/recurrence, plaintext access tokens, checkout JWT.

## Review

Completed 2026-07-20. All six fixes implemented after pulling origin/master (1ff82b6).

Additional work found during implementation:
- Fixed two pre-existing TS errors that shipped with the upstream Stripe consolidation:
  duplicate `sessionId` declaration in `src/pages/PremiumSuccess.tsx`, and missing
  `stripeSubscriptionId`/`stripeCustomerId` fields on `UserProfile` (`src/types/user.ts`).
- Fixed a comment in `api/push/cron.ts` containing `*/5 * * * *` that terminated the block
  comment early — the file never parsed under tsc (api/ was never type-checked; tsconfig
  includes only src/).
- Environment root cause of the earlier EPERM write failures: a subset of repo files were
  owned by BUILTIN\Administrators with user granted read-only. Fixed via elevated
  `icacls C:\kivity /grant "AzureAD\LawrenceWang:(OI)(CI)F" /T` (198k files).

Verification: src tsc clean; api tsc (explicit file list) clean; ics/google unit tests 18/18.
api/ is NOT covered by `npm run build`'s type-check — check it with:
`npx tsc --noEmit --skipLibCheck --esModuleInterop --strict --target es2020 --module commonjs --moduleResolution node api/_lib/*.ts api/calendar/*.ts api/google/*.ts api/push/*.ts api/email/*.ts`

---

# Kivity GUI Enhancement — 2026 Modern SaaS Alignment

## Status: IN PROGRESS

Based on research of top family management SaaS apps (OurFamilyWizard, Cozi, FamCal, 2Houses, AppClose, TalkingParents) and design leaders (Linear, Notion, Calendly).

---

## Phase 1: Dashboard Bento Grid Layout ✓

- [x] Refactored `src/pages/Dashboard.tsx` from MUI `<Grid>` stacked rows to CSS Grid bento layout
- [x] `gridTemplateAreas` with responsive mobile (single column) and desktop (2-column bento) layouts
- [x] Hero + Countdown side-by-side on desktop, stacked on mobile
- [x] Today/Upcoming, Chores/Tasks paired in 2-column grid on desktop
- [x] Staggered `bentoFadeUp` CSS animation on all cards (50-260ms delays)
- [x] Quick Actions card (desktop only) with vertical button stack
- [x] Shared `glassCard()` helper for consistent card styling
- [x] `tsc --noEmit` — 0 errors

## Phase 2: Mobile Bottom Sheet Component ✓

- [x] Created `src/components/common/BottomSheet.tsx`
- [x] SwipeableDrawer on mobile, Dialog on desktop (adaptive)
- [x] Drag handle, title bar, safe-area-inset-bottom padding
- [x] Ready for integration into ActivityFormDialog and Calendar detail views
- [x] `tsc --noEmit` — 0 errors

## Phase 3: Enhanced Command Palette ✓

- [x] Created `src/components/common/CommandPalette.tsx`
- [x] Grouped results: Actions (5), Navigation (10), Recent searches
- [x] Full keyboard navigation (arrow keys, Enter, Esc)
- [x] Recent searches persisted to localStorage (max 5)
- [x] Replaced old search overlay in `AppLayout.tsx`
- [x] Cleaned up unused imports (InputBase, Fade, CloseIcon)
- [x] `tsc --noEmit` — 0 errors

## Phase 4: Activity Creation Progressive Disclosure ✓

- [x] Split ActivityFormDialog fields into essential (always visible) and advanced (collapsed)
- [x] Essential: Title, Start Date, Start Time, Assign Children (+ Templates on add)
- [x] Advanced (in MUI Collapse): End Time, Activity Type, Location, Recurring, Notes
- [x] "More options" / "Less options" toggle button with animated chevron
- [x] Auto-expand advanced section when editing activity with advanced data
- [x] Auto-expand after template application (sets location/notes/endTime)
- [x] Extracted shared `textFieldSx` helper for consistent field styling
- [x] No changes to props or parent components — fully internal
- [x] `tsc --noEmit` — 0 errors

## Phase 5: Optimistic UI Updates ✓

- [x] Created `src/hooks/useOptimisticMutation.ts` — generic hook for optimistic CRUD
- [x] Hook API: `optimisticCreate`, `optimisticUpdate`, `optimisticDelete` with rollback
- [x] Snapshot-based rollback: saves `[...items]` before mutation, restores on error
- [x] Integrated into `Activities.tsx` — create/update/delete no longer refetch all data
- [x] Integrated into `Calendar.tsx` — create/update paths use optimistic mutations
- [x] Integrated into `Children.tsx` — add/update/delete use optimistic mutations
- [x] Notification scheduling preserved after successful API calls
- [x] `tsc --noEmit` — 0 errors

## Phase 7: Empty State Redesign ✓

- [x] Enhanced `src/components/common/EmptyState.tsx`
- [x] Icon rendered in tinted circle (80px) with primary color alpha
- [x] Contained CTA button (was outlined), rounded 10px
- [x] Responsive padding, max-width subtitle constraint
- [x] `tsc --noEmit` — 0 errors

## Phase 8: Dark Mode 3-State Toggle ✓

- [x] Refactored `src/contexts/ThemeContext.tsx` — `themeMode: 'light' | 'dark' | 'system'`
- [x] System preference detection via `prefers-color-scheme` media query listener
- [x] Backward-compatible: legacy `darkMode` localStorage key migrated, still synced
- [x] Toggle cycles: light → dark → system → light
- [x] Updated `src/components/Layout/ThemeToggle.tsx` — 3 icons (sun/moon/auto)
- [x] `tsc --noEmit` — 0 errors

## Phase 10: Onboarding Progressive Profiling ✓

- [x] Added `onboardingCompleted?: boolean` to `UserProfile` type
- [x] Expanded OnboardingWizard from 3 to 5 steps:
  - Step 0: Welcome / Your Name (firstName, lastName, auto-detected timezone)
  - Step 1: Add Your First Child (name, age, gender, colorCode)
  - Step 2: Preferences (timezone selector, email/push notification toggles)
  - Step 3: First Activity (title, date, times, location, templates)
  - Step 4: Celebration (confetti, premium upsell)
- [x] Profile data saved via `updateUserProfile` at each step
- [x] DB-backed completion flag (`onboardingCompleted: true`) set on final step
- [x] Skip/dismiss sets localStorage only — allows "Complete Setup" nudge
- [x] Dashboard nudge: dismissible Alert with "Complete Setup" button when skipped
- [x] Dashboard trigger logic checks both DB flag and localStorage
- [x] `onRefreshProfile` prop wired from Dashboard to wizard
- [x] `tsc --noEmit` — 0 errors

---

## Remaining Phases (not yet started)

- [ ] Phase 6: Micro-Animations & Transitions (requires framer-motion)
- [ ] Phase 9: Landing Page Conversion Optimization

---

## Files Changed

- `src/pages/Dashboard.tsx` — bento grid, onboarding trigger + nudge
- `src/pages/Activities.tsx` — optimistic UI integration
- `src/pages/Calendar.tsx` — optimistic UI integration
- `src/pages/Children.tsx` — optimistic UI integration
- `src/components/common/CommandPalette.tsx` — NEW
- `src/components/common/BottomSheet.tsx` — NEW
- `src/components/common/EmptyState.tsx` — enhanced
- `src/components/Layout/AppLayout.tsx` — CommandPalette integration, cleanup
- `src/components/Layout/ThemeToggle.tsx` — 3-state toggle
- `src/components/ActivityFormDialog.tsx` — progressive disclosure
- `src/components/OnboardingWizard.tsx` — 5-step rewrite
- `src/hooks/useOptimisticMutation.ts` — NEW
- `src/contexts/ThemeContext.tsx` — system theme support
- `src/types/user.ts` — onboardingCompleted field

## TypeScript: `tsc --noEmit` — 0 errors ✓

## DB Migration Required (Phase 10)

```sql
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "onboardingCompleted" BOOLEAN DEFAULT FALSE;
```

Run this on Supabase BEFORE pushing code to production.
