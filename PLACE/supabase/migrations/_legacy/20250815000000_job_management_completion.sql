-- Job Management Completion Migration
-- This migration adds comprehensive job management features including:
-- - Job applications table
-- - Status history tracking
-- - Edit history tracking
-- - Enhanced job status management

BEGIN;

-- Create enhanced job status enum (replacing the existing one)
DROP TYPE IF EXISTS job_status CASCADE;
CREATE TYPE job_status AS ENUM (
    'draft',
    'active', 
    'paused',
    'assigned',
    'in_progress',
    'completed',
    'cancelled',
    'deleted'
);

-- Create application status enum
CREATE TYPE application_status AS ENUM (
    'pending',
    'under_review',
    'accepted',
    'rejected',
    'withdrawn',
    'expired'
);

-- Update jobs table with new columns and constraints
ALTER TABLE jobs 
    ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS last_edited_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS job_length TEXT,
    ADD COLUMN IF NOT EXISTS requirements TEXT,
    ADD COLUMN IF NOT EXISTS location TEXT,
    ADD COLUMN IF NOT EXISTS skills TEXT[] DEFAULT ARRAY[]::TEXT[];

-- Update jobs table status column to use new enum
ALTER TABLE jobs ALTER COLUMN status TYPE job_status USING status::text::job_status;
ALTER TABLE jobs ALTER COLUMN status SET DEFAULT 'draft';

-- Create job_applications table
CREATE TABLE IF NOT EXISTS job_applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID REFERENCES jobs(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    status application_status DEFAULT 'pending' NOT NULL,
    proposed_rate DECIMAL(10,2),
    cover_letter TEXT,
    portfolio_links TEXT[] DEFAULT ARRAY[]::TEXT[],
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    
    -- Ensure one application per user per job
    UNIQUE(job_id, user_id)
);

-- Create job status history table
CREATE TABLE IF NOT EXISTS job_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID REFERENCES jobs(id) ON DELETE CASCADE NOT NULL,
    old_status job_status,
    new_status job_status NOT NULL,
    changed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Create application status history table
CREATE TABLE IF NOT EXISTS application_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id UUID REFERENCES job_applications(id) ON DELETE CASCADE NOT NULL,
    old_status application_status,
    new_status application_status NOT NULL,
    changed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Create job edit history table
CREATE TABLE IF NOT EXISTS job_edit_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID REFERENCES jobs(id) ON DELETE CASCADE NOT NULL,
    field_name TEXT NOT NULL,
    old_value TEXT,
    new_value TEXT,
    edited_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_job_applications_job_id ON job_applications(job_id);
CREATE INDEX IF NOT EXISTS idx_job_applications_user_id ON job_applications(user_id);
CREATE INDEX IF NOT EXISTS idx_job_applications_status ON job_applications(status);
CREATE INDEX IF NOT EXISTS idx_job_applications_created_at ON job_applications(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_job_status_history_job_id ON job_status_history(job_id);
CREATE INDEX IF NOT EXISTS idx_job_status_history_created_at ON job_status_history(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_application_status_history_application_id ON application_status_history(application_id);
CREATE INDEX IF NOT EXISTS idx_application_status_history_created_at ON application_status_history(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_job_edit_history_job_id ON job_edit_history(job_id);
CREATE INDEX IF NOT EXISTS idx_job_edit_history_created_at ON job_edit_history(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_jobs_deleted_at ON jobs(deleted_at) WHERE deleted_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_jobs_last_edited_at ON jobs(last_edited_at DESC);

-- Enable RLS on new tables
ALTER TABLE job_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE application_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_edit_history ENABLE ROW LEVEL SECURITY;

-- RLS Policies for job_applications
CREATE POLICY "Users can view applications for their jobs or their own applications"
    ON job_applications FOR SELECT
    TO authenticated
    USING (
        -- Job creators can see all applications for their jobs
        EXISTS (
            SELECT 1 FROM jobs 
            WHERE jobs.id = job_applications.job_id 
            AND jobs.creator_id IN (SELECT id FROM users WHERE auth_id = auth.uid())
        )
        OR
        -- Users can see their own applications
        user_id IN (SELECT id FROM users WHERE auth_id = auth.uid())
    );

CREATE POLICY "Connectors can create applications"
    ON job_applications FOR INSERT
    TO authenticated
    WITH CHECK (
        user_id IN (SELECT id FROM users WHERE auth_id = auth.uid() AND role = 'connector')
        AND EXISTS (
            SELECT 1 FROM jobs 
            WHERE jobs.id = job_applications.job_id 
            AND jobs.status = 'active'
            AND jobs.deleted_at IS NULL
        )
    );

CREATE POLICY "Users can update their own applications"
    ON job_applications FOR UPDATE
    TO authenticated
    USING (
        user_id IN (SELECT id FROM users WHERE auth_id = auth.uid())
        AND status IN ('pending', 'under_review')
    );

-- RLS Policies for job_status_history
CREATE POLICY "Users can view status history for their jobs or applications"
    ON job_status_history FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM jobs 
            WHERE jobs.id = job_status_history.job_id 
            AND (
                jobs.creator_id IN (SELECT id FROM users WHERE auth_id = auth.uid())
                OR jobs.assigned_to IN (SELECT id FROM users WHERE auth_id = auth.uid())
            )
        )
    );

-- RLS Policies for application_status_history
CREATE POLICY "Users can view application status history for their applications or jobs"
    ON application_status_history FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM job_applications ja
            JOIN jobs j ON ja.job_id = j.id
            WHERE ja.id = application_status_history.application_id
            AND (
                ja.user_id IN (SELECT id FROM users WHERE auth_id = auth.uid())
                OR j.creator_id IN (SELECT id FROM users WHERE auth_id = auth.uid())
            )
        )
    );

-- RLS Policies for job_edit_history
CREATE POLICY "Users can view edit history for their jobs"
    ON job_edit_history FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM jobs 
            WHERE jobs.id = job_edit_history.job_id 
            AND jobs.creator_id IN (SELECT id FROM users WHERE auth_id = auth.uid())
        )
    );

-- Functions for status transition validation
CREATE OR REPLACE FUNCTION validate_job_status_transition(
    p_job_id UUID,
    p_old_status job_status,
    p_new_status job_status
) RETURNS BOOLEAN AS $$
DECLARE
    application_count INTEGER;
BEGIN
    -- Get application count for the job
    SELECT COUNT(*) INTO application_count
    FROM job_applications
    WHERE job_id = p_job_id AND status IN ('pending', 'under_review', 'accepted');
    
    -- Define valid transitions
    CASE p_old_status
        WHEN 'draft' THEN
            RETURN p_new_status IN ('active', 'deleted');
        WHEN 'active' THEN
            RETURN p_new_status IN ('paused', 'assigned', 'cancelled', 'deleted');
        WHEN 'paused' THEN
            RETURN p_new_status IN ('active', 'cancelled', 'deleted');
        WHEN 'assigned' THEN
            RETURN p_new_status IN ('in_progress', 'cancelled');
        WHEN 'in_progress' THEN
            RETURN p_new_status IN ('completed', 'cancelled');
        WHEN 'completed' THEN
            RETURN FALSE; -- Completed jobs cannot change status
        WHEN 'cancelled' THEN
            RETURN FALSE; -- Cancelled jobs cannot change status
        WHEN 'deleted' THEN
            RETURN FALSE; -- Deleted jobs cannot change status
        ELSE
            RETURN FALSE;
    END CASE;
END;
$$ LANGUAGE plpgsql;

-- Function to log job status changes
CREATE OR REPLACE FUNCTION log_job_status_change()
RETURNS TRIGGER AS $$
BEGIN
    -- Only log if status actually changed
    IF OLD.status IS DISTINCT FROM NEW.status THEN
        INSERT INTO job_status_history (job_id, old_status, new_status, changed_by, reason)
        VALUES (
            NEW.id,
            OLD.status,
            NEW.status,
            (SELECT id FROM users WHERE auth_id = auth.uid()),
            COALESCE(NEW.status_change_reason, 'Status updated')
        );
        
        -- Update last_edited_at
        NEW.last_edited_at = NOW();
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to log application status changes
CREATE OR REPLACE FUNCTION log_application_status_change()
RETURNS TRIGGER AS $$
BEGIN
    -- Only log if status actually changed
    IF OLD.status IS DISTINCT FROM NEW.status THEN
        INSERT INTO application_status_history (application_id, old_status, new_status, changed_by, reason)
        VALUES (
            NEW.id,
            OLD.status,
            NEW.status,
            (SELECT id FROM users WHERE auth_id = auth.uid()),
            COALESCE(NEW.status_change_reason, 'Status updated')
        );
        
        -- Update updated_at
        NEW.updated_at = NOW();
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to log job edits
CREATE OR REPLACE FUNCTION log_job_edit()
RETURNS TRIGGER AS $$
DECLARE
    field_name TEXT;
    old_val TEXT;
    new_val TEXT;
BEGIN
    -- Update last_edited_at
    NEW.last_edited_at = NOW();
    
    -- Log changes for specific fields
    IF OLD.title IS DISTINCT FROM NEW.title THEN
        INSERT INTO job_edit_history (job_id, field_name, old_value, new_value, edited_by)
        VALUES (NEW.id, 'title', OLD.title, NEW.title, (SELECT id FROM users WHERE auth_id = auth.uid()));
    END IF;
    
    IF OLD.description IS DISTINCT FROM NEW.description THEN
        INSERT INTO job_edit_history (job_id, field_name, old_value, new_value, edited_by)
        VALUES (NEW.id, 'description', OLD.description, NEW.description, (SELECT id FROM users WHERE auth_id = auth.uid()));
    END IF;
    
    IF OLD.min_budget IS DISTINCT FROM NEW.min_budget THEN
        INSERT INTO job_edit_history (job_id, field_name, old_value, new_value, edited_by)
        VALUES (NEW.id, 'min_budget', OLD.min_budget::TEXT, NEW.min_budget::TEXT, (SELECT id FROM users WHERE auth_id = auth.uid()));
    END IF;
    
    IF OLD.max_budget IS DISTINCT FROM NEW.max_budget THEN
        INSERT INTO job_edit_history (job_id, field_name, old_value, new_value, edited_by)
        VALUES (NEW.id, 'max_budget', OLD.max_budget::TEXT, NEW.max_budget::TEXT, (SELECT id FROM users WHERE auth_id = auth.uid()));
    END IF;
    
    IF OLD.deadline IS DISTINCT FROM NEW.deadline THEN
        INSERT INTO job_edit_history (job_id, field_name, old_value, new_value, edited_by)
        VALUES (NEW.id, 'deadline', OLD.deadline::TEXT, NEW.deadline::TEXT, (SELECT id FROM users WHERE auth_id = auth.uid()));
    END IF;
    
    IF OLD.requirements IS DISTINCT FROM NEW.requirements THEN
        INSERT INTO job_edit_history (job_id, field_name, old_value, new_value, edited_by)
        VALUES (NEW.id, 'requirements', OLD.requirements, NEW.requirements, (SELECT id FROM users WHERE auth_id = auth.uid()));
    END IF;
    
    IF OLD.skills IS DISTINCT FROM NEW.skills THEN
        INSERT INTO job_edit_history (job_id, field_name, old_value, new_value, edited_by)
        VALUES (NEW.id, 'skills', array_to_string(OLD.skills, ','), array_to_string(NEW.skills, ','), (SELECT id FROM users WHERE auth_id = auth.uid()));
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to handle job assignment
CREATE OR REPLACE FUNCTION assign_job_to_user(
    p_job_id UUID,
    p_application_id UUID
) RETURNS BOOLEAN AS $$
DECLARE
    v_user_id UUID;
    v_job_status job_status;
BEGIN
    -- Get the user_id from the application
    SELECT user_id INTO v_user_id
    FROM job_applications
    WHERE id = p_application_id AND job_id = p_job_id;
    
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Application not found';
    END IF;
    
    -- Get current job status
    SELECT status INTO v_job_status
    FROM jobs
    WHERE id = p_job_id;
    
    IF v_job_status != 'active' THEN
        RAISE EXCEPTION 'Job must be active to assign';
    END IF;
    
    -- Update job status and assign user
    UPDATE jobs
    SET status = 'assigned',
        assigned_to = v_user_id,
        updated_at = NOW()
    WHERE id = p_job_id;
    
    -- Accept the selected application
    UPDATE job_applications
    SET status = 'accepted',
        updated_at = NOW()
    WHERE id = p_application_id;
    
    -- Reject all other applications for this job
    UPDATE job_applications
    SET status = 'rejected',
        updated_at = NOW()
    WHERE job_id = p_job_id AND id != p_application_id AND status IN ('pending', 'under_review');
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- Create triggers
CREATE TRIGGER job_status_change_trigger
    BEFORE UPDATE ON jobs
    FOR EACH ROW
    EXECUTE FUNCTION log_job_status_change();

CREATE TRIGGER job_edit_trigger
    BEFORE UPDATE ON jobs
    FOR EACH ROW
    EXECUTE FUNCTION log_job_edit();

CREATE TRIGGER application_status_change_trigger
    BEFORE UPDATE ON job_applications
    FOR EACH ROW
    EXECUTE FUNCTION log_application_status_change();

-- Update existing jobs to have default status if needed
UPDATE jobs SET status = 'active' WHERE status IS NULL;

-- Add updated_at trigger for job_applications
CREATE TRIGGER update_job_applications_updated_at
    BEFORE UPDATE ON job_applications
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

COMMIT;