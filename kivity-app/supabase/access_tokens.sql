-- Access tokens for protocol-native integrations (calendar ICS feed + MCP/AI assistant).
-- Each token maps a long random secret to a Kivity user. Service role reads/writes it;
-- the token itself is the bearer credential embedded in a feed URL or an MCP config.
--
-- Run this ONCE in Supabase -> SQL Editor.

CREATE TABLE IF NOT EXISTS access_tokens (
  token        text PRIMARY KEY,
  user_id      uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind         text NOT NULL DEFAULT 'ics',          -- 'ics' (calendar feed) | 'mcp' (AI assistant)
  label        text,                                  -- optional human label, e.g. device name
  revoked      boolean NOT NULL DEFAULT false,
  created_at   timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz
);

CREATE INDEX IF NOT EXISTS access_tokens_user_id_idx ON access_tokens (user_id);
CREATE INDEX IF NOT EXISTS access_tokens_kind_idx     ON access_tokens (user_id, kind, revoked);

ALTER TABLE access_tokens ENABLE ROW LEVEL SECURITY;

-- A signed-in user may see/revoke their own tokens from the app.
CREATE POLICY "Users manage own access tokens"
  ON access_tokens
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Service role (SUPABASE_SERVICE_ROLE_KEY) bypasses RLS by default.
-- The calendar feed endpoint and the MCP server use the service role to resolve a
-- token -> user_id and then read that user's activities (own + co-parent-shared).
