CREATE TYPE creator_summary_type AS (total_applications BIGINT, jobs_with_applications BIGINT);

CREATE OR REPLACE FUNCTION get_creator_application_summary(p_creator_id UUID)
RETURNS creator_summary_type AS $$
DECLARE
    summary_result creator_summary_type;
BEGIN
    SELECT
        COALESCE(SUM(app_counts.application_count), 0),
        COALESCE(COUNT(DISTINCT app_counts.job_id) FILTER (WHERE app_counts.application_count > 0), 0)
    INTO
        summary_result.total_applications,
        summary_result.jobs_with_applications
    FROM (
        SELECT
            j.id as job_id,
            COUNT(a.id) as application_count
        FROM
            jobs j
        LEFT JOIN
            applications a ON j.id = a.job_id
        WHERE
            j.creator_id = p_creator_id
        GROUP BY
            j.id
    ) app_counts;

    RETURN summary_result;
END;
$$ LANGUAGE plpgsql;

-- Example of how the Edge function might receive it (the RPC call returns a single row with these fields):
-- SELECT total_applications, jobs_with_applications FROM get_creator_application_summary('some-creator-uuid'); 