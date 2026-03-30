-- Referral Invite Tracking Migration
-- Run this in the Supabase SQL editor before deploying the referral feature.
--
-- What this does:
--   1. Adds "referredByCode" column to User table so new users can record
--      which referral code they used when signing up (stored on their own row).
--   2. Creates count_my_referrals() RPC with SECURITY DEFINER so a referrer
--      can count their referrals without needing to read other users' rows
--      (which would be blocked by RLS).
--
-- Safe to re-run: ADD COLUMN IF NOT EXISTS + CREATE OR REPLACE.

-- Step 1: Add referredByCode to User table
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "referredByCode" TEXT;

-- Step 2: Create the counting function (SECURITY DEFINER bypasses RLS)
CREATE OR REPLACE FUNCTION count_my_referrals(p_referral_code TEXT)
RETURNS INTEGER
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT COUNT(*)::INTEGER
  FROM "User"
  WHERE "referredByCode" = p_referral_code
    AND "referredByCode" IS NOT NULL;
$$;

-- Verify: run this to confirm the function works
-- SELECT count_my_referrals('TEST');  -- should return 0
