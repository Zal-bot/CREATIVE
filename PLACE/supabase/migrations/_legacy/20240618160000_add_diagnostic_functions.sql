-- Function to get job by ID with RLS bypass
CREATE OR REPLACE FUNCTION public.get_job_by_id(job_id uuid)
RETURNS SETOF jobs
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT * FROM jobs WHERE id = job_id;
$$;

-- Function to get job by ID with raw SQL
CREATE OR REPLACE FUNCTION public.get_job_direct(job_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result json;
BEGIN
  EXECUTE 'SELECT row_to_json(j) FROM (SELECT * FROM jobs WHERE id = $1) j' 
  USING job_id
  INTO result;
  
  RETURN result;
END;
$$;
