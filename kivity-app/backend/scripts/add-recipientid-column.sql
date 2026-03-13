-- Add recipientId column to CoParentInvitation (stores accepting user's UID at accept time)
ALTER TABLE "CoParentInvitation" ADD COLUMN IF NOT EXISTS "recipientId" TEXT;

-- Backfill existing accepted rows using email match
UPDATE "CoParentInvitation" ci
SET "recipientId" = u.id
FROM "User" u
WHERE LOWER(u.email) = ci."recipientEmail"
  AND ci.status = 'accepted'
  AND ci."recipientId" IS NULL;
