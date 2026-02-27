-- =====================================================================
-- Employer Profiles Table — Jump Platform
-- Run in: Supabase Dashboard → SQL Editor → New Query → Run
-- =====================================================================

-- 1. Create employer_profiles table
DROP TABLE IF EXISTS public.employer_profiles CASCADE;

CREATE TABLE public.employer_profiles (
    id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    company_name    TEXT NOT NULL DEFAULT 'My Company',
    tagline         TEXT DEFAULT '',
    bio             TEXT DEFAULT '',
    industry        TEXT DEFAULT '',
    website         TEXT DEFAULT '',
    avatar_url      TEXT DEFAULT '',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Auto-update updated_at trigger
CREATE OR REPLACE FUNCTION public.handle_employer_profile_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_employer_profile_updated_at ON public.employer_profiles;
CREATE TRIGGER set_employer_profile_updated_at
    BEFORE UPDATE ON public.employer_profiles
    FOR EACH ROW EXECUTE FUNCTION public.handle_employer_profile_updated_at();

-- 3. Row Level Security
ALTER TABLE public.employer_profiles ENABLE ROW LEVEL SECURITY;

-- Any authenticated user can view any employer profile (needed for students to see company info on tasks)
DROP POLICY IF EXISTS "employer_profiles_read_any" ON public.employer_profiles;
CREATE POLICY "employer_profiles_read_any"
    ON public.employer_profiles FOR SELECT TO authenticated
    USING (true);

-- Employer can insert their own profile
DROP POLICY IF EXISTS "employer_profiles_insert_own" ON public.employer_profiles;
CREATE POLICY "employer_profiles_insert_own"
    ON public.employer_profiles FOR INSERT TO authenticated
    WITH CHECK (id = auth.uid());

-- Employer can update their own profile
DROP POLICY IF EXISTS "employer_profiles_update_own" ON public.employer_profiles;
CREATE POLICY "employer_profiles_update_own"
    ON public.employer_profiles FOR UPDATE TO authenticated
    USING (id = auth.uid())
    WITH CHECK (id = auth.uid());

-- 4. Avatar storage bucket policy (avatars bucket already exists from supabase_data_hub.sql)
-- Ensure employers can also update their avatars (policies already allow all authenticated users to upload)
