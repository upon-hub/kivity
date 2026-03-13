CREATE TABLE IF NOT EXISTS "Message" (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  "conversationId" TEXT NOT NULL,
  "senderId" TEXT NOT NULL,
  "recipientId" TEXT NOT NULL,
  content TEXT NOT NULL,
  "readAt" TIMESTAMPTZ,
  "isDeleted" BOOLEAN DEFAULT FALSE,
  "createdAt" TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_message_conversation ON "Message"("conversationId", "createdAt");

ALTER TABLE "Message" ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "message_select" ON "Message";
DROP POLICY IF EXISTS "message_insert" ON "Message";
DROP POLICY IF EXISTS "message_update_own" ON "Message";
DROP POLICY IF EXISTS "message_update_read" ON "Message";

CREATE POLICY "message_select" ON "Message"
  FOR SELECT TO authenticated
  USING ("senderId"::text = auth.uid()::text OR "recipientId"::text = auth.uid()::text);

CREATE POLICY "message_insert" ON "Message"
  FOR INSERT TO authenticated
  WITH CHECK ("senderId"::text = auth.uid()::text);

-- Sender can update their own messages (e.g. soft-delete)
CREATE POLICY "message_update_own" ON "Message"
  FOR UPDATE TO authenticated
  USING ("senderId"::text = auth.uid()::text);

-- Recipient can mark received messages as read
CREATE POLICY "message_update_read" ON "Message"
  FOR UPDATE TO authenticated
  USING ("recipientId"::text = auth.uid()::text)
  WITH CHECK ("recipientId"::text = auth.uid()::text);

ALTER PUBLICATION supabase_realtime ADD TABLE "Message";
