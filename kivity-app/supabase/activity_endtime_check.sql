-- Enforce that endTime is after startTime when both are present.
-- Run once in Supabase SQL editor.
ALTER TABLE "Activity"
  ADD CONSTRAINT activity_endtime_after_starttime
  CHECK (
    "endTime" IS NULL
    OR "startTime" IS NULL
    OR "endTime" > "startTime"
  );
