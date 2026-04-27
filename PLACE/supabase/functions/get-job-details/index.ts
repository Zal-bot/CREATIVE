import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient, SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.39.0';

console.log('Get job details function up and running')

// Define corsHeaders directly
const corsHeaders = {
  'Access-Control-Allow-Origin': '*', // For development; restrict in production
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Function to create Supabase client (can be adapted from other functions)
const getSupabaseClient = (req: Request): SupabaseClient => {
  return createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    {
      global: {
        headers: { Authorization: req.headers.get('Authorization')! },
      },
    }
  );
};

serve(async (req: Request) => {
  // This is needed if you're planning to invoke your function from a browser.
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabase = getSupabaseClient(req)
    const { jobId } = await req.json()

    if (!jobId) {
      return new Response(JSON.stringify({ error: 'jobId is required' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      })
    }

    const { data, error: rpcError } = await supabase.rpc('get_job_details_with_skills', { p_job_id: jobId })

    if (rpcError) {
      console.error('Error fetching job details:', rpcError)
      return new Response(JSON.stringify({ error: rpcError.message }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500, // Or a more specific status if available from rpcError
      })
    }

    if (!data || data.length === 0) {
        return new Response(JSON.stringify({ error: 'Job not found' }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 404,
        });
    }

    // The RPC returns an array, even for a single job. We expect one job.
    const jobDetails = data[0];

    // Now, fetch the applications for the job
    const { data: applicationsData, error: applicationsError } = await supabase
      .from('job_applications')
      .select(`
        id,
        job_id,
        user_id,
        status,
        created_at,
        proposed_offer,
        cover_letter,
        profiles:user_id (
          full_name,
          avatar_url,
          email
        )
      `)
      .eq('job_id', jobId);

    if (applicationsError) {
      console.error('Error fetching applications:', applicationsError);
      return new Response(JSON.stringify({ error: applicationsError.message }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      });
    }

    // Combine job details and applications into a single response
    const responsePayload = {
      job: jobDetails,
      applications: applicationsData || [],
    };

    return new Response(JSON.stringify(responsePayload), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (e) {
    const error = e as Error;
    console.error('Unexpected error in get-job-details:', error)
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    })
  }
}) 