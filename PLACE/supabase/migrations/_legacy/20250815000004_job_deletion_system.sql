-- Job Deletion System Migration
-- Creates tables and functions for job deletion, recovery, and audit logging

-- Add deletion-related columns to jobs table if they don't exist
DO $$ 
BEGIN
    -- Add deleted_at column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'jobs' AND column_name = 'deleted_at'
    ) THEN
        ALTER TABLE jobs ADD COLUMN deleted_at TIMESTAMP WITH TIME ZONE;
    END IF;
    
    -- Add deletion_reason column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'jobs' AND column_name = 'deletion_reason'
    ) THEN
        ALTER TABLE jobs ADD COLUMN deletion_reason TEXT;
    END IF;
    
    -- Add deleted_by column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'jobs' AND column_name = 'deleted_by'
    ) THEN
        ALTER TABLE jobs ADD COLUMN deleted_by UUID REFERENCES users(id);
    END IF;
END $$;

-- Create job deletion logs table
CREATE TABLE IF NOT EXISTS job_deletion_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID NOT NULL, -- Don't use foreign key since job might be permanently deleted
    action VARCHAR(20) NOT NULL CHECK (action IN ('soft', 'permanent', 'restore')),
    reason TEXT,
    performed_by UUID REFERENCES users(id),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for job deletion functionality
CREATE INDEX IF NOT EXISTS idx_jobs_deleted_at ON jobs(deleted_at) WHERE deleted_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_jobs_deleted_by ON jobs(deleted_by) WHERE deleted_by IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_job_deletion_logs_job_id ON job_deletion_logs(job_id);
CREATE INDEX IF NOT EXISTS idx_job_deletion_logs_created_at ON job_deletion_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_job_deletion_logs_action ON job_deletion_logs(action);

-- Create function to validate job deletion
CREATE OR REPLACE FUNCTION validate_job_deletion(
    p_job_id UUID,
    p_deletion_type VARCHAR(20) DEFAULT 'soft'
)
RETURNS TABLE (
    can_delete BOOLEAN,
    warnings TEXT[],
    blockers TEXT[],
    applications_count INTEGER,
    active_applications_count INTEGER,
    assigned_user_name TEXT,
    has_payments BOOLEAN,
    has_reviews BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    job_record RECORD;
    app_count INTEGER := 0;
    active_app_count INTEGER := 0;
    payment_count INTEGER := 0;
    review_count INTEGER := 0;
    assigned_name TEXT := NULL;
    warning_list TEXT[] := '{}';
    blocker_list TEXT[] := '{}';
    can_delete_result BOOLEAN := TRUE;
BEGIN
    -- Get job details
    SELECT * INTO job_record
    FROM jobs j
    LEFT JOIN users u ON j.assigned_to = u.id
    WHERE j.id = p_job_id;
    
    IF NOT FOUND THEN
        blocker_list := array_append(blocker_list, 'Job not found');
        can_delete_result := FALSE;
    ELSE
        -- Count applications
        SELECT COUNT(*) INTO app_count
        FROM job_applications
        WHERE job_id = p_job_id;
        
        -- Count active applications
        SELECT COUNT(*) INTO active_app_count
        FROM job_applications
        WHERE job_id = p_job_id
        AND status IN ('pending', 'under_review', 'accepted');
        
        -- Check for payments (if payments table exists)
        SELECT CASE 
            WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'payments') 
            THEN (SELECT COUNT(*) FROM payments WHERE job_id = p_job_id)
            ELSE 0 
        END INTO payment_count;
        
        -- Check for reviews (if reviews table exists)
        SELECT CASE 
            WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'reviews') 
            THEN (SELECT COUNT(*) FROM reviews WHERE job_id = p_job_id)
            ELSE 0 
        END INTO review_count;
        
        -- Get assigned user name
        IF job_record.assigned_to IS NOT NULL THEN
            SELECT display_name INTO assigned_name
            FROM users
            WHERE id = job_record.assigned_to;
        END IF;
        
        -- Add warnings
        IF active_app_count > 0 THEN
            warning_list := array_append(warning_list, 
                active_app_count || ' active applications will be automatically rejected');
        END IF;
        
        IF assigned_name IS NOT NULL THEN
            warning_list := array_append(warning_list, 
                'Job is assigned to ' || assigned_name || ' - they will be notified');
        END IF;
        
        IF job_record.status = 'in_progress' THEN
            warning_list := array_append(warning_list, 
                'Job is currently in progress - this may disrupt ongoing work');
        END IF;
        
        IF job_record.status = 'completed' THEN
            warning_list := array_append(warning_list, 
                'Job has been completed - consider archiving instead of deleting');
        END IF;
        
        IF payment_count > 0 THEN
            warning_list := array_append(warning_list, 
                'Job has associated payment records that will be preserved');
        END IF;
        
        IF review_count > 0 THEN
            warning_list := array_append(warning_list, 
                'Job has reviews that will be preserved for user profiles');
        END IF;
        
        -- Add blockers for permanent deletion
        IF p_deletion_type = 'permanent' THEN
            IF job_record.status = 'completed' THEN
                blocker_list := array_append(blocker_list, 
                    'Completed jobs cannot be permanently deleted for audit and legal compliance');
                can_delete_result := FALSE;
            END IF;
            
            IF payment_count > 0 THEN
                blocker_list := array_append(blocker_list, 
                    'Jobs with payment records cannot be permanently deleted for financial compliance');
                can_delete_result := FALSE;
            END IF;
            
            IF job_record.status = 'in_progress' THEN
                blocker_list := array_append(blocker_list, 
                    'Jobs in progress cannot be permanently deleted - complete or cancel first');
                can_delete_result := FALSE;
            END IF;
        END IF;
    END IF;
    
    RETURN QUERY SELECT 
        can_delete_result,
        warning_list,
        blocker_list,
        app_count,
        active_app_count,
        assigned_name,
        payment_count > 0,
        review_count > 0;
END;
$$;

-- Create function to soft delete job with cleanup
CREATE OR REPLACE FUNCTION soft_delete_job(
    p_job_id UUID,
    p_reason TEXT DEFAULT NULL,
    p_user_id UUID DEFAULT NULL
)
RETURNS TABLE (
    success BOOLEAN,
    error_message TEXT,
    applications_affected INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    validation_result RECORD;
    affected_apps INTEGER := 0;
BEGIN
    -- Validate deletion
    SELECT * INTO validation_result
    FROM validate_job_deletion(p_job_id, 'soft')
    LIMIT 1;
    
    IF NOT validation_result.can_delete THEN
        RETURN QUERY SELECT FALSE, array_to_string(validation_result.blockers, ', '), 0;
        RETURN;
    END IF;
    
    -- Update job to soft deleted
    UPDATE jobs
    SET 
        deleted_at = NOW(),
        status = 'deleted',
        deletion_reason = p_reason,
        deleted_by = p_user_id,
        updated_at = NOW()
    WHERE id = p_job_id;
    
    -- Update active applications
    UPDATE job_applications
    SET 
        status = 'rejected',
        feedback = COALESCE('Job was deleted. Reason: ' || p_reason, 'Job was deleted'),
        updated_at = NOW()
    WHERE job_id = p_job_id
    AND status IN ('pending', 'under_review', 'accepted');
    
    GET DIAGNOSTICS affected_apps = ROW_COUNT;
    
    -- Log the deletion
    INSERT INTO job_deletion_logs (job_id, action, reason, performed_by, metadata)
    VALUES (p_job_id, 'soft', p_reason, p_user_id, jsonb_build_object(
        'applications_affected', affected_apps,
        'deleted_at', NOW()
    ));
    
    RETURN QUERY SELECT TRUE, NULL::TEXT, affected_apps;
END;
$$;

-- Create function to restore soft deleted job
CREATE OR REPLACE FUNCTION restore_job(
    p_job_id UUID,
    p_user_id UUID DEFAULT NULL
)
RETURNS TABLE (
    success BOOLEAN,
    error_message TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    job_exists BOOLEAN := FALSE;
BEGIN
    -- Check if job exists and is soft deleted
    SELECT EXISTS(
        SELECT 1 FROM jobs 
        WHERE id = p_job_id 
        AND deleted_at IS NOT NULL
    ) INTO job_exists;
    
    IF NOT job_exists THEN
        RETURN QUERY SELECT FALSE, 'Deleted job not found';
        RETURN;
    END IF;
    
    -- Restore the job
    UPDATE jobs
    SET 
        deleted_at = NULL,
        status = 'active',
        deletion_reason = NULL,
        deleted_by = NULL,
        updated_at = NOW()
    WHERE id = p_job_id;
    
    -- Log the restoration
    INSERT INTO job_deletion_logs (job_id, action, reason, performed_by, metadata)
    VALUES (p_job_id, 'restore', 'Job restored', p_user_id, jsonb_build_object(
        'restored_at', NOW()
    ));
    
    RETURN QUERY SELECT TRUE, NULL::TEXT;
END;
$$;

-- Create function to get deleted jobs
CREATE OR REPLACE FUNCTION get_deleted_jobs(
    p_limit INTEGER DEFAULT 50,
    p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
    id UUID,
    title TEXT,
    status job_status,
    creator_name TEXT,
    deleted_at TIMESTAMP WITH TIME ZONE,
    deleted_by_name TEXT,
    deletion_reason TEXT,
    applications_count BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        j.id,
        j.title,
        j.status,
        creator.display_name as creator_name,
        j.deleted_at,
        deleter.display_name as deleted_by_name,
        j.deletion_reason,
        COALESCE(app_counts.count, 0) as applications_count
    FROM jobs j
    LEFT JOIN users creator ON j.creator_id = creator.id
    LEFT JOIN users deleter ON j.deleted_by = deleter.id
    LEFT JOIN (
        SELECT job_id, COUNT(*) as count
        FROM job_applications
        GROUP BY job_id
    ) app_counts ON j.id = app_counts.job_id
    WHERE j.deleted_at IS NOT NULL
    ORDER BY j.deleted_at DESC
    LIMIT p_limit
    OFFSET p_offset;
END;
$$;

-- Create function to get job deletion history
CREATE OR REPLACE FUNCTION get_job_deletion_history(p_job_id UUID)
RETURNS TABLE (
    id UUID,
    action VARCHAR(20),
    reason TEXT,
    performed_by_name TEXT,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        jdl.id,
        jdl.action,
        jdl.reason,
        u.display_name as performed_by_name,
        jdl.metadata,
        jdl.created_at
    FROM job_deletion_logs jdl
    LEFT JOIN users u ON jdl.performed_by = u.id
    WHERE jdl.job_id = p_job_id
    ORDER BY jdl.created_at DESC;
END;
$$;

-- Create function to cleanup old deletion logs (older than 7 years for compliance)
CREATE OR REPLACE FUNCTION cleanup_old_deletion_logs()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM job_deletion_logs
    WHERE created_at < NOW() - INTERVAL '7 years';
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$;

-- Create trigger to prevent accidental permanent deletion of important jobs
CREATE OR REPLACE FUNCTION prevent_important_job_deletion()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    -- Prevent deletion of completed jobs with payments or reviews
    IF TG_OP = 'DELETE' THEN
        IF OLD.status = 'completed' THEN
            -- Check for payments or reviews (if tables exist)
            IF (EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'payments') AND
                EXISTS (SELECT 1 FROM payments WHERE job_id = OLD.id)) OR
               (EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'reviews') AND
                EXISTS (SELECT 1 FROM reviews WHERE job_id = OLD.id)) THEN
                RAISE EXCEPTION 'Cannot permanently delete completed job with payments or reviews';
            END IF;
        END IF;
        
        -- Log permanent deletion attempt
        INSERT INTO job_deletion_logs (job_id, action, reason, performed_by, metadata)
        VALUES (OLD.id, 'permanent', 'Job permanently deleted', 
                COALESCE(current_setting('app.current_user_id', true)::UUID, auth.uid()),
                jsonb_build_object('job_data', to_jsonb(OLD)));
    END IF;
    
    RETURN COALESCE(NEW, OLD);
END;
$$;

-- Create trigger for job deletion protection
DROP TRIGGER IF EXISTS trigger_prevent_important_job_deletion ON jobs;
CREATE TRIGGER trigger_prevent_important_job_deletion
    BEFORE DELETE ON jobs
    FOR EACH ROW
    EXECUTE FUNCTION prevent_important_job_deletion();

-- Enable RLS on job_deletion_logs
ALTER TABLE job_deletion_logs ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for job_deletion_logs
CREATE POLICY "Job creators can view deletion logs for their jobs" ON job_deletion_logs
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM jobs 
            WHERE id = job_deletion_logs.job_id 
            AND creator_id = auth.uid()
        )
        OR
        -- Also allow if job is deleted but user was the creator (stored in metadata)
        performed_by = auth.uid()
    );

CREATE POLICY "Admins can view all deletion logs" ON job_deletion_logs
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() 
            AND role = 'admin'
        )
    );

CREATE POLICY "System can insert deletion logs" ON job_deletion_logs
    FOR INSERT WITH CHECK (true);

-- Grant necessary permissions
GRANT SELECT ON job_deletion_logs TO authenticated;
GRANT EXECUTE ON FUNCTION validate_job_deletion(UUID, VARCHAR) TO authenticated;
GRANT EXECUTE ON FUNCTION soft_delete_job(UUID, TEXT, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION restore_job(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_deleted_jobs(INTEGER, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION get_job_deletion_history(UUID) TO authenticated;

-- Create view for active (non-deleted) jobs
CREATE OR REPLACE VIEW active_jobs AS
SELECT * FROM jobs
WHERE deleted_at IS NULL;

-- Grant access to the view
GRANT SELECT ON active_jobs TO authenticated;

-- Add comments for documentation
COMMENT ON TABLE job_deletion_logs IS 'Audit log for all job deletion and restoration activities';
COMMENT ON FUNCTION validate_job_deletion(UUID, VARCHAR) IS 'Validates whether a job can be deleted and returns warnings/blockers';
COMMENT ON FUNCTION soft_delete_job(UUID, TEXT, UUID) IS 'Soft deletes a job and handles related cleanup';
COMMENT ON FUNCTION restore_job(UUID, UUID) IS 'Restores a soft-deleted job';
COMMENT ON FUNCTION get_deleted_jobs(INTEGER, INTEGER) IS 'Returns paginated list of deleted jobs for admin/recovery';
COMMENT ON FUNCTION get_job_deletion_history(UUID) IS 'Returns complete deletion/restoration history for a job';

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_job_deletion_logs_composite ON job_deletion_logs(job_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_active ON jobs(id) WHERE deleted_at IS NULL;