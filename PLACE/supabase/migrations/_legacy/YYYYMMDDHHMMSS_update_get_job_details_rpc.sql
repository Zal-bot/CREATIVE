CREATE OR REPLACE FUNCTION get_job_details_with_skills(p_job_id UUID)
RETURNS TABLE (
    job_id UUID,
    title TEXT,
    description TEXT,
    min_budget NUMERIC,
    max_budget NUMERIC,
    deadline TIMESTAMPTZ,
    status job_status,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    creator_id UUID,
    assigned_to UUID,
    creator_username TEXT,
    skills TEXT[]
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        j.id AS job_id,
        j.title,
        j.description,
        j.min_budget,
        j.max_budget,
        j.deadline,
        j.status,
        j.created_at,
        j.updated_at,
        j.creator_id,
        j.assigned_to,
        u.username AS creator_username,
        ARRAY(
            SELECT s.skill_name
            FROM job_skills js
            JOIN skills s ON js.skill_id = s.id
            WHERE js.job_id = j.id
        ) AS skills
    FROM
        jobs j
    JOIN
        users u ON j.creator_id = u.id
    WHERE
        j.id = p_job_id;
END;
$$ LANGUAGE plpgsql; 