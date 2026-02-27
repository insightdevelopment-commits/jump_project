-- =====================================================================
-- Data Hub — Database Setup
-- Run in: Supabase Dashboard → SQL Editor → New Query → Run
-- =====================================================================

-- 1. user_data_integrations table
CREATE TABLE IF NOT EXISTS public.user_data_integrations (
  user_id       UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  resume_url    TEXT,
  github_url    TEXT,
  github_data   JSONB DEFAULT '{}'::jsonb,
  portfolio_url TEXT,
  linkedin_url  TEXT,
  website_url   TEXT,
  social_url    TEXT,
  updated_at    TIMESTAMPTZ DEFAULT now(),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. RLS policies
ALTER TABLE public.user_data_integrations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "integrations_select_own" ON public.user_data_integrations;
CREATE POLICY "integrations_select_own"
  ON public.user_data_integrations FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "integrations_insert_own" ON public.user_data_integrations;
CREATE POLICY "integrations_insert_own"
  ON public.user_data_integrations FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "integrations_update_own" ON public.user_data_integrations;
CREATE POLICY "integrations_update_own"
  ON public.user_data_integrations FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 3. Resumes storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('resumes', 'resumes', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for resumes
DROP POLICY IF EXISTS "Users can upload resumes" ON storage.objects;
CREATE POLICY "Users can upload resumes" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'resumes'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Users can update own resume" ON storage.objects;
CREATE POLICY "Users can update own resume" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'resumes'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Anyone can read resumes" ON storage.objects;
CREATE POLICY "Anyone can read resumes" ON storage.objects
  FOR SELECT USING (bucket_id = 'resumes');

-- 4. Avatars storage bucket (if not already created)
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Users can upload avatars" ON storage.objects;
CREATE POLICY "Users can upload avatars" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'avatars'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Users can update own avatar" ON storage.objects;
CREATE POLICY "Users can update own avatar" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'avatars'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

DROP POLICY IF EXISTS "Anyone can read avatars" ON storage.objects;
CREATE POLICY "Anyone can read avatars" ON storage.objects
  FOR SELECT USING (bucket_id = 'avatars');
