import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const authHeader = req.headers.get('Authorization')?.split(' ')[1];
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'No authorization header' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 401,
      });
    }

    const { data: { user }, error: userError } = await supabase.auth.getUser(authHeader);
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Invalid user session' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 401,
      });
    }

    // Get user profile and check role (now from 'users' table)
    const { data: creatorUser, error: profileError } = await supabase
      .from('users') // Changed from 'profiles' to 'users'
      .select('id, role')
      .eq('id', user.id) // user.id is from authenticated session (auth.users.id)
      .single();
    if (profileError || !creatorUser) {
      return new Response(JSON.stringify({ error: 'User record not found' }), { // Updated error message
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 403,
      });
    }
    if (creatorUser.role !== 'creator') {
      return new Response(JSON.stringify({ error: 'Only creators can assign jobs' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 403,
      });
    }

    const body = await req.json();
    const { job_id, connector_id, application_id } = body; // Expect application_id to reliably update the chosen application
    if (!job_id || !connector_id || !application_id) {
      return new Response(JSON.stringify({ error: 'Missing job_id, connector_id, or application_id' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      });
    }

    // Check that the specific application exists for this job and connector
    const { data: application, error: appError } = await supabase
      .from('applications')
      .select('id')
      .eq('id', application_id) // Use application_id directly
      .eq('job_id', job_id)
      .eq('user_id', connector_id)
      .maybeSingle();
    if (appError) {
      return new Response(JSON.stringify({ error: 'Failed to check application', details: appError.message }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      });
    }
    if (!application) {
      return new Response(JSON.stringify({ error: 'No matching application found for this connector, job, and application ID' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 404,
      });
    }

    const { error: transactionError } = await supabase.rpc('assign_job_to_connector_transaction', {
        p_job_id: job_id,
        p_connector_id: connector_id,
        p_application_id: application.id, 
      });
  
    if (transactionError) {
      console.error('Transaction error in assign_job_to_connector_transaction:', transactionError);
      return new Response(JSON.stringify({ error: 'Failed to assign job due to a transaction error', details: transactionError.message }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      });
    }

    return new Response(JSON.stringify({ success: true, message: 'Job assigned and application statuses updated.' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error: any) {
    return new Response(
      JSON.stringify({ error: error.message || 'Unknown error' }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
}); 