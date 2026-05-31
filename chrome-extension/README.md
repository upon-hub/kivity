# Kivity Chrome Extension

A lightweight Manifest V3 extension — **no build step, no bundler, vanilla JS** — that puts
Kivity in the browser toolbar:

- **See your agenda** — the popup lists the next two weeks of activities (yours + everything
  a co-parent shared), colour-coded by child.
- **Quick add** — a small form in the popup creates an activity straight into Kivity.
- **Capture from any page** — select text on a school newsletter, an email, a club schedule,
  then right-click → **Add to Kivity**. A small window opens prefilled with the selection.

This is the lightweight "write-back" path: it gets activities from the web/email **into**
Kivity (which then syncs to everyone's calendar feed and AI assistant). It does not require a
login flow — it authenticates with a single secret `ext` token, the same model as the
calendar feed.

## Install (developer / unpacked)

1. Open `chrome://extensions`.
2. Toggle **Developer mode** (top right).
3. Click **Load unpacked** and select this `chrome-extension/` folder.
4. Click the Kivity icon → it will prompt you to open **Settings**.

## Connect it

1. Make sure the `access_tokens` table exists in Supabase
   (`kivity-app/supabase/access_tokens.sql`).
2. Mint an **ext** token — run [`sql/mint-ext-token.sql`](sql/mint-ext-token.sql) in Supabase
   (returns a token), or from the app `POST /api/calendar/link` with body `{ "kind": "ext" }`.
3. In the extension **Settings**, leave the server URL as `https://kivity.app` (unless you
   self-host), paste the token, and click **Save & test connection**.

## Endpoints it uses

| Call | Endpoint | Auth |
|------|----------|------|
| Read agenda | `GET /api/calendar/agenda?token=…&days=14` | `ext` or `ics` token |
| Add activity | `POST /api/calendar/quick-add` (`X-Kivity-Token` header) | `ext` or `mcp` token |

Both endpoints send open CORS headers because the credential is a bearer token, not a cookie.

## Self-hosting note

`manifest.json` lists `host_permissions: ["https://kivity.app/*"]`. If you point the extension
at a different server URL in Settings, add that origin to `host_permissions` and reload the
extension, otherwise Chrome blocks the request.

## Security

- The token is stored in `chrome.storage.sync`. Treat it like a password.
- Revoke any time: `UPDATE access_tokens SET revoked = true WHERE token = '…';`
- An `ext` token can read your schedule and add activities; it cannot delete data or read
  other families.
