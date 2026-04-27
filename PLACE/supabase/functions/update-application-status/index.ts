import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const allowedStatuses = ['pending', 'accepted', 'rejected', 'withdrawn']; // Added 'withdrawn'

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '' // Using SERVICE_ROLE_KEY
    );

    const authHeader = req.headers.get('Authorization')?.split(' ')[1];
    if (!authHeader) {
      console.error('update-application-status: No authorization header');
      return new Response(JSON.stringify({ error: 'No authorization header' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 });
    }

    const { data: { user: authUser }, error: authError } = await supabase.auth.getUser(authHeader);
    if (authError || !authUser) {
      console.error('update-application-status: Auth error or no auth user from token', authError);
      return new Response(JSON.stringify({ error: 'Invalid user session' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 });
    }

    // Get user record of the acting user from public.users table
    const { data: actingUserRecord, error: actingUserRecordError } = await supabase
      .from('users')
      .select('id, role') // Select id (PK) and role
      .eq('auth_id', authUser.id) // Query by auth_id
      .single();

    if (actingUserRecordError || !actingUserRecord) {
      console.error('update-application-status: Acting user record not found in public.users or error fetching', actingUserRecordError);
      const status = actingUserRecordError?.code === 'PGRST116' ? 403 : 500;
      return new Response(JSON.stringify({ error: 'User profile not found or not authorized' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status });
    }

    const body = await req.json();
    const { application_id, status: newStatus, feedback } = body;

    if (!application_id || !newStatus) {
      console.error('update-application-status: Missing application_id or status in request body');
      return new Response(JSON.stringify({ error: 'Missing application_id or status' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 });
    }
    if (!allowedStatuses.includes(newStatus)) {
      console.error(`update-application-status: Invalid status value: ${newStatus}`);
      return new Response(JSON.stringify({ error: 'Invalid status value' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 });
    }

    // Check that the application exists and get its details
    const { data: application, error: appError } = await supabase
      .from('job_applications')
      .select('id, user_id, job_id, status, jobs(creator_id)') // Fetch job's creator_id via join
      .eq('id', application_id)
      .single(); // Use single as application_id is PK

    if (appError || !application) {
      console.error(`update-application-status: Application ${application_id} not found or error fetching.`, appError);
      const status = appError?.code === 'PGRST116' ? 404 : 500;
      return new Response(JSON.stringify({ error: 'Application not found.' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status });
    }
    
    // Authorization:
    // Creator of the job can accept/reject.
    // Applicant (connector) can withdraw their own application if it's pending.
    const jobCreatorId = application.jobs?.creator_id;
    const applicantUserId = application.user_id;

    let authorized = false;
    if (actingUserRecord.role === 'creator' && jobCreatorId === actingUserRecord.id) {
        if (newStatus === 'accepted' || newStatus === 'rejected') {
            authorized = true;
        }
    } else if (actingUserRecord.role === 'connector' && applicantUserId === actingUserRecord.id) {
        if (newStatus === 'withdrawn' && application.status === 'pending') {
            authorized = true;
        }
    }

    if (!authorized) {
        console.warn(`update-application-status: User ${actingUserRecord.id} (role: ${actingUserRecord.role}) not authorized to update application ${application_id} to status ${newStatus}.`);
        return new Response(JSON.stringify({ error: 'You are not authorized to perform this action on this application.' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 });
    }
    
    // Business logic for status transitions (e.g., cannot re-accept a rejected application)
    if (application.status === 'accepted' && newStatus !== 'accepted') { // Or other specific rules
        // Potentially disallow changing from 'accepted' unless to specific states by specific roles
        console.warn(`update-application-status: Attempt to change already accepted application ${application_id}.`);
       // return new Response(JSON.stringify({ error: 'Application is already accepted and cannot be changed this way.' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 });
    }
     if (application.status === 'rejected' && newStatus !== 'rejected') {
        console.warn(`update-application-status: Attempt to change already rejected application ${application_id}.`);
       // return new Response(JSON.stringify({ error: 'Application is already rejected.' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 });
    }
     if (application.status === 'withdrawn' && newStatus !== 'withdrawn') {
        console.warn(`update-application-status: Attempt to change already withdrawn application ${application_id}.`);
       // return new Response(JSON.stringify({ error: 'Application is already withdrawn.' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 });
    }


    // Update application status
    const { data: updatedApp, error: updateError } = await supabase
      .from('job_applications')
      .update({ status: newStatus, feedback: feedback || null })
      .eq('id', application_id)
      .select()
      .single();

    if (updateError) {
      console.error(`update-application-status: Failed to update application ${application_id} status.`, updateError);
      return new Response(JSON.stringify({ error: 'Failed to update application status', details: updateError.message }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 });
    }

    // Side effects based on status
    if (newStatus === 'accepted') {
      // 1. Update job status to 'assigned' and set the assigned_to user
      const { error: jobUpdateError } = await supabase
        .from('jobs')
        .update({ 
          status: 'assigned', 
          assigned_to: applicantUserId,
          updated_at: new Date().toISOString()
        })
        .eq('id', application.job_id);

      if (jobUpdateError) {
        console.error(`update-application-status: Failed to update job status for job ${application.job_id}.`, jobUpdateError);
        // We continue anyway, but maybe log it
      }

      // 2. Reject all other pending/under_review applications for this job
      const { error: rejectError } = await supabase
        .from('job_applications')
        .update({ 
          status: 'rejected',
          feedback: 'Another candidate has been selected for this position.',
          updated_at: new Date().toISOString()
        })
        .eq('job_id', application.job_id)
        .neq('id', application_id)
        .in('status', ['pending', 'under_review']);

      if (rejectError) {
        console.error(`update-application-status: Failed to reject other applications for job ${application.job_id}.`, rejectError);
      }
    } else if (newStatus === 'withdrawn' && application.status === 'accepted') {
      // If an accepted application is withdrawn, reset the job to 'active'
      const { error: jobResetError } = await supabase
        .from('jobs')
        .update({ 
          status: 'active', 
          assigned_to: null,
          updated_at: new Date().toISOString()
        })
        .eq('id', application.job_id);
      
      if (jobResetError) {
        console.error(`update-application-status: Failed to reset job status for job ${application.job_id} after withdrawal.`, jobResetError);
      }
    }

    console.log(`update-application-status: Application ${application_id} status updated to ${newStatus} by user ${actingUserRecord.id}.`);
    return new Response(JSON.stringify({ 
      success: true, 
      message: `Application status updated to ${newStatus}.`,
      application: updatedApp
    }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 });
  } catch (error: any) {
    console.error('update-application-status: Unhandled error in main try-catch', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Unknown error' }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
}); 