# Lessons Learned

## Deployment Workflow
- **NEVER suggest `npm run dev` for verification.** The Kivity app deploys to cloud via GitHub push, not local dev server.
- Verification flow: `npx tsc --noEmit` → `git commit` → `git push origin` → user tests on deployed site (kivity.app).
- Always commit and push changes to GitHub after code edits. The user tests on the live cloud deployment.

## Supabase Schema
- The `ChildProfile` table does NOT have a `color` column — only `colorCode`. The `color` field is derived on read by `docToChild()`. Never include `color` in insert/update payloads. Both `createChildProfile` and `updateChildProfile` now strip `color` defensively.

## useDashboardData Loop Pattern
- Never put `data.someStateField` inside a `useCallback` deps array when that field is only ever *written* (not read) inside the callback. Writing it changes the dep → new callback → useEffect fires → infinite loop.
- Fix: remove state-only-written deps. Use `useRef` if you need a mutable flag inside a callback without triggering re-creation.

## AuthContext Double-Init Anti-Pattern
- Do NOT call `loadUserProfile` in both `initializeAuth` (getSession path) AND `onAuthStateChange` listener. Supabase fires `INITIAL_SESSION` when `onAuthStateChange` is registered, which overlaps with `getSession()` resolving — causing two concurrent profile loads and race-condition state updates.
- Fix: Remove `initializeAuth` entirely. Rely solely on `onAuthStateChange` (Supabase v2 handles OAuth code exchange automatically via `detectSessionInUrl: true`). Use try-finally to guarantee `loading: false` is always cleared.
