-- =====================================================================
-- Tasks Table — Jump Platform
-- Run in: Supabase Dashboard → SQL Editor → New Query → Run
-- =====================================================================

-- 1. Create tasks table
DROP TABLE IF EXISTS public.tasks CASCADE;

CREATE TABLE public.tasks (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employer_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title           TEXT NOT NULL,
    description     TEXT,
    category        TEXT,
    difficulty      TEXT DEFAULT 'Medium',     -- 'Easy' | 'Medium' | 'Hard'
    reward_cash     NUMERIC(10, 2) DEFAULT 0,  -- e.g. 15000 (₸)
    reward_jc       INTEGER DEFAULT 0,          -- JumpCoin amount
    skills          TEXT[] DEFAULT '{}',        -- e.g. '{#Python,#Excel}'
    work_format     TEXT DEFAULT 'Remote',      -- 'Remote' | 'Offline' | 'Hybrid'
    deadline_hours  INTEGER DEFAULT 72,         -- hours from publish time
    status          TEXT DEFAULT 'active'       -- 'draft' | 'active' | 'closed'
        CHECK (status IN ('draft', 'active', 'closed')),
    employer_name   TEXT,                       -- denormalised for quick display
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Auto-update updated_at
CREATE OR REPLACE FUNCTION public.handle_task_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_task_updated_at ON public.tasks;
CREATE TRIGGER set_task_updated_at
    BEFORE UPDATE ON public.tasks
    FOR EACH ROW EXECUTE FUNCTION public.handle_task_updated_at();

-- 3. Row Level Security
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

-- Students / any authenticated user can read active tasks
DROP POLICY IF EXISTS "tasks_read_active" ON public.tasks;
CREATE POLICY "tasks_read_active"
    ON public.tasks FOR SELECT TO authenticated
    USING (status = 'active');

-- Employers can read ALL their own tasks (incl. draft/closed)
DROP POLICY IF EXISTS "tasks_read_own" ON public.tasks;
CREATE POLICY "tasks_read_own"
    ON public.tasks FOR SELECT TO authenticated
    USING (employer_id = auth.uid());

-- Employers can create tasks
DROP POLICY IF EXISTS "tasks_insert_own" ON public.tasks;
CREATE POLICY "tasks_insert_own"
    ON public.tasks FOR INSERT TO authenticated
    WITH CHECK (employer_id = auth.uid());

-- Employers can update/delete their own tasks
DROP POLICY IF EXISTS "tasks_update_own" ON public.tasks;
CREATE POLICY "tasks_update_own"
    ON public.tasks FOR UPDATE TO authenticated
    USING (employer_id = auth.uid())
    WITH CHECK (employer_id = auth.uid());

DROP POLICY IF EXISTS "tasks_delete_own" ON public.tasks;
CREATE POLICY "tasks_delete_own"
    ON public.tasks FOR DELETE TO authenticated
    USING (employer_id = auth.uid());
