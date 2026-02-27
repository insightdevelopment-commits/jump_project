-- =====================================================================
-- Task Submissions Table — Jump Platform
-- Run in: Supabase Dashboard → SQL Editor → New Query → Run
-- =====================================================================

-- 1. Create task_submissions table
DROP TABLE IF EXISTS public.task_submissions CASCADE;

CREATE TABLE public.task_submissions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id         UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
    student_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    student_name    TEXT DEFAULT 'Student',
    status          TEXT NOT NULL DEFAULT 'in_progress'
        CHECK (status IN ('in_progress', 'submitted', 'graded', 'rejected')),
    submission_text TEXT DEFAULT '',
    file_url        TEXT DEFAULT '',
    grade           TEXT DEFAULT ''
        CHECK (grade IN ('', 'S', 'A', 'B', 'C', 'F')),
    jc_awarded      INTEGER NOT NULL DEFAULT 0,
    cash_awarded    NUMERIC(10, 2) NOT NULL DEFAULT 0,
    employer_note   TEXT DEFAULT '',
    submitted_at    TIMESTAMPTZ,
    reviewed_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- One submission per student per task
    UNIQUE (task_id, student_id)
);

-- 2. Auto-update updated_at trigger
CREATE OR REPLACE FUNCTION public.handle_submission_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_submission_updated_at ON public.task_submissions;
CREATE TRIGGER set_submission_updated_at
    BEFORE UPDATE ON public.task_submissions
    FOR EACH ROW EXECUTE FUNCTION public.handle_submission_updated_at();

-- 3. Row Level Security
ALTER TABLE public.task_submissions ENABLE ROW LEVEL SECURITY;

-- Students can read their own submissions
DROP POLICY IF EXISTS "submissions_student_read_own" ON public.task_submissions;
CREATE POLICY "submissions_student_read_own"
    ON public.task_submissions FOR SELECT TO authenticated
    USING (student_id = auth.uid());

-- Students can insert their own submissions
DROP POLICY IF EXISTS "submissions_student_insert" ON public.task_submissions;
CREATE POLICY "submissions_student_insert"
    ON public.task_submissions FOR INSERT TO authenticated
    WITH CHECK (student_id = auth.uid());

-- Students can update their own submissions (but only when in_progress)
DROP POLICY IF EXISTS "submissions_student_update" ON public.task_submissions;
CREATE POLICY "submissions_student_update"
    ON public.task_submissions FOR UPDATE TO authenticated
    USING (student_id = auth.uid() AND status = 'in_progress')
    WITH CHECK (student_id = auth.uid());

-- Employers can read submissions for their tasks
DROP POLICY IF EXISTS "submissions_employer_read" ON public.task_submissions;
CREATE POLICY "submissions_employer_read"
    ON public.task_submissions FOR SELECT TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.tasks
            WHERE tasks.id = task_submissions.task_id
            AND tasks.employer_id = auth.uid()
        )
    );

-- Employers can update submissions for their tasks (grading)
DROP POLICY IF EXISTS "submissions_employer_grade" ON public.task_submissions;
CREATE POLICY "submissions_employer_grade"
    ON public.task_submissions FOR UPDATE TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.tasks
            WHERE tasks.id = task_submissions.task_id
            AND tasks.employer_id = auth.uid()
        )
    );
