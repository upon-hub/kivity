# Lessons Learned

## Deployment Workflow
- **NEVER suggest `npm run dev` for verification.** The Kivity app deploys to cloud via GitHub push, not local dev server.
- Verification flow: `npx tsc --noEmit` → `git commit` → `git push origin` → user tests on deployed site (kivity.app).
- Always commit and push changes to GitHub after code edits. The user tests on the live cloud deployment.

## Supabase Schema — ChildProfile actual columns
Actual columns: `id, parentId, name, age, school, colorCode, interests, createdAt, updatedAt`
NOT columns (will cause insert/update failure): `gender`, `grade`, `notes`, `color`
- `color` is derived from `colorCode` on read by `docToChild()` — never in DB
- `gender`, `grade`, `notes` were in the TypeScript Child type but not in the Prisma schema / DB
- Both `createChildProfile` and `updateChildProfile` now whitelist only valid DB columns
- RULE: When adding fields to the Child type, check schema.prisma first. If not in the model, don't insert it.

## useDashboardData Loop Pattern
- Never put `data.someStateField` inside a `useCallback` deps array when that field is only ever *written* (not read) inside the callback. Writing it changes the dep → new callback → useEffect fires → infinite loop.
- Fix: remove state-only-written deps. Use `useRef` if you need a mutable flag inside a callback without triggering re-creation.

## TypeScript: Interface Extending Partial — Null Override Conflict
- If `UpdateFooData extends Partial<Omit<Foo, 'id'>>` and `Foo['field']` is `string | undefined`, you CANNOT redeclare `field?: string | null` in the child interface — TS rejects `null` as not assignable to the base `string | undefined`.
- Fix: Omit the conflicting fields from the base before redeclaring: `extends Partial<Omit<Foo, 'id' | 'field'>> { field?: string | null; }`

## FullCalendar Event ID — Use extendedProps for Source ID
- Recurring events get synthetic IDs like `activityId_0`, `activityId_1`. Using `event.id.split('-')[0]` to recover the original ID is fragile (breaks when UUIDs contain hyphens, wrong separator).
- Fix: Always store `originalId: activity.id` in `extendedProps` when building CalendarEvent objects, and read it back as `event.extendedProps.originalId`. Provide `event.id.split('_')[0]` only as a fallback.

## Subagent Parameter Mismatch
- When a subagent adds a parameter to function *call sites* but forgets to update the *function signature*, TS will silently pass the extra arg at runtime (JS ignores extra args) but `tsc --noEmit` will not error if the function was declared before the call sites in the same file. Always run `npx tsc --noEmit` after every subagent batch to catch signature drift.

## Activity / Service Layer — Schema Drift Pattern
- When `CreateXData` types spread directly into Supabase `.insert()`, any field not in the DB schema causes 42703 ("column does not exist"). Because Supabase errors are plain objects (not `instanceof Error`), the catch block shows "Unknown error" — misleading.
- Fix: always build an explicit whitelist payload in the service layer (`toDbPayload()`), never spread the full DTO. Throw `new Error(error.message)` so callers get real messages.
- `color` vs `colorCode`: frontend DTOs may use `color`, DB column is `colorCode`. Map explicitly in `toDbPayload()`.
- `updatedAt NOT NULL` with no DEFAULT: Prisma sets it via client; PostgREST (Supabase JS) does not. Add a `BEFORE INSERT OR UPDATE` trigger (`set_updated_at()`) to all tables with `updatedAt` so PostgREST inserts always satisfy the constraint.
- `id TEXT NOT NULL` with no DEFAULT: same pattern. Prisma generates the UUID; PostgREST does not. All service `.insert()` calls must provide `id: crypto.randomUUID()` explicitly. Never spread a DTO that might not include `id`.
- Tables in `schema.prisma` but NOT in `migration.sql` (Task, Chore, GroceryList, GroceryItem): likely created via `prisma db push`. If `apply-rls-complete.sql` succeeded against them, they exist.

## Supabase API Keys — New UI (2025+)
- Supabase updated their API keys UI. The old "Settings → API" path now shows **new-style keys** with different names:
  - Old `anon` key → now called **"Publishable key"** (`sb_publishable_...`)
  - Old `service_role` key → now called **"Secret key"** (`sb_secret_...`)
- Navigation: **Project → Project Settings (gear icon top-right or sidebar) → API Keys** (NOT "Settings → API")
- The secret key has a reveal button — click it to expose the full value
- The env var name in Vercel stays the same: `REACT_APP_SUPABASE_SERVICE_KEY`
- Supabase JS client accepts both old (`eyJ...`) and new (`sb_secret_...`) key formats

## Supabase OAuth — Never Override flowType to 'implicit'
- Supabase JS v2 auth server returns `?code=` (PKCE-style) regardless of `flowType` setting. If client is set to `implicit`, it expects `#access_token=` hash, never processes the code, `onAuthStateChange` never fires `SIGNED_IN`, and the user loops back to login.
- Fix: plain `createClient(url, key)` — defaults to PKCE + `detectSessionInUrl: true`. Never set `flowType: 'implicit'`.
- Corollary: `getCallbackUrl()` must use `window.location.origin` directly — do NOT strip `www.`. PKCE verifier is keyed to origin; origin mismatch = exchange failure.
- Both `https://kivity.app/auth/callback` AND `https://www.kivity.app/auth/callback` must be in Supabase Additional Redirect URLs.

## Android Keystore Passwords — Avoid @ in passwords for bundletool
- `bundletool` (used by AGP `signReleaseBundle` task) fails with "keystore password was incorrect" if the keystore password contains `@`, even when `keytool -list` with the same password succeeds.
- `!` alone is fine. `@` is the confirmed failure character. Likely `$` and other shell-interpreted chars are also risky.
- Fix: Avoid `@` in Android release/upload keystore passwords. Alphanumeric + `!` is safe.
- JKS vs PKCS12: bundletool also fails on PKCS12 keystores generated by JDK 21 defaults. Use `-storetype JKS` when generating new upload keystores for Android AGP builds.
- Play Console key lock: Once any AAB is uploaded (even to Internal Testing), Play Console permanently locks the app to that signing key's SHA1. You cannot switch keys without requesting a key upgrade via Play Console support.

## Windows EPERM on Write/Edit in C:\kivity — ACL, not file lock
- Symptom: Write/Edit tools fail with `EPERM: operation not permitted, rename ...tmp -> file`, `git pull` fails with `unable to unlink ... Invalid argument`, `rm` fails with Permission denied — but only on SOME files.
- Root cause: files created by an elevated process are owned by `BUILTIN\Administrators` with `BUILTIN\Users:(RX)` only — the user account has no write ACE. Diagnose with `icacls <file>` and `(Get-Acl <file>).Owner`; compare a writable file (has explicit `AzureAD\LawrenceWang:(F)`).
- Fix (elevated PowerShell): `icacls C:\kivity /grant "AzureAD\LawrenceWang:(OI)(CI)F" /T /C /Q` — fixed 2026-07-20 (198k files).
- RULE: On Windows EPERM/unlink errors, check ACL ownership FIRST before assuming AV/editor file locks.

## api/ Is Not Type-Checked by npm run build
- `tsconfig.json` includes only `src/` — `npm run build` and `npx tsc --noEmit` never compile `kivity-app/api/**`. A comment containing `*/5 * * * *` inside a block comment kept `api/push/cron.ts` unparseable for months without detection.
- RULE: after touching api files, also run:
  `npx tsc --noEmit --skipLibCheck --esModuleInterop --strict --target es2020 --module commonjs --moduleResolution node api/_lib/*.ts api/calendar/*.ts api/google/*.ts api/push/*.ts api/email/*.ts`
- api/_lib tests (ics.test.ts, google.test.ts) are framework-free scripts, NOT vitest suites — compile with tsc to a temp dir and run with node (instructions in each file's header). Do not add them to vitest include.
- Never write `*/N * * * *` cron syntax inside a block comment.

## AuthContext Double-Init Anti-Pattern
- Do NOT call `loadUserProfile` in both `initializeAuth` (getSession path) AND `onAuthStateChange` listener. Supabase fires `INITIAL_SESSION` when `onAuthStateChange` is registered, which overlaps with `getSession()` resolving — causing two concurrent profile loads and race-condition state updates.
- Fix: Remove `initializeAuth` entirely. Rely solely on `onAuthStateChange` (Supabase v2 handles OAuth code exchange automatically via `detectSessionInUrl: true`). Use try-finally to guarantee `loading: false` is always cleared.
