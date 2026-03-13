-- Create the `profiles` storage bucket for user photo uploads.
-- Run this once in the Supabase SQL Editor.
-- Idempotent: safe to re-run.

-- 1. Create bucket (skip if already exists)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'profiles',
  'profiles',
  true,
  5242880,  -- 5 MB
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif']
)
ON CONFLICT (id) DO NOTHING;

-- 2. Enable RLS on storage.objects (already on by default, but explicit for safety)
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- 3. Public read — required for getPublicUrl() to work without auth token
DROP POLICY IF EXISTS "profiles_public_select" ON storage.objects;
CREATE POLICY "profiles_public_select"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'profiles');

-- 4. Authenticated users can INSERT into their own folder only
DROP POLICY IF EXISTS "profiles_owner_insert" ON storage.objects;
CREATE POLICY "profiles_owner_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'profiles'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- 5. Authenticated users can UPDATE their own objects only
DROP POLICY IF EXISTS "profiles_owner_update" ON storage.objects;
CREATE POLICY "profiles_owner_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'profiles'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- 6. Authenticated users can DELETE their own objects only
DROP POLICY IF EXISTS "profiles_owner_delete" ON storage.objects;
CREATE POLICY "profiles_owner_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'profiles'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
