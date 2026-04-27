-- Filename: migrations/assign_job_function.sql

-- ============================================================
-- Migration: Create or Replace the assign_job Function and Assignment History Table
--
-- Purpose:
--   - Assign a job to a user, enforcing all business rules and validations.
--   - Prevent self-assignment by creators.
--   - Ensure jobs cannot be unassigned.
--   - Log assignment events for auditability.
--   - Restrict connectors to a maximum of 3 active jobs.
--
-- Assumptions:
--   - The 'users' table has at least: id (uuid), role (user_role or text).
--   - The 'jobs' table has: id (uuid), status (job_status enum: 'open', 'in_progress', 'completed', 'cancelled'), assigned_to (uuid), updated_at (timestamp), creator_id (uuid).
--   - The eligible role for assignment is 'connector'.
--   - The caller's user id is available via auth.uid() (Supabase convention).
--   - Maximum active jobs per connector is 3.
-- ============================================================

-- 0. Create the assignment_history table if it does not exist
CREATE TABLE IF NOT EXISTS assignment_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID NOT NULL,
    assigned_to UUID NOT NULL,
    assigned_by UUID NOT NULL,
    assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 1. Create or replace the assign_job function (production version)
CREATE OR REPLACE FUNCTION assign_job(
    job_id UUID,
    assignee UUID
)
RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
    v_job RECORD;
    v_user RECORD;
    v_caller_id UUID;
    v_active_jobs INTEGER;
BEGIN
    -- 1. Fetch the job and validate existence
    SELECT * INTO v_job FROM jobs WHERE id = job_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Job with id % does not exist.', job_id
            USING ERRCODE = 'foreign_key_violation';
    END IF;

    -- 2. Ensure the job is open for assignment
    IF v_job.status IS DISTINCT FROM 'open' THEN
        RAISE EXCEPTION 'Job % is not open for assignment (current status: %).', job_id, v_job.status
            USING ERRCODE = 'check_violation';
    END IF;

    -- 3. Fetch the assignee user and validate existence
    SELECT * INTO v_user FROM users WHERE id = assignee;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'User with id % does not exist.', assignee
            USING ERRCODE = 'foreign_key_violation';
    END IF;

    -- 4. Validate the assignee's role (must be 'connector' or other permitted role)
    IF v_user.role::text NOT IN ('connector') THEN
        RAISE EXCEPTION 'User % is not eligible for assignment (role: %).', assignee, v_user.role
            USING ERRCODE = 'check_violation';
    END IF;

    -- 5. Prevent self-assignment by creators
    IF v_job.creator_id = assignee THEN
        RAISE EXCEPTION 'Creators cannot assign jobs to themselves.'
            USING ERRCODE = 'check_violation';
    END IF;

    -- 6. Restrict connectors to a maximum of 3 active jobs (status = 'in_progress')
    -- Note: job_status enum values are: 'open', 'in_progress', 'completed', 'cancelled'
    SELECT COUNT(*) INTO v_active_jobs
    FROM jobs
    WHERE assigned_to = assignee AND status = 'in_progress';
    IF v_active_jobs >= 3 THEN
        RAISE EXCEPTION 'User % already has the maximum number of active jobs (%).', assignee, v_active_jobs
            USING ERRCODE = 'check_violation';
    END IF;

    -- 7. Authorization: Only job creator can assign (no admin override)
    v_caller_id := auth.uid();
    IF v_caller_id IS DISTINCT FROM v_job.creator_id THEN
        RAISE EXCEPTION 'Not authorized to assign this job. Only the creator can assign.'
            USING ERRCODE = 'insufficient_privilege';
    END IF;

    -- 8. Perform the assignment: update assigned_to, status, and updated_at
    UPDATE jobs
    SET
        assigned_to = assignee,
        status = 'in_progress',
        updated_at = NOW()
    WHERE id = job_id;

    -- 9. Ensure the update affected exactly one row
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Failed to update job assignment for job %.', job_id
            USING ERRCODE = 'internal_error';
    END IF;

    -- 10. Log the assignment event in assignment_history
    INSERT INTO assignment_history (job_id, assigned_to, assigned_by)
    VALUES (job_id, assignee, v_caller_id);

    -- 11. Success: function completes with no error
END;
$$;

-- ============================================================
-- Notes:
-- - This function enforces all business rules for job assignment.
-- - Only users with the 'connector' role can be assigned jobs (expand as needed).
-- - Only jobs with status 'open' can be assigned.
-- - Only the job creator can perform the assignment.
-- - Creators cannot assign jobs to themselves.
-- - Connectors are limited to 3 active jobs (status = 'in_progress').
-- - All assignment events are logged in assignment_history.
-- - All errors are raised with clear messages and appropriate error codes.
-- - Update the eligible roles, limits, or logic as your business rules evolve.
-- ============================================================ 