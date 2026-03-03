# Lessons Learned

## Deployment Workflow
- **NEVER suggest `npm run dev` for verification.** The Kivity app deploys to cloud via GitHub push, not local dev server.
- Verification flow: `npx tsc --noEmit` → `git commit` → `git push origin` → user tests on deployed site (kivity.app).
- Always commit and push changes to GitHub after code edits. The user tests on the live cloud deployment.

## Supabase Schema
- The `ChildProfile` table does NOT have a `color` column — only `colorCode`. The `color` field is derived on read by `docToChild()`. Never include `color` in insert/update payloads.
