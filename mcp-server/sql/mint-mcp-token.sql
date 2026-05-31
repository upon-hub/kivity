-- Mint an MCP access token for a specific Kivity user.
-- Prereq: run kivity-app/supabase/access_tokens.sql first (creates the table).
--
-- 1) Find the user id by email:
--      SELECT id, email FROM auth.users WHERE email = 'parent@example.com';
--
-- 2) Mint a token (replace the UUID below with that id). pgcrypto's gen_random_bytes
--    is available on Supabase by default.

INSERT INTO access_tokens (token, user_id, kind, label)
VALUES (
  encode(gen_random_bytes(24), 'hex'),   -- 48-char hex secret
  'PUT-USER-UUID-HERE'::uuid,
  'mcp',
  'personal-ai-assistant'
)
RETURNING token;

-- Copy the returned token into the MCP server's KIVITY_API_TOKEN env var.
-- To revoke later:  UPDATE access_tokens SET revoked = true WHERE token = '...';
