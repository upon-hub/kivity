# Kivity MCP Server

Gives a parent's **own AI assistant** (Claude Desktop, or any MCP client) access to the
family's **shared** Kivity schedule — including activities a co-parent shared — which the
assistant could never see on its own. This is the product's value position made concrete:
Kivity is the shared source of truth; the assistant is just one of several front-ends that
read and write it.

## Tools exposed

| Tool | What it does |
|------|--------------|
| `list_children` | Children the user can see (own + co-parent-shared). |
| `list_activities` | Activities in a date range (default next 14 days), optional child filter. |
| `whats_next` | The next N upcoming activities. |
| `find_conflicts` | Same-day overlapping activities (double-booking detection across households). |
| `create_activity` | Add an activity (shared with co-parents by default). |

Every call is scoped to the single user behind `KIVITY_API_TOKEN`. The server uses the
Supabase **service role** key but re-implements Kivity's row-level rules in code, so it
only ever returns/writes that user's own and co-parent-shared rows.

## Prerequisites

1. The `access_tokens` table exists in your Supabase project. Run once in Supabase → SQL
   Editor: [`kivity-app/supabase/access_tokens.sql`](../kivity-app/supabase/access_tokens.sql).
2. An `mcp` token for the user. Either:
   - Run [`sql/mint-mcp-token.sql`](sql/mint-mcp-token.sql) in Supabase, or
   - From the app: `POST /api/calendar/link` with body `{ "kind": "mcp" }` (returns `token`).

## Setup

```bash
cd mcp-server
npm install
npm run build
cp .env.example .env     # then edit .env with your three values
```

Required env (see `.env.example`):

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `KIVITY_API_TOKEN`  (kind `mcp`)

Smoke test (should print "running on stdio", then Ctrl-C):

```bash
node --env-file=.env dist/index.js
```

## Use with Claude Desktop

Add to `claude_desktop_config.json` (macOS:
`~/Library/Application Support/Claude/claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "kivity": {
      "command": "node",
      "args": ["/absolute/path/to/kivity/mcp-server/dist/index.js"],
      "env": {
        "SUPABASE_URL": "https://YOUR-PROJECT.supabase.co",
        "SUPABASE_SERVICE_ROLE_KEY": "YOUR-SERVICE-ROLE-KEY",
        "KIVITY_API_TOKEN": "YOUR-MCP-TOKEN"
      }
    }
  }
}
```

Restart Claude Desktop, then ask: *"What's on the family schedule this week?"* or
*"Add swimming for Emma on Saturday at 9am."*

## Docker

```bash
docker build -t kivity-mcp .
docker run --rm -i --env-file .env kivity-mcp     # -i keeps stdio open
```

Point an MCP client's command at `docker run --rm -i --env-file /path/.env kivity-mcp`.

## Remote hosting (VPS / Ubuntu / Azure)

The stdio transport is launched on demand by the local AI client, so for a single user you
do **not** need an always-on server. Host it remotely only when you want a shared HTTP
endpoint — in that case put this process behind an MCP-aware HTTP/SSE gateway and a
reverse proxy (Caddy/Nginx) with TLS, and use the provided
[`deploy/kivity-mcp.service`](deploy/kivity-mcp.service) systemd unit. Treat
`SUPABASE_SERVICE_ROLE_KEY` as a server-only secret; never ship it to a browser.

## Security notes

- One token = one user's family view. Revoke with
  `UPDATE access_tokens SET revoked = true WHERE token = '...';`.
- The service role key bypasses RLS — keep it only on the machine running this server.
- `create_activity` writes to the live database. The tool description tells the assistant
  to confirm details with the user first.
