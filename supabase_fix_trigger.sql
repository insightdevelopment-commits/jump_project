-- =====================================================================
-- Jump Platform — Trigger Architecture Fix
-- Run in: Supabase Dashboard → SQL Editor → New Query → Run
-- =====================================================================

-- Drop old triggers
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_auto_confirm ON auth.users;

-- Drop old functions
DROP FUNCTION IF EXISTS public.auto_confirm_user();

-- 1. BEFORE INSERT: auto-confirm email (modifies NEW directly)
--    NOTE: confirmed_at is a generated column, only set email_confirmed_at
CREATE OR REPLACE FUNCTION public.auto_confirm_user()
RETURNS TRIGGER AS $$
BEGIN
  NEW.email_confirmed_at := COALESCE(NEW.email_confirmed_at, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_auto_confirm
  BEFORE INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.auto_confirm_user();

-- 2. AFTER INSERT: create profile + sub-profiles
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 3. Fix student_full_view to use LEFT JOINs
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

-- 4. Backfill orphaned auth.users
INSERT INTO public.profiles (id, username, role)
SELECT u.id, u.raw_user_meta_data ->> 'username',
  CASE WHEN LOWER(u.raw_user_meta_data ->> 'role') IN ('student','employer','admin')
       THEN LOWER(u.raw_user_meta_data ->> 'role')::user_role
       ELSE 'student'::user_role END
FROM auth.users u
WHERE NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = u.id)
ON CONFLICT (id) DO NOTHING;

-- 5. Backfill student sub-profiles
INSERT INTO public.student_profiles (profile_id)
SELECT p.id FROM public.profiles p
WHERE p.role = 'student'
  AND NOT EXISTS (SELECT 1 FROM public.student_profiles sp WHERE sp.profile_id = p.id)
ON CONFLICT DO NOTHING;

INSERT INTO public.student_analysis (student_id)
SELECT p.id FROM public.profiles p
WHERE p.role = 'student'
  AND NOT EXISTS (SELECT 1 FROM public.student_analysis sa WHERE sa.student_id = p.id)
ON CONFLICT DO NOTHING;

-- 6. Confirm existing unconfirmed users (only email_confirmed_at, not confirmed_at)
UPDATE auth.users
SET email_confirmed_at = COALESCE(email_confirmed_at, now())
WHERE email_confirmed_at IS NULL;
