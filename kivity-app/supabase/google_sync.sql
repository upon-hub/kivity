-- Google Calendar two-way sync — connection + event-link tables.
-- Accessed ONLY by the server (service role); RLS is enabled with no public policies,
-- so anon/authenticated clients cannot read tokens. The frontend reads status through
-- the authenticated /api/google/status endpoint instead.
--
-- Run ONCE in Supabase -> SQL Editor (after access_tokens.sql).

CREATE TABLE IF NOT EXISTS google_connections (
  user_id         uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email           text,
  refresh_token   text NOT NULL,
  access_token    text,
  token_expiry    timestamptz,
  calendar_id     text,                 -- the dedicated "Kivity" calendar in the user's Google account
  channel_id      text,                 -- events.watch push channel id
  resource_id     text,                 -- events.watch resource id (needed to stop the channel)
  channel_expiry  timestamptz,
  sync_token      text,                 -- incremental events.list sync token
  timezone        text NOT NULL DEFAULT 'Pacific/Auckland',
  inbound_enabled boolean NOT NULL DEFAULT true,   -- pull Google edits back into Kivity
  last_sync_at    timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

-- Maps a Kivity activity to its mirrored Google event, with a content signature used to
-- suppress sync echoes (don't re-import an event we just wrote).
CREATE TABLE IF NOT EXISTS google_event_links (
  activity_id     text PRIMARY KEY,
  user_id         uuid NOT NULL,
  google_event_id text NOT NULL,
  signature       text,                 -- hash of the activity content last synced
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS google_event_links_user_idx ON google_event_links (user_id);
CREATE INDEX IF NOT EXISTS google_event_links_gid_idx  ON google_event_links (user_id, google_event_id);
CREATE INDEX IF NOT EXISTS google_connections_channel_idx ON google_connections (channel_id);

ALTER TABLE google_connections  ENABLE ROW LEVEL SECURITY;
ALTER TABLE google_event_links  ENABLE ROW LEVEL SECURITY;
-- No policies: only the service role (server) may touch these. Service role bypasses RLS.
