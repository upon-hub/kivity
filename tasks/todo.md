# Top 10 GUI Enhancements — Implementation Plan

## Status: IN PROGRESS

### Batch 1 — Credibility + Wording (zero-risk)
- [ ] #1 Terms.tsx: "after-school activity scheduler" → "co-parenting family activity platform"
- [ ] #1 Landing.tsx: Remove fake testimonials (Jessica M., David K., Anna T.) → 3-step "How it works" visual
- [ ] #1 Landing.tsx: Stats bar — replace "$4.99 NZD" + "14 Days Ahead" with value statements
- [ ] #1 Landing.tsx: Trust section — reframe defensive language
- [ ] #1 About.tsx: Replace unverified stats (1,000+ families, 5 hours/week, 4.9★, 95%) with honest messaging
- [ ] #1 About.tsx: Team section — replace 🚀 emoji card with authentic copy
- [ ] #3 CoParentInvitations.tsx: Fix "co-partner" → "co-parent" typo (step 3 success message)
- [ ] #3 CoParentInvitations.tsx: Add mechanism explanation below email input in Step 2
- [ ] #3 CoParentManagement.tsx: Rename pending tabs to "Awaiting Your Reply" / "Waiting on Them"
- [ ] #3 CoParentList.tsx: Add post-acceptance clarification on connection card
- [ ] #3 CoParentList.tsx: Redesign card with child color-coded initials + relative timestamps
- [ ] #3 Empty state: "No co-parents yet. Invite the other parent to start sharing..."

### Batch 2 — Calendar UX
- [ ] #2 Calendar.tsx: Add FAB fixed bottom-right
- [ ] #2 Calendar.tsx: Split toolbar into 2 tiers
- [ ] #2 Calendar.tsx: Replace gradient on ToggleButton selected with solid primary
- [ ] #6 Calendar.tsx + CalendarView.tsx: Show WarningAmberIcon on conflicting events in all views
- [ ] #6 Wrap conflicting cards in Tooltip naming the conflicting activity
- [ ] #6 Add role="img" aria-label="Schedule conflict" to warning icons
- [ ] #6 Add aria-label="Add activity" to all quick-add icon buttons
- [ ] #9 CalendarView.tsx: Activity card title 0.7rem → 0.8rem minimum
- [ ] #9 CalendarView.tsx: Child name chip 0.65rem → 0.75rem
- [ ] #9 Calendar.tsx: Time period chips 0.8rem → 0.875rem
- [ ] #9 Calendar.tsx: Mobile card minHeight 35px → 44px
- [ ] #9 Standardise font-weight 600 on activity title across all views

### Batch 3 — Dashboard Polish
- [ ] #4 Dashboard.tsx: Replace emoji section headers with MUI icons
- [ ] #4 Dashboard.tsx: Standardise all card hover to translateY(-2px)
- [ ] #4 WeekInsightsWidget.tsx: Remove return null; always render with CTA
- [ ] #4 Dashboard.tsx: Stat card layout → Stack direction="column" spacing={0.5}
- [ ] #4 Dashboard.tsx: Message preview — add noWrap + Tooltip
- [ ] #4 Standardise card radius to 12px across all main cards
- [ ] #4 Replace full-page CircularProgress with per-section Skeleton rows

### Batch 4 — Feature Additions
- [ ] #7 Activities.tsx: Add filter chip row (All/This Week/This Month/Upcoming/Past)
- [ ] #7 Activities.tsx: Filter logic in filteredActivities useMemo
- [ ] #7 Activities.tsx: Empty state with FilterListIcon, "No activities match your filters", "Clear Filters" CTA
- [ ] #8 Dashboard.tsx: Wrap CoParent tile with Badge showing pendingInvites count
- [ ] #8 Dashboard.tsx: Tile subtitle shows pending count or active count
- [ ] #8 After accept: Snackbar mentions child name

### Batch 5 — Admin Improvements
- [ ] #5 AdminLayout.tsx: "A" → user?.email?.charAt(0)?.toUpperCase() || 'A'
- [ ] #5 UserManagement.tsx: Add premium revoke confirmation Dialog
- [ ] #5 UserManagement.tsx: TableSortLabel on Email/Created/Premium columns
- [ ] #5 PaymentManagement.tsx: Date range filter (Start/End DatePicker)
- [ ] #5 UserManagement.tsx + PaymentManagement.tsx: Export CSV button
- [ ] #5 Both tables: Empty filter state row
- [ ] #5 AdminDashboard.tsx: Trend indicators ▲/▼ on stat values
- [ ] #10 UserManagement.tsx: Responsive table wrapper + swipe hint
- [ ] #10 UserManagement.tsx: Card view on xs, hide table on xs
- [ ] #10 PaymentManagement.tsx: Responsive table + card view on xs

### Verification
- [ ] npx tsc --noEmit — zero errors
- [ ] git commit + push → master
