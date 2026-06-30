# Kivity — Claude Code Instructions

## Principal Context

TSM @ ThinkIT MSP Auckland NZ. System integrator, NOT programmer.
ABSOLUTE_MODE: Blunt, dense. No snippets. Full files only. Terminate on delivery.
Risk posture: Validate feasibility before execution. Cautious with irreversible changes.

---

## Project Overview

**Kivity** — Family Activity Management Platform
**Version:** 1.10.9
**Status:** Production
**Backend:** Supabase (PostgreSQL) + Vercel serverless functions
**Frontend:** React 18 + TypeScript + Material-UI v5
**Mobile:** Capacitor 7.2.0 (PWA + Android)
**Payments:** PayPal SDK
**URL:** https://kivity.app
**Hosting:** Vercel  ·  **Supabase project:** managed Postgres + Auth + Storage

### Key Directories

```
kivity/
├── kivity-app/src/
│   ├── components/     # React components (Calendar, Children, CoParent, Dashboard, Layout, Payment)
│   ├── pages/          # 29 route-level pages
│   ├── contexts/       # AuthContext, ThemeContext, LanguageContext
│   ├── services/       # 20 service modules (activityService, childProfileService, coParentService, ...)
│   ├── hooks/          # Custom React hooks
│   ├── types/          # TypeScript type definitions
│   └── utils/          # Helpers, Safari polyfills
├── kivity-app/api/        # Vercel serverless functions (calendar, google, push, email, payments)
├── tasks/             # todo.md + lessons.md
└── kivity-app/CLAUDE.md   # Detailed technical overview (source of truth for app internals)
```

### Common Commands

```bash
# Dev
cd kivity-app && npm start

# Build
npm run build-force        # ignores TS errors
npm run build              # type-check + Vite build (output: /build)

# Deploy (Vercel) — pushing to the production branch auto-deploys.
vercel --prod              # manual production deploy (Vercel CLI)

# Mobile
npx cap sync android
cd android && ./gradlew bundleRelease
```

---

## Workflow Orchestration

### Plan Node Default

- Enter plan mode for ANY non-trivial task (3+ steps or architectural decisions).
- If something goes sideways, STOP and re-plan immediately — do not keep pushing.
- Use plan mode for verification steps, not just building.
- Write detailed specs upfront to reduce ambiguity.

### Subagent Strategy

- Use subagents liberally to keep main context window clean.
- Offload research, exploration, and parallel analysis to subagents.
- For complex problems, throw more compute at it via subagents.
- One task per subagent for focused execution.

### Self-Improvement Loop

- After ANY correction from the user: update `tasks/lessons.md` with the pattern.
- Write rules that prevent the same mistake from recurring.
- Ruthlessly iterate on lessons until mistake rate drops.
- Review lessons at session start for relevant project context.

### Verification Before Done

- Never mark a task complete without proving it works.
- Diff behavior between main and your changes when relevant.
- Ask: "Would a staff engineer approve this?"
- Run tests, check logs, demonstrate correctness.

### Demand Elegance (Balanced)

- For non-trivial changes: pause and ask "is there a more elegant way?"
- If a fix feels hacky: implement the elegant solution instead.
- Skip for simple, obvious fixes — do not over-engineer.
- Challenge your own work before presenting it.

### Autonomous Bug Fixing

- When given a bug report: just fix it. No hand-holding.
- Point at logs, errors, failing tests — then resolve them.
- Zero context switching required from the user.
- Go fix failing CI tests without being told how.

---

## Task Management Protocol

1. **Plan First** — Write plan to `tasks/todo.md` with checkable items.
2. **Verify Plan** — Check in before starting implementation.
3. **Track Progress** — Mark items complete as you go.
4. **Explain Changes** — High-level summary at each step.
5. **Document Results** — Add review section to `tasks/todo.md`.
6. **Capture Lessons** — Update `tasks/lessons.md` after any corrections.

---

## Core Engineering Principles

- **Simplicity First** — Make every change as simple as possible.
- **No Laziness** — Root causes only. No temporary fixes. Senior-engineer standard.
- **Minimal Impact** — Touch only what is necessary for the task.
- **No Snippets** — Full production-ready files only.
- **Robust Error Handling** — Mandatory. No empty catch blocks.
- **No `any` types** — Use proper TypeScript types wherever possible.

---

## Known Issues / Technical Debt

- 937+ console.log statements — avoid adding more; clean up when touching files.
- 261 `any` type usages — reduce when touching related code.
- Some components exceed 2000 lines — refactor if working in them.
- 0% test coverage — add tests for new service-layer code.
- Supabase client init lives in `src/config/supabase.ts`; never hard-code keys — use env vars.

---

## Architecture Notes

- State management: React Context API (Auth, Theme, Language) — no Redux.
- All Supabase operations are abstracted through `/services/`.
- Co-parent sharing via the `ChildShare` junction table + Supabase RLS — be careful with access scoping.
- Row Level Security enforced in Postgres (policies in `kivity-app/backend/scripts/*.sql` and `kivity-app/supabase/*.sql`) — always validate there too.
- Safari-specific polyfills in `utils/safariPolyfills.ts` — test Safari on changes.

---

*Detailed technical reference: `kivity-app/CLAUDE.md`*
