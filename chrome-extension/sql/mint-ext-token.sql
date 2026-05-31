-- Mint a browser-extension access token ('ext') for a specific Kivity user.
-- Prereq: run kivity-app/supabase/access_tokens.sql first (creates the table).
--
-- 1) Find the user id by email:
--      SELECT id, email FROM auth.users WHERE email = 'parent@example.com';
--
-- 2) Mint the token (replace the UUID below), then paste the returned value into the
--    extension's Settings page.

INSERT INTO access_tokens (token, user_id, kind, label)
VALUES (
  encode(gen_random_bytes(24), 'hex'),
  'PUT-USER-UUID-HERE'::uuid,
  'ext',
  'chrome-extension'
)
RETURNING token;

-- An 'ext' token can READ the agenda and CREATE activities. Revoke with:
--   UPDATE access_tokens SET revoked = true WHERE token = '...';
--
-- Alternatively, mint from the app while signed in:
--   POST /api/calendar/link  with body { "kind": "ext" }  ->  returns { token }
