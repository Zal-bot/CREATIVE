-- Migration: Create job_assignments table and assign_job_to_connector RPC

-- Part 1: Create job_assignments table
CREATE TABLE public.job_assignments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
    application_id UUID UNIQUE REFERENCES public.job_applications(id) ON DELETE SET NULL, -- Link to the specific application that was accepted
    assigned_user_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE RESTRICT, -- Assuming 'profiles' table with 'user_id' as PK
    creator_user_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE RESTRICT, -- Assuming 'profiles' table
    assignment_notes TEXT,
    agreed_deadline TIMESTAMPTZ,
    status TEXT DEFAULT 'active' NOT NULL CHECK (status IN ('active', 'pending_acceptance', 'in_progress', 'completed', 'cancelled_by_creator', 'cancelled_by_connector')),
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

COMMENT ON COLUMN public.job_assignments.application_id IS 'The specific job application that led to this assignment.';
COMMENT ON COLUMN public.job_assignments.status IS 'Current status of the assignment itself.';

-- Indexes for performance
CREATE INDEX idx_job_assignments_job_id ON public.job_assignments(job_id);
CREATE INDEX idx_job_assignments_application_id ON public.job_assignments(application_id);
CREATE INDEX idx_job_assignments_assigned_user_id ON public.job_assignments(assigned_user_id);
CREATE INDEX idx_job_assignments_creator_user_id ON public.job_assignments(creator_user_id);
CREATE INDEX idx_job_assignments_status ON public.job_assignments(status);

-- Trigger to update 'updated_at' timestamp
CREATE OR REPLACE FUNCTION public.handle_job_assignments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_job_assignments_updated_at
BEFORE UPDATE ON public.job_assignments
FOR EACH ROW
EXECUTE FUNCTION public.handle_job_assignments_updated_at();

-- RLS Policies (Adjust as per your security model)
ALTER TABLE public.job_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow full access to service_role" 
ON public.job_assignments 
FOR ALL 
USING (auth.role() = 'service_role');

CREATE POLICY "Creators can manage their job assignments"
ON public.job_assignments
FOR ALL
USING (auth.uid() = creator_user_id)
WITH CHECK (auth.uid() = creator_user_id);

CREATE POLICY "Assigned connectors can view and update their assignments"
ON public.job_assignments
FOR ALL 
USING (auth.uid() = assigned_user_id)
WITH CHECK (auth.uid() = assigned_user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.job_assignments TO authenticated;
GRANT ALL ON TABLE public.job_assignments TO service_role;

-- Part 2: Create assign_job_to_connector RPC
CREATE OR REPLACE FUNCTION public.assign_job_to_connector(
    p_application_id UUID,
    p_job_id UUID,
    p_assigned_user_id UUID,
    p_creator_user_id UUID, 
    p_assignment_notes TEXT,
    p_deadline TIMESTAMPTZ
)
RETURNS JSON 
LANGUAGE plpgsql
AS $$
DECLARE
    v_job_record RECORD;
    v_application_record RECORD;
    v_assignment_id UUID;
    v_job_title TEXT;
BEGIN
    IF auth.uid() IS NULL OR auth.uid() != p_creator_user_id THEN
        RAISE EXCEPTION 'User not authenticated or mismatched creator ID.';
    END IF;

    SELECT * INTO v_job_record
    FROM public.jobs
    WHERE id = p_job_id AND creator_id = p_creator_user_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Job not found (ID: %) or you do not have permission to modify it.', p_job_id;
    END IF;

    v_job_title := v_job_record.title;

    IF v_job_record.status NOT IN ('open', 'pending') THEN 
        RAISE EXCEPTION 'Job (ID: %) is not in a state that can be assigned (current status: %).', p_job_id, v_job_record.status;
    END IF;

    SELECT * INTO v_application_record
    FROM public.job_applications
    WHERE id = p_application_id AND job_id = p_job_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Application not found (ID: %) for job (ID: %).', p_application_id, p_job_id;
    END IF;

    IF v_application_record.status NOT IN ('pending', 'submitted', 'viewed') THEN 
        RAISE EXCEPTION 'Application (ID: %) is not in a state that can be accepted (current status: %).', p_application_id, v_application_record.status;
    END IF;
    
    IF v_application_record.user_id != p_assigned_user_id THEN
        RAISE EXCEPTION 'The user being assigned (ID: %) does not match the applicant (ID: %) for the given application (ID: %).', p_assigned_user_id, v_application_record.user_id, p_application_id;
    END IF;

    UPDATE public.jobs
    SET
        status = 'assigned',
        assigned_to_user_id = p_assigned_user_id,
        deadline = p_deadline, 
        updated_at = now()
    WHERE id = p_job_id;

    UPDATE public.job_applications
    SET
        status = 'hired', 
        updated_at = now()
    WHERE id = p_application_id;

    UPDATE public.job_applications
    SET
        status = 'rejected',
        updated_at = now()
    WHERE job_id = p_job_id AND status IN ('pending', 'submitted', 'viewed') AND id != p_application_id;

    INSERT INTO public.job_assignments (
        job_id,
        application_id,
        assigned_user_id,
        creator_user_id,
        assignment_notes,
        agreed_deadline,
        status 
    )
    VALUES (
        p_job_id,
        p_application_id,
        p_assigned_user_id,
        p_creator_user_id,
        p_assignment_notes,
        p_deadline, 
        'active' 
    ) RETURNING id INTO v_assignment_id;

    RETURN json_build_object(
        'message', 'Job assigned successfully.',
        'jobId', p_job_id,
        'jobTitle', v_job_title,
        'applicationId', p_application_id,
        'assignedUserId', p_assigned_user_id,
        'assignmentId', v_assignment_id
    );

EXCEPTION
    WHEN OTHERS THEN
        RAISE WARNING 'Error in assign_job_to_connector: %', SQLERRM;
        RAISE; 
END;
$$;

GRANT EXECUTE ON FUNCTION public.assign_job_to_connector(UUID, UUID, UUID, UUID, TEXT, TIMESTAMPTZ) TO authenticated;
GRANT EXECUTE ON FUNCTION public.assign_job_to_connector(UUID, UUID, UUID, UUID, TEXT, TIMESTAMPTZ) TO service_role;
