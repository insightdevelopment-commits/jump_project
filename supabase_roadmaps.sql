-- =====================================================================
-- Jump Platform — Student Roadmaps Table
-- PostgreSQL / Supabase
-- =====================================================================
-- Run this ONCE in: Supabase Dashboard → SQL Editor → New Query → Run
-- Safe to re-run (all statements are idempotent).
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.student_roadmaps (
    student_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    field TEXT NOT NULL,
    target_role TEXT NOT NULL,
    summary TEXT,
    tiers JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE public.student_roadmaps ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "student_roadmaps_select_own" ON public.student_roadmaps;
CREATE POLICY "student_roadmaps_select_own"
    ON public.student_roadmaps FOR SELECT TO authenticated
    USING (auth.uid() = student_id);

DROP POLICY IF EXISTS "student_roadmaps_update_own" ON public.student_roadmaps;
CREATE POLICY "student_roadmaps_update_own"
    ON public.student_roadmaps FOR UPDATE TO authenticated
    USING (auth.uid() = student_id) WITH CHECK (auth.uid() = student_id);

DROP POLICY IF EXISTS "student_roadmaps_insert_own" ON public.student_roadmaps;
CREATE POLICY "student_roadmaps_insert_own"
    ON public.student_roadmaps FOR INSERT TO authenticated
    WITH CHECK (auth.uid() = student_id);

-- Trigger for auto-updating updated_at
DROP TRIGGER IF EXISTS trg_student_roadmaps_updated_at ON public.student_roadmaps;
CREATE TRIGGER trg_student_roadmaps_updated_at
    BEFORE UPDATE ON public.student_roadmaps
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
