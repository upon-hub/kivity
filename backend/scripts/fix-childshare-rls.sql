-- fix-childshare-rls.sql
-- Run manually in Supabase SQL Editor.
-- NOTE: auth.uid() returns uuid; all ID columns are TEXT → must cast auth.uid()::text

-- 1. Ensure ChildShare table exists
CREATE TABLE IF NOT EXISTS "ChildShare" (
  id          TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "childId"   TEXT NOT NULL REFERENCES "ChildProfile"(id) ON DELETE CASCADE,
  "userId"    TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
  UNIQUE ("childId", "userId")
);

-- 1b. Ensure the default is set (handles case where table already existed without it)
ALTER TABLE "ChildShare" ALTER COLUMN id SET DEFAULT gen_random_uuid()::text;

-- 2. Enable RLS on ChildShare
ALTER TABLE "ChildShare" ENABLE ROW LEVEL SECURITY;

-- 3. Co-parent can read their own ChildShare entries
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename  = 'ChildShare'
      AND policyname = 'childshare_user_select'
  ) THEN
    CREATE POLICY "childshare_user_select"
      ON "ChildShare" FOR SELECT
      USING ("userId" = auth.uid()::text);
  END IF;
END $$;

-- 4. Patch ChildProfile RLS to allow co-parent reads via ChildShare.
DROP POLICY IF EXISTS "childprofile_owner_select"           ON "ChildProfile";
DROP POLICY IF EXISTS "childprofile_select_own"             ON "ChildProfile";
DROP POLICY IF EXISTS "Users can view their own children"   ON "ChildProfile";
DROP POLICY IF EXISTS "Enable read access for own children" ON "ChildProfile";

CREATE POLICY "childprofile_owner_or_shared_select"
  ON "ChildProfile" FOR SELECT
  USING (
    "parentId" = auth.uid()::text
    OR EXISTS (
      SELECT 1 FROM "ChildShare"
      WHERE "ChildShare"."childId" = "ChildProfile".id
        AND "ChildShare"."userId"  = auth.uid()::text
    )
  );

-- 5. Backfill ChildShare from all accepted invitations
INSERT INTO "ChildShare" ("id", "childId", "userId")
SELECT gen_random_uuid()::text, ci."childId", ci."recipientId"
FROM   "CoParentInvitation" ci
WHERE  ci.status = 'accepted'
  AND  ci."recipientId" IS NOT NULL
  AND  ci."childId"     IS NOT NULL
ON CONFLICT ("childId", "userId") DO NOTHING;
