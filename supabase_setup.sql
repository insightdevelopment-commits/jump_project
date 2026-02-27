-- =====================================================================
-- Jump Platform — Complete Database Setup
-- PostgreSQL / Supabase  |  2026-02-25
-- =====================================================================
-- Run this ONCE in: Supabase Dashboard → SQL Editor → New Query → Run
-- Safe to re-run (all statements are idempotent).
-- =====================================================================


-- =====================================================================
-- 1. EXTENSIONS
-- =====================================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";


-- =====================================================================
-- 2. ENUM TYPES
-- =====================================================================
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('student', 'employer', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE kyc_status AS ENUM ('unverified', 'pending', 'verified', 'rejected');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE student_rank AS ENUM (
    'newcomer', 'bronze', 'silver', 'gold', 'platinum', 'diamond'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;


-- =====================================================================
-- 3. CORE TABLES
-- =====================================================================

-- 3A. profiles (extends auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  username    TEXT UNIQUE,
  full_name   TEXT,
  avatar_url  TEXT,
  role        user_role NOT NULL DEFAULT 'student',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3B. student_profiles
CREATE TABLE IF NOT EXISTS public.student_profiles (
  profile_id           UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  university           TEXT,
  bio                  TEXT,
  location_tag         TEXT,
  jumpcoins_balance    BIGINT NOT NULL DEFAULT 0,
  current_rank         student_rank NOT NULL DEFAULT 'newcomer',
  roadmap_progress_pct INT NOT NULL DEFAULT 0
    CHECK (roadmap_progress_pct BETWEEN 0 AND 100),
  is_p2p_reviewer      BOOLEAN NOT NULL DEFAULT FALSE,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3C. employer_profiles
CREATE TABLE IF NOT EXISTS public.employer_profiles (
  profile_id           UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  company_name         TEXT,
  industry             TEXT,
  website_url          TEXT,
  company_bio          TEXT,
  verification_status  kyc_status NOT NULL DEFAULT 'unverified',
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3D. student_analysis (AI-generated — immutable for students)
CREATE TABLE IF NOT EXISTS public.student_analysis (
  student_id              UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  strengths               TEXT[] DEFAULT '{}',
  weaknesses              TEXT[] DEFAULT '{}',
  future_projections      JSONB  DEFAULT '{"status": "Pending Analysis"}'::jsonb,
  market_relevance_score  INT    DEFAULT 0
    CHECK (market_relevance_score BETWEEN 0 AND 100),
  last_ai_update          TIMESTAMPTZ DEFAULT now(),
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3E. search_history
CREATE TABLE IF NOT EXISTS public.search_history (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  query      TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- =====================================================================
-- 4. INDEXES
-- =====================================================================
CREATE INDEX IF NOT EXISTS idx_student_profiles_location_tag
  ON public.student_profiles USING GIN (to_tsvector('simple', coalesce(location_tag, '')));

CREATE INDEX IF NOT EXISTS idx_student_profiles_location_btree
  ON public.student_profiles (location_tag, jumpcoins_balance DESC);

CREATE INDEX IF NOT EXISTS idx_student_analysis_strengths
  ON public.student_analysis USING GIN (strengths);

CREATE INDEX IF NOT EXISTS idx_search_history_user
  ON public.search_history (user_id, created_at DESC);


-- =====================================================================
-- 5. ROW LEVEL SECURITY
-- =====================================================================

-- profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "profiles_select_authenticated" ON public.profiles;
CREATE POLICY "profiles_select_authenticated"
  ON public.profiles FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE TO authenticated
  USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- student_profiles
ALTER TABLE public.student_profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "student_profiles_select_authenticated" ON public.student_profiles;
CREATE POLICY "student_profiles_select_authenticated"
  ON public.student_profiles FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "student_profiles_update_own" ON public.student_profiles;
CREATE POLICY "student_profiles_update_own"
  ON public.student_profiles FOR UPDATE TO authenticated
  USING (auth.uid() = profile_id) WITH CHECK (auth.uid() = profile_id);

-- employer_profiles
ALTER TABLE public.employer_profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "employer_profiles_select_authenticated" ON public.employer_profiles;
CREATE POLICY "employer_profiles_select_authenticated"
  ON public.employer_profiles FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "employer_profiles_update_own" ON public.employer_profiles;
CREATE POLICY "employer_profiles_update_own"
  ON public.employer_profiles FOR UPDATE TO authenticated
  USING (auth.uid() = profile_id) WITH CHECK (auth.uid() = profile_id);

-- student_analysis (Analysis Shield — only service_role can write)
ALTER TABLE public.student_analysis ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "student_analysis_select_own" ON public.student_analysis;
CREATE POLICY "student_analysis_select_own"
  ON public.student_analysis FOR SELECT TO authenticated
  USING (auth.uid() = student_id);

-- search_history
ALTER TABLE public.search_history ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "search_history_select_own" ON public.search_history;
CREATE POLICY "search_history_select_own"
  ON public.search_history FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "search_history_insert_own" ON public.search_history;
CREATE POLICY "search_history_insert_own"
  ON public.search_history FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "search_history_delete_own" ON public.search_history;
CREATE POLICY "search_history_delete_own"
  ON public.search_history FOR DELETE TO authenticated
  USING (auth.uid() = user_id);


-- =====================================================================
-- 6. TRIGGER FUNCTIONS
-- =====================================================================

-- 6A. Auto-confirm new users (BEFORE INSERT — modifies NEW directly)
CREATE OR REPLACE FUNCTION public.auto_confirm_user()
RETURNS TRIGGER AS $$
BEGIN
  NEW.email_confirmed_at := COALESCE(NEW.email_confirmed_at, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_auto_confirm ON auth.users;
CREATE TRIGGER on_auth_user_auto_confirm
  BEFORE INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.auto_confirm_user();


-- 6B. Auto-onboarding: create profile + sub-profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  _role text;
  _username text;
BEGIN
  _role := LOWER(TRIM(COALESCE(NEW.raw_user_meta_data ->> 'role', 'student')));
  IF _role NOT IN ('student', 'employer', 'admin') THEN _role := 'student'; END IF;
  _username := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data ->> 'username', '')), '');

  INSERT INTO public.profiles (id, username, full_name, avatar_url, role)
  VALUES (
    NEW.id, _username,
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.raw_user_meta_data ->> 'avatar_url',
    _role::user_role
  )
  ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role, updated_at = now();

  IF _username IS NOT NULL THEN
    BEGIN
      UPDATE public.profiles SET username = _username WHERE id = NEW.id;
    EXCEPTION WHEN unique_violation THEN NULL;
    END;
  END IF;

  IF _role = 'student' THEN
    INSERT INTO public.student_profiles (profile_id) VALUES (NEW.id) ON CONFLICT DO NOTHING;
    INSERT INTO public.student_analysis (student_id) VALUES (NEW.id) ON CONFLICT DO NOTHING;
  ELSIF _role = 'employer' THEN
    INSERT INTO public.employer_profiles (profile_id, verification_status)
    VALUES (NEW.id, 'unverified') ON CONFLICT DO NOTHING;
  END IF;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'handle_new_user failed for %: % %', NEW.id, SQLERRM, SQLSTATE;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- 6C. Protect employer verification_status
CREATE OR REPLACE FUNCTION public.protect_employer_verification()
RETURNS TRIGGER AS $$
BEGIN
  IF current_setting('request.jwt.claim.role', true) IS DISTINCT FROM 'service_role'
     AND OLD.verification_status IS DISTINCT FROM NEW.verification_status
  THEN
    RAISE EXCEPTION 'verification_status can only be modified by an administrator'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_protect_employer_verification ON public.employer_profiles;
CREATE TRIGGER trg_protect_employer_verification
  BEFORE UPDATE ON public.employer_profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_employer_verification();


-- 6D. Auto-update updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_student_profiles_updated_at ON public.student_profiles;
CREATE TRIGGER trg_student_profiles_updated_at
  BEFORE UPDATE ON public.student_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_employer_profiles_updated_at ON public.employer_profiles;
CREATE TRIGGER trg_employer_profiles_updated_at
  BEFORE UPDATE ON public.employer_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- =====================================================================
-- 7. RPC FUNCTIONS
-- =====================================================================
CREATE OR REPLACE FUNCTION public.clear_search_history(target_user_id UUID)
RETURNS VOID AS $$
BEGIN
  IF auth.uid() IS DISTINCT FROM target_user_id THEN
    RAISE EXCEPTION 'You can only clear your own search history'
      USING ERRCODE = '42501';
  END IF;
  DELETE FROM public.search_history WHERE user_id = target_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- =====================================================================
-- 8. VIEWS
-- =====================================================================
CREATE OR REPLACE VIEW public.student_full_view AS
SELECT
  p.id, p.username, p.full_name, p.avatar_url, p.role,
  sp.university, sp.bio, sp.location_tag,
  sp.jumpcoins_balance, sp.current_rank, sp.roadmap_progress_pct, sp.is_p2p_reviewer,
  sa.strengths, sa.weaknesses, sa.future_projections,
  sa.market_relevance_score, sa.last_ai_update
FROM public.profiles p
LEFT JOIN public.student_profiles sp ON sp.profile_id = p.id
LEFT JOIN public.student_analysis  sa ON sa.student_id  = p.id;

CREATE OR REPLACE VIEW public.leaderboard_view AS
SELECT
  p.id, p.username, p.full_name, p.avatar_url,
  sp.location_tag, sp.jumpcoins_balance, sp.current_rank,
  RANK() OVER (
    PARTITION BY sp.location_tag
    ORDER BY sp.jumpcoins_balance DESC
  ) AS local_rank
FROM public.profiles p
JOIN public.student_profiles sp ON sp.profile_id = p.id;


-- =====================================================================
-- DONE! Your database is ready.
-- =====================================================================
