-- Application Status History Migration
-- Creates tables and functions for tracking application status changes

-- Create application status history table
CREATE TABLE IF NOT EXISTS application_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id UUID NOT NULL REFERENCES job_applications(id) ON DELETE CASCADE,
    old_status application_status NOT NULL,
    new_status application_status NOT NULL,
    changed_by UUID NOT NULL REFERENCES users(id),
    reason TEXT,
    feedback TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_application_status_history_application_id ON application_status_history(application_id);
CREATE INDEX IF NOT EXISTS idx_application_status_history_created_at ON application_status_history(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_application_status_history_changed_by ON application_status_history(changed_by);
CREATE INDEX IF NOT EXISTS idx_application_status_history_new_status ON application_status_history(new_status);

-- Create function to get application status history with user details
CREATE OR REPLACE FUNCTION get_application_status_history_with_users(p_application_id UUID)
RETURNS TABLE (
    id UUID,
    application_id UUID,
    old_status application_status,
    new_status application_status,
    changed_by UUID,
    changed_by_name TEXT,
    reason TEXT,
    feedback TEXT,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        ash.id,
        ash.application_id,
        ash.old_status,
        ash.new_status,
        ash.changed_by,
        u.display_name as changed_by_name,
        ash.reason,
        ash.feedback,
        ash.metadata,
        ash.created_at
    FROM application_status_history ash
    JOIN users u ON ash.changed_by = u.id
    WHERE ash.application_id = p_application_id
    ORDER BY ash.created_at DESC;
END;
$$;

-- Create function to automatically log status changes
CREATE OR REPLACE FUNCTION log_application_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    current_user_id UUID;
BEGIN
    -- Get the current user ID (this would be set by the application)
    current_user_id := COALESCE(
        current_setting('app.current_user_id', true)::UUID,
        auth.uid()
    );
    
    -- Only log if status actually changed
    IF OLD.status IS DISTINCT FROM NEW.status THEN
        INSERT INTO application_status_history (
            application_id,
            old_status,
            new_status,
            changed_by,
            reason,
            created_at
        ) VALUES (
            NEW.id,
            OLD.status,
            NEW.status,
            current_user_id,
            COALESCE(NEW.status_change_reason, 'Status updated'),
            NOW()
        );
        
        -- Clear the reason field after logging
        NEW.status_change_reason := NULL;
    END IF;
    
    RETURN NEW;
END;
$$;

-- Create trigger to automatically log status changes
DROP TRIGGER IF EXISTS trigger_log_application_status_change ON job_applications;
CREATE TRIGGER trigger_log_application_status_change
    BEFORE UPDATE ON job_applications
    FOR EACH ROW
    EXECUTE FUNCTION log_application_status_change();

-- Add status_change_reason column to job_applications if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'job_applications' 
        AND column_name = 'status_change_reason'
    ) THEN
        ALTER TABLE job_applications ADD COLUMN status_change_reason TEXT;
    END IF;
END $$;

-- Create function to get application status statistics
CREATE OR REPLACE FUNCTION get_application_status_stats(p_application_id UUID)
RETURNS TABLE (
    total_changes INTEGER,
    time_in_current_status_hours INTEGER,
    status_durations JSONB
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    current_status application_status;
    current_status_start TIMESTAMP WITH TIME ZONE;
    status_duration_data JSONB := '{}';
    change_record RECORD;
    prev_timestamp TIMESTAMP WITH TIME ZONE;
    duration_hours INTEGER;
BEGIN
    -- Get current application status
    SELECT status INTO current_status
    FROM job_applications
    WHERE id = p_application_id;
    
    -- Get status history ordered by creation time
    prev_timestamp := NOW();
    
    FOR change_record IN (
        SELECT new_status, created_at
        FROM application_status_history
        WHERE application_id = p_application_id
        ORDER BY created_at DESC
    ) LOOP
        -- Calculate duration in this status
        duration_hours := EXTRACT(EPOCH FROM (prev_timestamp - change_record.created_at)) / 3600;
        
        -- Add to status durations
        status_duration_data := jsonb_set(
            status_duration_data,
            ARRAY[change_record.new_status::TEXT],
            COALESCE(status_duration_data->change_record.new_status::TEXT, '0'::JSONB) + duration_hours::TEXT::JSONB
        );
        
        prev_timestamp := change_record.created_at;
        
        -- Set current status start time for the first (most recent) record
        IF current_status_start IS NULL THEN
            current_status_start := change_record.created_at;
        END IF;
    END LOOP;
    
    RETURN QUERY
    SELECT 
        (SELECT COUNT(*)::INTEGER FROM application_status_history WHERE application_id = p_application_id) as total_changes,
        COALESCE(EXTRACT(EPOCH FROM (NOW() - current_status_start)) / 3600, 0)::INTEGER as time_in_current_status_hours,
        status_duration_data as status_durations;
END;
$$;

-- Create function to get applications with recent status changes
CREATE OR REPLACE FUNCTION get_recent_application_status_changes(
    p_hours_back INTEGER DEFAULT 24,
    p_job_id UUID DEFAULT NULL
)
RETURNS TABLE (
    application_id UUID,
    job_id UUID,
    job_title TEXT,
    applicant_name TEXT,
    applicant_email TEXT,
    old_status application_status,
    new_status application_status,
    changed_by_name TEXT,
    reason TEXT,
    feedback TEXT,
    created_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        ash.application_id,
        ja.job_id,
        j.title as job_title,
        u_applicant.display_name as applicant_name,
        u_applicant.email as applicant_email,
        ash.old_status,
        ash.new_status,
        u_changer.display_name as changed_by_name,
        ash.reason,
        ash.feedback,
        ash.created_at
    FROM application_status_history ash
    JOIN job_applications ja ON ash.application_id = ja.id
    JOIN jobs j ON ja.job_id = j.id
    JOIN users u_applicant ON ja.user_id = u_applicant.id
    JOIN users u_changer ON ash.changed_by = u_changer.id
    WHERE ash.created_at >= NOW() - (p_hours_back || ' hours')::INTERVAL
    AND (p_job_id IS NULL OR ja.job_id = p_job_id)
    ORDER BY ash.created_at DESC;
END;
$$;

-- Create function to clean up old status history (older than 2 years)
CREATE OR REPLACE FUNCTION cleanup_old_application_status_history()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM application_status_history
    WHERE created_at < NOW() - INTERVAL '2 years';
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$;

-- Enable RLS on application_status_history
ALTER TABLE application_status_history ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for application_status_history
CREATE POLICY "Users can view status history for their applications" ON application_status_history
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM job_applications ja
            WHERE ja.id = application_status_history.application_id
            AND ja.user_id = auth.uid()
        )
    );

CREATE POLICY "Job creators can view status history for their job applications" ON application_status_history
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM job_applications ja
            JOIN jobs j ON ja.job_id = j.id
            WHERE ja.id = application_status_history.application_id
            AND j.creator_id = auth.uid()
        )
    );

CREATE POLICY "System can insert status history" ON application_status_history
    FOR INSERT WITH CHECK (true);

-- Grant necessary permissions
GRANT SELECT ON application_status_history TO authenticated;
GRANT EXECUTE ON FUNCTION get_application_status_history_with_users(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_application_status_stats(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_recent_application_status_changes(INTEGER, UUID) TO authenticated;

-- Create indexes for better performance on common queries
CREATE INDEX IF NOT EXISTS idx_application_status_history_composite ON application_status_history(application_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_application_status_history_recent ON application_status_history(created_at DESC) WHERE created_at >= NOW() - INTERVAL '7 days';

-- Add comments for documentation
COMMENT ON TABLE application_status_history IS 'Tracks all status changes for job applications with timestamps and reasons';
COMMENT ON FUNCTION get_application_status_history_with_users(UUID) IS 'Returns complete status history for an application with user details';
COMMENT ON FUNCTION get_application_status_stats(UUID) IS 'Returns statistics about application status changes and durations';
COMMENT ON FUNCTION get_recent_application_status_changes(INTEGER, UUID) IS 'Returns recent status changes across applications with optional job filter';