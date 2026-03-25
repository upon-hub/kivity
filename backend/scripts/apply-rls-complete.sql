-- =============================================================================
-- Kivity — Complete RLS Policy Script
-- Paste this into the Supabase SQL Editor (kivity-anz project → SQL Editor)
-- Run once. Safe to re-run (all policies are DROP IF EXISTS before CREATE).
-- =============================================================================

-- auth.uid() returns the UUID of the currently authenticated Supabase user.
-- User.id in the DB is set to the Supabase auth UID, so they match directly.

-- ---------------------------------------------------------------------------
-- 1. Enable RLS on all user-data tables
-- ---------------------------------------------------------------------------
ALTER TABLE "User"                ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ChildProfile"        ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ChildShare"          ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Activity"            ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ActivityAssignment"  ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Task"                ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Chore"               ENABLE ROW LEVEL SECURITY;
ALTER TABLE "GroceryList"         ENABLE ROW LEVEL SECURITY;
ALTER TABLE "GroceryItem"         ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Notification"        ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CoParentRelation"    ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CoParentInvitation"  ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Payment"             ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SystemSetting"       ENABLE ROW LEVEL SECURITY;
ALTER TABLE "BackupLog"           ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AdminAuditLog"       ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Referral"            ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- 2. User — own profile only
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "user_select_own"  ON "User";
DROP POLICY IF EXISTS "user_update_own"  ON "User";
DROP POLICY IF EXISTS "user_insert_own"  ON "User";

CREATE POLICY "user_select_own" ON "User"
  FOR SELECT TO authenticated
  USING (id::text = auth.uid()::text);

CREATE POLICY "user_update_own" ON "User"
  FOR UPDATE TO authenticated
  USING (id::text = auth.uid()::text);

-- Allow insert so that profile creation works on first sign-up
CREATE POLICY "user_insert_own" ON "User"
  FOR INSERT TO authenticated
  WITH CHECK (id::text = auth.uid()::text);

-- ---------------------------------------------------------------------------
-- 3. ChildProfile — owner + co-parents via ChildShare
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "child_all_owner"       ON "ChildProfile";
DROP POLICY IF EXISTS "child_select_shared"   ON "ChildProfile";

-- Owner has full access
CREATE POLICY "child_all_owner" ON "ChildProfile"
  FOR ALL TO authenticated
  USING ("parentId"::text = auth.uid()::text)
  WITH CHECK ("parentId"::text = auth.uid()::text);

-- Co-parents can read children shared with them
CREATE POLICY "child_select_shared" ON "ChildProfile"
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM "ChildShare" cs
      WHERE cs."childId" = "ChildProfile".id
        AND cs."userId"::text = auth.uid()::text
    )
  );

-- ---------------------------------------------------------------------------
-- 4. ChildShare — users can see records that involve them
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "childshare_select" ON "ChildShare";
DROP POLICY IF EXISTS "childshare_insert" ON "ChildShare";
DROP POLICY IF EXISTS "childshare_delete" ON "ChildShare";

CREATE POLICY "childshare_select" ON "ChildShare"
  FOR SELECT TO authenticated
  USING (
    "userId"::text = auth.uid()::text
    OR EXISTS (
      SELECT 1 FROM "ChildProfile" cp
      WHERE cp.id = "ChildShare"."childId"
        AND cp."parentId"::text = auth.uid()::text
    )
  );

CREATE POLICY "childshare_insert" ON "ChildShare"
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "ChildProfile" cp
      WHERE cp.id = "ChildShare"."childId"
        AND cp."parentId"::text = auth.uid()::text
    )
  );

CREATE POLICY "childshare_delete" ON "ChildShare"
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM "ChildProfile" cp
      WHERE cp.id = "ChildShare"."childId"
        AND cp."parentId"::text = auth.uid()::text
    )
  );

-- ---------------------------------------------------------------------------
-- 5. Activity — owner + co-parents (shared activities)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "activity_all_owner"     ON "Activity";
DROP POLICY IF EXISTS "activity_select_shared" ON "Activity";

CREATE POLICY "activity_all_owner" ON "Activity"
  FOR ALL TO authenticated
  USING ("parentId"::text = auth.uid()::text)
  WITH CHECK ("parentId"::text = auth.uid()::text);

-- Co-parents can read shared activities for children they have access to
CREATE POLICY "activity_select_shared" ON "Activity"
  FOR SELECT TO authenticated
  USING (
    "isShared" = true
    AND EXISTS (
      SELECT 1 FROM "ChildShare" cs
      WHERE cs."childId" = "Activity"."childId"
        AND cs."userId"::text = auth.uid()::text
    )
  );

-- ---------------------------------------------------------------------------
-- 6. ActivityAssignment — via activity ownership or child share
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "actassign_select" ON "ActivityAssignment";
DROP POLICY IF EXISTS "actassign_write"  ON "ActivityAssignment";

CREATE POLICY "actassign_select" ON "ActivityAssignment"
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM "Activity" a
      WHERE a.id = "ActivityAssignment"."activityId"
        AND a."parentId"::text = auth.uid()::text
    )
    OR EXISTS (
      SELECT 1 FROM "ChildShare" cs
      WHERE cs."childId" = "ActivityAssignment"."childId"
        AND cs."userId"::text = auth.uid()::text
    )
  );

CREATE POLICY "actassign_write" ON "ActivityAssignment"
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM "Activity" a
      WHERE a.id = "ActivityAssignment"."activityId"
        AND a."parentId"::text = auth.uid()::text
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM "Activity" a
      WHERE a.id = "ActivityAssignment"."activityId"
        AND a."parentId"::text = auth.uid()::text
    )
  );

-- ---------------------------------------------------------------------------
-- 7. Task
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "task_all_owner" ON "Task";

CREATE POLICY "task_all_owner" ON "Task"
  FOR ALL TO authenticated
  USING ("parentId"::text = auth.uid()::text)
  WITH CHECK ("parentId"::text = auth.uid()::text);

-- ---------------------------------------------------------------------------
-- 8. Chore
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "chore_all_owner" ON "Chore";

CREATE POLICY "chore_all_owner" ON "Chore"
  FOR ALL TO authenticated
  USING ("parentId"::text = auth.uid()::text)
  WITH CHECK ("parentId"::text = auth.uid()::text);

-- ---------------------------------------------------------------------------
-- 9. GroceryList — owner + members in sharedWith array
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "grocerylist_all_owner"    ON "GroceryList";
DROP POLICY IF EXISTS "grocerylist_select_shared" ON "GroceryList";

CREATE POLICY "grocerylist_all_owner" ON "GroceryList"
  FOR ALL TO authenticated
  USING ("parentId"::text = auth.uid()::text)
  WITH CHECK ("parentId"::text = auth.uid()::text);

CREATE POLICY "grocerylist_select_shared" ON "GroceryList"
  FOR SELECT TO authenticated
  USING (auth.uid()::text = ANY("sharedWith"::text[]));

-- ---------------------------------------------------------------------------
-- 10. GroceryItem — via list ownership
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "groceryitem_all_owner"    ON "GroceryItem";
DROP POLICY IF EXISTS "groceryitem_select_shared" ON "GroceryItem";

CREATE POLICY "groceryitem_all_owner" ON "GroceryItem"
  FOR ALL TO authenticated
  USING ("parentId"::text = auth.uid()::text)
  WITH CHECK ("parentId"::text = auth.uid()::text);

-- Members of a shared grocery list can read/update items
CREATE POLICY "groceryitem_select_shared" ON "GroceryItem"
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM "GroceryList" gl
      WHERE gl.id = "GroceryItem"."listId"
        AND auth.uid()::text = ANY(gl."sharedWith"::text[])
    )
  );

-- ---------------------------------------------------------------------------
-- 11. Notification — own only
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "notification_all_own" ON "Notification";

CREATE POLICY "notification_all_own" ON "Notification"
  FOR ALL TO authenticated
  USING ("userId"::text = auth.uid()::text)
  WITH CHECK ("userId"::text = auth.uid()::text);

-- ---------------------------------------------------------------------------
-- 12. CoParentRelation — parties involved
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "coparent_relation_select" ON "CoParentRelation";
DROP POLICY IF EXISTS "coparent_relation_insert"  ON "CoParentRelation";
DROP POLICY IF EXISTS "coparent_relation_delete"  ON "CoParentRelation";

CREATE POLICY "coparent_relation_select" ON "CoParentRelation"
  FOR SELECT TO authenticated
  USING (
    "userId"::text = auth.uid()::text
    OR "coParentId"::text = auth.uid()::text
  );

CREATE POLICY "coparent_relation_insert" ON "CoParentRelation"
  FOR INSERT TO authenticated
  WITH CHECK ("userId"::text = auth.uid()::text);

CREATE POLICY "coparent_relation_delete" ON "CoParentRelation"
  FOR DELETE TO authenticated
  USING (
    "userId"::text = auth.uid()::text
    OR "coParentId"::text = auth.uid()::text
  );

-- ---------------------------------------------------------------------------
-- 13. CoParentInvitation — sender full access; recipient can read + respond
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "invitation_sender_all"      ON "CoParentInvitation";
DROP POLICY IF EXISTS "invitation_recipient_select" ON "CoParentInvitation";
DROP POLICY IF EXISTS "invitation_recipient_update" ON "CoParentInvitation";

CREATE POLICY "invitation_sender_all" ON "CoParentInvitation"
  FOR ALL TO authenticated
  USING ("senderId"::text = auth.uid()::text)
  WITH CHECK ("senderId"::text = auth.uid()::text);

-- Recipient can look up invitations sent to their email
CREATE POLICY "invitation_recipient_select" ON "CoParentInvitation"
  FOR SELECT TO authenticated
  USING (
    "recipientEmail" = (
      SELECT email FROM "User" WHERE id::text = auth.uid()::text LIMIT 1
    )
  );

CREATE POLICY "invitation_recipient_update" ON "CoParentInvitation"
  FOR UPDATE TO authenticated
  USING (
    "recipientEmail" = (
      SELECT email FROM "User" WHERE id::text = auth.uid()::text LIMIT 1
    )
  );

-- ---------------------------------------------------------------------------
-- 14. Payment — own only
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "payment_all_own" ON "Payment";

CREATE POLICY "payment_all_own" ON "Payment"
  FOR ALL TO authenticated
  USING ("userId"::text = auth.uid()::text)
  WITH CHECK ("userId"::text = auth.uid()::text);

-- ---------------------------------------------------------------------------
-- 15. SystemSetting / BackupLog / AdminAuditLog — admin only
--     Using a helper: admins have role='ADMIN' in User table.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "systemsetting_admin" ON "SystemSetting";
DROP POLICY IF EXISTS "backuplog_admin"      ON "BackupLog";
DROP POLICY IF EXISTS "auditlog_admin"        ON "AdminAuditLog";

CREATE POLICY "systemsetting_admin" ON "SystemSetting"
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM "User"
      WHERE id::text = auth.uid()::text AND role = 'ADMIN'
    )
  );

CREATE POLICY "backuplog_admin" ON "BackupLog"
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM "User"
      WHERE id::text = auth.uid()::text AND role = 'ADMIN'
    )
  );

CREATE POLICY "auditlog_admin" ON "AdminAuditLog"
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM "User"
      WHERE id::text = auth.uid()::text AND role = 'ADMIN'
    )
  );

-- ---------------------------------------------------------------------------
-- 17. Referral — referrer sees/inserts their own records only
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "referral_select_owner" ON "Referral";
DROP POLICY IF EXISTS "referral_insert_owner" ON "Referral";

CREATE POLICY "referral_select_owner" ON "Referral"
  FOR SELECT TO authenticated
  USING ("referrerId"::text = auth.uid()::text);

CREATE POLICY "referral_insert_owner" ON "Referral"
  FOR INSERT TO authenticated
  WITH CHECK ("referrerId"::text = auth.uid()::text);

-- =============================================================================
-- Done. Verify with:
--   SELECT schemaname, tablename, policyname, cmd
--   FROM pg_policies
--   WHERE schemaname = 'public'
--   ORDER BY tablename, cmd;
-- =============================================================================
