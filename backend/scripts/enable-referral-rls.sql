-- =============================================================================
-- Referral Table — Create (if not exists) + Enable RLS
-- Run in Supabase SQL Editor: kivity-anz project (uobniiezkrclqauxfdra)
-- Safe to re-run — uses IF NOT EXISTS and DROP POLICY IF EXISTS.
-- =============================================================================

-- Create the Referral table if it was never formally migrated
CREATE TABLE IF NOT EXISTS "Referral" (
  id            TEXT        NOT NULL PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "referrerId"  TEXT        NOT NULL,
  status        TEXT        NOT NULL DEFAULT 'pending',
  "rewardCode"  TEXT,
  "createdAt"   TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt"   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable Row Level Security (this is what the Supabase alert flagged)
ALTER TABLE "Referral" ENABLE ROW LEVEL SECURITY;

-- Drop existing policies before recreating (idempotent)
DROP POLICY IF EXISTS "referral_select_owner" ON "Referral";
DROP POLICY IF EXISTS "referral_insert_owner" ON "Referral";

-- Referrer can read their own referrals
CREATE POLICY "referral_select_owner" ON "Referral"
  FOR SELECT TO authenticated
  USING ("referrerId"::text = auth.uid()::text);

-- Referrer can insert their own referrals
CREATE POLICY "referral_insert_owner" ON "Referral"
  FOR INSERT TO authenticated
  WITH CHECK ("referrerId"::text = auth.uid()::text);

-- =============================================================================
-- Verify RLS is enabled on ALL public tables:
--
--   SELECT tablename, rowsecurity
--   FROM pg_tables
--   WHERE schemaname = 'public'
--   ORDER BY tablename;
--
-- All rows should show rowsecurity = true.
-- =============================================================================
