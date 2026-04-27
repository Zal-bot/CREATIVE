-- Additional Job Management Functions
-- This migration adds utility functions for job management operations

BEGIN;

-- Function to get job with application count
CREATE OR REPLACE FUNCTION get_job_with_applications(p_job_id UUID)
RETURNS TABLE (
    id UUID,
    title TEXT,
    description TEXT,
    status job_status,
    min_budget DECIMAL,
    max_budget DECIMAL,
    deadline TIMESTAMPTZ,
    job_length TEXT,
    requirements TEXT,
    location TEXT,
    skills TEXT[],
    creator_id UUID,
    assigned_to UUID,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    last_edited_at TIMESTAMPTZ,
    application_count BIGINT,
    pending_applications BIGINT,
    accepted_applications BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        j.id,
        j.title,
        j.description,
        j.status,
        j.min_budget,
        j.max_budget,
        j.deadline,
        j.job_length,
        j.requirements,
        j.location,
        j.skills,
        j.creator_id,
        j.assigned_to,
        j.created_at,
        j.updated_at,
        j.last_edited_at,
        COALESCE(app_stats.total_applications, 0) as application_count,
        COALESCE(app_stats.pending_applications, 0) as pending_applications,
        COALESCE(app_stats.accepted_applications, 0) as accepted_applications
    FROM jobs j
    LEFT JOIN (
        SELECT 
            job_id,
            COUNT(*) as total_applications,
            COUNT(*) FILTER (WHERE status = 'pending') as pending_applications,
            COUNT(*) FILTER (WHERE status = 'accepted') as accepted_applications
        FROM job_applications
        GROUP BY job_id
    ) app_stats ON j.id = app_stats.job_id
    WHERE j.id = p_job_id
    AND j.deleted_at IS NULL;
END;
$$ LANGUAGE plpgsql;

-- Function to get applications for a job with user details
CREATE OR REPLACE FUNCTION get_job_applications_with_profiles(p_job_id UUID)
RETURNS TABLE (
    id UUID,
    job_id UUID,
    user_id UUID,
    status application_status,
    proposed_rate DECIMAL,
    cover_letter TEXT,
    portfolio_links TEXT[],
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    user_display_name TEXT,
    user_bio TEXT,
    user_portfolio_url TEXT,
    user_experience_level experience_level,
    user_profile_image_url TEXT,
    user_completed_jobs_count INT,
    user_rating DECIMAL,
    user_skills TEXT[]
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        ja.id,
        ja.job_id,
        ja.user_id,
        ja.status,
        ja.proposed_rate,
        ja.cover_letter,
        ja.portfolio_links,
        ja.created_at,
        ja.updated_at,
        u.display_name,
        u.bio,
        u.portfolio_url,
        u.experience_level,
        u.profile_image_url,
        u.completed_jobs_count,
        u.rating,
        COALESCE(user_skill_names.skills, ARRAY[]::TEXT[]) as user_skills
    FROM job_applications ja
    JOIN users u ON ja.user_id = u.id
    LEFT JOIN (
        SELECT 
            us.user_id,
            array_agg(s.name) as skills
        FROM user_skills us
        JOIN skills s ON us.skill_id = s.id
        GROUP BY us.user_id
    ) user_skill_names ON u.id = user_skill_names.user_id
    WHERE ja.job_id = p_job_id
    ORDER BY ja.created_at DESC;
END;
$$ LANGUAGE plpgsql;

-- Function to get job status history with user details
CREATE OR REPLACE FUNCTION get_job_status_history_with_users(p_job_id UUID)
RETURNS TABLE (
    id UUID,
    job_id UUID,
    old_status job_status,
    new_status job_status,
    changed_by UUID,
    changed_by_name TEXT,
    reason TEXT,
    created_at TIMESTAMPTZ
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        jsh.id,
        jsh.job_id,
        jsh.old_status,
        jsh.new_status,
        jsh.changed_by,
        u.display_name as changed_by_name,
        jsh.reason,
        jsh.created_at
    FROM job_status_history jsh
    LEFT JOIN users u ON jsh.changed_by = u.id
    WHERE jsh.job_id = p_job_id
    ORDER BY jsh.created_at DESC;
END;
$$ LANGUAGE plpgsql;

-- Function to get job edit history with user details
CREATE OR REPLACE FUNCTION get_job_edit_history_with_users(p_job_id UUID)
RETURNS TABLE (
    id UUID,
    job_id UUID,
    field_name TEXT,
    old_value TEXT,
    new_value TEXT,
    edited_by UUID,
    edited_by_name TEXT,
    created_at TIMESTAMPTZ
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        jeh.id,
        jeh.job_id,
        jeh.field_name,
        jeh.old_value,
        jeh.new_value,
        jeh.edited_by,
        u.display_name as edited_by_name,
        jeh.created_at
    FROM job_edit_history jeh
    LEFT JOIN users u ON jeh.edited_by = u.id
    WHERE jeh.job_id = p_job_id
    ORDER BY jeh.created_at DESC;
END;
$$ LANGUAGE plpgsql;

-- Function to safely delete a job (with validation)
CREATE OR REPLACE FUNCTION delete_job_safely(p_job_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
    v_application_count INTEGER;
    v_job_status job_status;
BEGIN
    -- Check if job exists and get current status
    SELECT status INTO v_job_status
    FROM jobs
    WHERE id = p_job_id AND deleted_at IS NULL;
    
    IF v_job_status IS NULL THEN
        RAISE EXCEPTION 'Job not found or already deleted';
    END IF;
    
    -- Check for active applications
    SELECT COUNT(*) INTO v_application_count
    FROM job_applications
    WHERE job_id = p_job_id 
    AND status IN ('pending', 'under_review', 'accepted');
    
    IF v_application_count > 0 THEN
        RAISE EXCEPTION 'Cannot delete job with active applications. Please handle applications first.';
    END IF;
    
    -- Soft delete the job
    UPDATE jobs
    SET status = 'deleted',
        deleted_at = NOW(),
        updated_at = NOW()
    WHERE id = p_job_id;
    
    -- Update any remaining applications to expired
    UPDATE job_applications
    SET status = 'expired',
        updated_at = NOW()
    WHERE job_id = p_job_id
    AND status IN ('pending', 'under_review', 'rejected');
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- Function to get user's job dashboard data
CREATE OR REPLACE FUNCTION get_user_job_dashboard(p_user_id UUID)
RETURNS TABLE (
    user_role user_role,
    -- Creator stats
    active_jobs_count BIGINT,
    pending_jobs_count BIGINT,
    completed_jobs_count BIGINT,
    total_applications_received BIGINT,
    -- Connector stats
    applications_submitted BIGINT,
    applications_accepted BIGINT,
    jobs_completed BIGINT,
    -- Recent activity
    recent_jobs JSONB,
    recent_applications JSONB
) AS $$
DECLARE
    v_user_role user_role;
BEGIN
    -- Get user role
    SELECT role INTO v_user_role FROM users WHERE id = p_user_id;
    
    IF v_user_role = 'creator' THEN
        RETURN QUERY
        SELECT 
            v_user_role,
            -- Creator stats
            (SELECT COUNT(*) FROM jobs WHERE creator_id = p_user_id AND status = 'active' AND deleted_at IS NULL),
            (SELECT COUNT(*) FROM jobs WHERE creator_id = p_user_id AND status IN ('assigned', 'in_progress') AND deleted_at IS NULL),
            (SELECT COUNT(*) FROM jobs WHERE creator_id = p_user_id AND status = 'completed' AND deleted_at IS NULL),
            (SELECT COUNT(*) FROM job_applications ja JOIN jobs j ON ja.job_id = j.id WHERE j.creator_id = p_user_id),
            -- Connector stats (null for creators)
            NULL::BIGINT,
            NULL::BIGINT,
            NULL::BIGINT,
            -- Recent jobs
            (SELECT jsonb_agg(
                jsonb_build_object(
                    'id', j.id,
                    'title', j.title,
                    'status', j.status,
                    'created_at', j.created_at,
                    'application_count', COALESCE(app_count.count, 0)
                )
            ) FROM (
                SELECT j.*, ROW_NUMBER() OVER (ORDER BY j.created_at DESC) as rn
                FROM jobs j
                WHERE j.creator_id = p_user_id AND j.deleted_at IS NULL
            ) j
            LEFT JOIN (
                SELECT job_id, COUNT(*) as count
                FROM job_applications
                GROUP BY job_id
            ) app_count ON j.id = app_count.job_id
            WHERE j.rn <= 5),
            -- Recent applications (null for creators)
            NULL::JSONB;
    ELSE
        RETURN QUERY
        SELECT 
            v_user_role,
            -- Creator stats (null for connectors)
            NULL::BIGINT,
            NULL::BIGINT,
            NULL::BIGINT,
            NULL::BIGINT,
            -- Connector stats
            (SELECT COUNT(*) FROM job_applications WHERE user_id = p_user_id),
            (SELECT COUNT(*) FROM job_applications WHERE user_id = p_user_id AND status = 'accepted'),
            (SELECT COUNT(*) FROM jobs WHERE assigned_to = p_user_id AND status = 'completed'),
            -- Recent jobs (null for connectors)
            NULL::JSONB,
            -- Recent applications
            (SELECT jsonb_agg(
                jsonb_build_object(
                    'id', ja.id,
                    'job_id', ja.job_id,
                    'job_title', j.title,
                    'status', ja.status,
                    'created_at', ja.created_at,
                    'proposed_rate', ja.proposed_rate
                )
            ) FROM (
                SELECT ja.*, ROW_NUMBER() OVER (ORDER BY ja.created_at DESC) as rn
                FROM job_applications ja
                WHERE ja.user_id = p_user_id
            ) ja
            JOIN jobs j ON ja.job_id = j.id
            WHERE ja.rn <= 5);
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to update application status with validation
CREATE OR REPLACE FUNCTION update_application_status(
    p_application_id UUID,
    p_new_status application_status,
    p_reason TEXT DEFAULT NULL
) RETURNS BOOLEAN AS $$
DECLARE
    v_current_status application_status;
    v_job_id UUID;
    v_job_status job_status;
BEGIN
    -- Get current application status and job info
    SELECT ja.status, ja.job_id, j.status
    INTO v_current_status, v_job_id, v_job_status
    FROM job_applications ja
    JOIN jobs j ON ja.job_id = j.id
    WHERE ja.id = p_application_id;
    
    IF v_current_status IS NULL THEN
        RAISE EXCEPTION 'Application not found';
    END IF;
    
    -- Validate status transition
    CASE v_current_status
        WHEN 'pending' THEN
            IF p_new_status NOT IN ('under_review', 'accepted', 'rejected', 'withdrawn') THEN
                RAISE EXCEPTION 'Invalid status transition from pending to %', p_new_status;
            END IF;
        WHEN 'under_review' THEN
            IF p_new_status NOT IN ('accepted', 'rejected', 'withdrawn') THEN
                RAISE EXCEPTION 'Invalid status transition from under_review to %', p_new_status;
            END IF;
        WHEN 'accepted' THEN
            IF p_new_status NOT IN ('withdrawn') THEN
                RAISE EXCEPTION 'Invalid status transition from accepted to %', p_new_status;
            END IF;
        WHEN 'rejected' THEN
            RAISE EXCEPTION 'Cannot change status of rejected application';
        WHEN 'withdrawn' THEN
            RAISE EXCEPTION 'Cannot change status of withdrawn application';
        WHEN 'expired' THEN
            RAISE EXCEPTION 'Cannot change status of expired application';
    END CASE;
    
    -- Update the application status
    UPDATE job_applications
    SET status = p_new_status,
        updated_at = NOW()
    WHERE id = p_application_id;
    
    -- If accepting an application, handle job assignment
    IF p_new_status = 'accepted' THEN
        PERFORM assign_job_to_user(v_job_id, p_application_id);
    END IF;
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

COMMIT;