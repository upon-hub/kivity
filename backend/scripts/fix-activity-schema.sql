-- =============================================================================
-- Kivity — Fix Activity table schema + add updatedAt triggers
-- Run in Supabase SQL Editor (kivity-anz → SQL Editor)
-- Safe to re-run (IF NOT EXISTS / DROP IF EXISTS guards everywhere)
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Add missing columns to Activity table
--    These columns existed in CreateActivityData but not in the original migration.
-- ---------------------------------------------------------------------------
ALTER TABLE "Activity" ADD COLUMN IF NOT EXISTS "description"  TEXT;
ALTER TABLE "Activity" ADD COLUMN IF NOT EXISTS "colorCode"    TEXT;
ALTER TABLE "Activity" ADD COLUMN IF NOT EXISTS "notes"        TEXT;
ALTER TABLE "Activity" ADD COLUMN IF NOT EXISTS "isCompleted"  BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Activity" ADD COLUMN IF NOT EXISTS "children"     TEXT[] NOT NULL DEFAULT '{}';

-- ---------------------------------------------------------------------------
-- 2. Shared updatedAt trigger function
--    Ensures updatedAt is always set on INSERT and UPDATE regardless of
--    whether the Prisma moddatetime extension is active for PostgREST calls.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW."updatedAt" = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---------------------------------------------------------------------------
-- 3. Apply trigger to all tables with an updatedAt column
-- ---------------------------------------------------------------------------
DROP TRIGGER IF EXISTS activity_set_updated_at ON "Activity";
CREATE TRIGGER activity_set_updated_at
  BEFORE INSERT OR UPDATE ON "Activity"
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS task_set_updated_at ON "Task";
CREATE TRIGGER task_set_updated_at
  BEFORE INSERT OR UPDATE ON "Task"
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS chore_set_updated_at ON "Chore";
CREATE TRIGGER chore_set_updated_at
  BEFORE INSERT OR UPDATE ON "Chore"
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS grocerylist_set_updated_at ON "GroceryList";
CREATE TRIGGER grocerylist_set_updated_at
  BEFORE INSERT OR UPDATE ON "GroceryList"
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS groceryitem_set_updated_at ON "GroceryItem";
CREATE TRIGGER groceryitem_set_updated_at
  BEFORE INSERT OR UPDATE ON "GroceryItem"
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 4. Verify — should show 5 rows (one trigger per table)
-- ---------------------------------------------------------------------------
SELECT trigger_name, event_object_table
FROM information_schema.triggers
WHERE trigger_name LIKE '%_set_updated_at'
ORDER BY event_object_table;
