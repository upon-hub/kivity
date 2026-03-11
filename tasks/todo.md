# Top 10 GUI Enhancements + Google OAuth Fix

## Status: DEPLOYED — commit 36a550e (push → master 2026-03-10)
## OAuth v3 Fix — commit 5bf428b (push → master 2026-03-10)

### All 10 GUI Enhancements ✓
- [x] #1 Terms.tsx: "co-parenting family activity platform"
- [x] #1 Landing.tsx: 3-step flow replacing fake testimonials; honest stats bar; reframed trust section
- [x] #1 About.tsx: honest stats, authentic team copy, corrected subheading
- [x] #3 CoParent: "co-partner" typo fixed, tabs renamed Awaiting/Waiting, mechanism text added
- [x] #3 CoParentList: colour-coded child avatar chips, relative timestamps, clarification text
- [x] #2 Calendar: FAB bottom-right, 2-tier toolbar, solid primary toggle (no gradient)
- [x] #6 Calendar: WarningAmberIcon on ALL conflict views + Tooltip + aria labels
- [x] #9 Calendar: font ≥0.8rem, touch targets ≥44px, weight 600
- [x] #4 Dashboard: emoji → MUI icons, skeleton loading rows, WeekInsights always renders
- [x] #4 Dashboard: message preview Tooltip, standardised hover translateY, borderRadius 12px
- [x] #7 Activities: filter chips (All/Week/Month/Upcoming/Past) + EmptyState + Clear Filters
- [x] #8 Dashboard: co-parent tile Badge with pending invite count + richer snackbar
- [x] #5 Admin: revoke confirmation dialog, TableSortLabel, CSV export, date range filter
- [x] #5 Admin: empty filter state rows, trend indicators on stat cards
- [x] #10 Admin: mobile card view replacing horizontal-scroll tables

### Google OAuth Fix ✓
- [x] /auth/callback route + AuthCallback.tsx (PKCE-safe handler)
- [x] signInWithGoogle/Apple redirectTo → /auth/callback
- [x] Removed redundant navigate('/dashboard') after OAuth initiation
- [x] OAuth error shown as Alert on Login/Register

## ⚠ REQUIRED MANUAL ACTION — Supabase Dashboard
Go to: Supabase → Project Settings → Auth → URL Configuration → Additional Redirect URLs

Add BOTH of these (one per line):
```
https://kivity.app/auth/callback
http://localhost:3000/auth/callback
```

Without this, Google/Apple OAuth will be blocked by Supabase's redirect URL allowlist.
Google sign-in loop will persist on production until this is done.

## Verification Checklist
- [ ] /terms shows "co-parenting family activity platform"
- [ ] Landing page "How co-parents use Kivity" — 3 steps visible; no single-letter surnames
- [ ] Calendar: FAB visible bottom-right; click → activity dialog opens
- [ ] Calendar: weekly view conflict event shows WarningAmberIcon
- [ ] Activities: filter chips visible below search; "This Week" filters correctly
- [ ] Dashboard: co-parent tile shows red badge when pending invites exist
- [ ] Admin UserManagement: click Email header → sorts; Export CSV button works
- [ ] Admin: user rows show as cards on mobile (375px viewport)
- [ ] NEW USER Google sign-in: → /auth/callback → /dashboard (no loop)
- [ ] Add Supabase redirect URL above then re-test Google sign-in
