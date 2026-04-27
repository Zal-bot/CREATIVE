import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient, SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.39.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

console.log('get-job-applications function initialized');

async function getApplicationsForJob(supabase: SupabaseClient, jobId: string, requestingAuthUserId: string) {
    // Step 1: Get the public profile ID of the authenticated user
    const { data: userProfile, error: userProfileError } = await supabase
        .from('users') // Assuming your public profiles table is named 'users'
        .select('id') // Select the primary key of the public.users table
        .eq('auth_id', requestingAuthUserId) // Match auth.users.id against the foreign key in public.users
        .single();

    if (userProfileError || !userProfile) {
        console.error('Error fetching user profile for auth user ID:', requestingAuthUserId, userProfileError);
        // It's possible the user is authenticated but doesn't have a profile yet,
        // or there's a genuine error.
        let message = 'User profile not found or an error occurred while fetching it.';
        if (userProfileError && userProfileError.code === 'PGRST116') { // PGRST116: "query returned no rows"
            message = 'Authenticated user does not have a corresponding profile.';
        }
        return { error: { message, details: userProfileError?.message, status: userProfileError?.code === 'PGRST116' ? 403 : 500 } };
    }
    const publicRequestingUserId = userProfile.id; // This is the ID from public.users

    // Step 2: Verify the authenticated user (via their public profile ID) is the creator of the job
    const { data: jobData, error: jobError } = await supabase
      .from('jobs')
      .select('id, creator_id') // creator_id here is the public.users.id
      .eq('id', jobId)
      .single();

    if (jobError) {
      console.error('Error fetching job:', jobError);
      if (jobError.code === 'PGRST116') { // query returned no rows
        return { error: { message: 'Job not found', status: 404 } };
      }
      return { error: { message: 'Failed to fetch job details', details: jobError.message, status: 500 } };
    }

    if (!jobData) { // Should be caught by jobError.code === 'PGRST116' mostly
        console.error('Job not found (safeguard, id):', jobId);
        return { error: { message: 'Job not found', status: 404 } };
    }
    
    // Step 3: Compare job's creator_id with the public profile ID of the requester
    if (jobData.creator_id !== publicRequestingUserId) {
      console.error('Forbidden: User is not the creator of this job. Job Creator ID (public.users.id):', jobData.creator_id, 'Requester Public Profile ID (public.users.id):', publicRequestingUserId);
      return { error: { message: 'Forbidden: You are not the creator of this job', status: 403 } };
    }
    console.log('User is authorized as job creator. Public User ID:', publicRequestingUserId);

    const { data: applications, error: appsError } = await supabase
      .from('job_applications')
      .select('*, applicant:users (id, display_name, email, profile_image_url, role)')
      .eq('job_id', jobId);

    if (appsError) {
      console.error('Error fetching applications:', appsError);
      return { error: { message: 'Failed to fetch applications', details: appsError.message, status: 500 } };
    }
    return { data: applications || [] };
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    const authHeader = req.headers.get('Authorization')?.split(' ')[1];
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'No authorization header' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 401,
      });
    }

    const { data: { user: authUser }, error: authError } = await supabase.auth.getUser(authHeader);
    if (authError || !authUser) {
      return new Response(JSON.stringify({ error: 'Invalid user session', details: authError?.message }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 401,
      });
    }
    const requestingAuthUserId = authUser.id;

    const url = new URL(req.url);
    const jobId = url.searchParams.get('job_id');
    if (!jobId) {
      return new Response(JSON.stringify({ error: 'Missing job_id query parameter' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      });
    }

    const result = await getApplicationsForJob(supabase, jobId, requestingAuthUserId);

    if (result.error) {
        return new Response(JSON.stringify({ error: result.error.message, details: result.error.details }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: result.error.status,
        });
    }

    return new Response(JSON.stringify(result.data), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error: any) {
    return new Response(
      JSON.stringify({ error: error.message || 'Unknown server error' }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
}); 