import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  try {
    const supabaseClient = createClient(
        Deno.env.get('SUPABASE_URL') ?? '', 
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const authHeader = req.headers.get('Authorization')?.split(' ')[1];
    if (!authHeader) {
      console.error('create-job: No authorization header');
      return new Response(JSON.stringify({ error: 'No authorization header' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 });
    }

    const { data: { user: authUser }, error: authError } = await supabaseClient.auth.getUser(authHeader);
    if (authError || !authUser) {
      console.error('create-job: Auth error or no auth user from token', authError);
      return new Response(JSON.stringify({ error: 'Invalid user session' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 });
    }

    const { data: userRecord, error: userRecordError } = await supabaseClient
      .from('users')
      .select('id, role') 
      .eq('auth_id', authUser.id) 
      .single();

    if (userRecordError || !userRecord) {
      console.error('create-job: User record not found in public.users or error fetching', userRecordError);
      const status = userRecordError?.code === 'PGRST116' ? 403 : 500; 
      return new Response(JSON.stringify({ error: 'User profile not found or not authorized' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status });
    }

    if (userRecord.role !== 'creator') {
      console.warn(`create-job: User ${authUser.id} (role: ${userRecord.role}) attempted to create job but is not a creator.`);
      return new Response(JSON.stringify({ error: 'Only creators can post jobs' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 });
    }

    const body = await req.json();
    const { title, description, min_budget, max_budget, deadline, skills, category /*, location, experience_required*/ } = body; 
    
    if (!title || !description || min_budget === undefined || max_budget === undefined || !deadline || !skills || !category ) {
        console.error('create-job: Missing required fields in request body', body);
        return new Response(JSON.stringify({ error: 'Missing required fields' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 });
    }
    if (min_budget < 0 || max_budget < min_budget) {
        return new Response(JSON.stringify({ error: 'Invalid budget range' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 });
    }

    let skillIdsToLink = [];
    let newSkillNamesToCreate = [];
    for (const skill of skills) {
      if (typeof skill === 'string' && /^[0-9a-fA-F-]{36}$/.test(skill)) { 
        skillIdsToLink.push(skill);
      } else if (skill && typeof skill.name === 'string') {
        newSkillNamesToCreate.push(skill.name.trim().toLowerCase());
      } else if (typeof skill === 'string') { 
        newSkillNamesToCreate.push(skill.trim().toLowerCase());
      }
    }

    if (newSkillNamesToCreate.length > 0) {
      const { data: existingSkillsByName, error: fetchExistingSkillsError } = await supabaseClient
        .from('skills')
        .select('id, name')
        .in('name', newSkillNamesToCreate);
      if (fetchExistingSkillsError) throw fetchExistingSkillsError;

      const existingNames = existingSkillsByName.map(s => s.name);
      skillIdsToLink.push(...existingSkillsByName.map(s => s.id));
      
      const trulyNewNames = newSkillNamesToCreate.filter(name => !existingNames.includes(name));
      if (trulyNewNames.length > 0) {
        const { data: insertedSkills, error: insertSkillsError } = await supabaseClient
          .from('skills')
          .insert(trulyNewNames.map(name => ({ name })))
          .select('id');
        if (insertSkillsError) throw insertSkillsError;
        skillIdsToLink.push(...insertedSkills.map(s => s.id));
      }
    }
    
    const finalSkillIds = [...new Set(skillIdsToLink)]; 
    if (finalSkillIds.length === 0) {
        return new Response(JSON.stringify({ error: 'At least one valid skill is required' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 });
    }

    const jobPayload = {
      creator_id: userRecord.id, 
      title,
      description,
      min_budget,
      max_budget,
      deadline,
      category,
      // location: location || null, // Removed location from payload
      // experience_required: experience_required || null, // Ensure this is also still removed
      status: 'open' 
    };
    console.log('create-job: Job payload:', jobPayload);

    const { data: job, error: jobError } = await supabaseClient
      .from('jobs')
      .insert(jobPayload)
      .select('id')
      .single();

    if (jobError || !job) {
      console.error('create-job: Failed to create job', jobError);
      return new Response(JSON.stringify({ error: 'Failed to create job', details: jobError?.message }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 });
    }
    console.log('create-job: Job created successfully with ID:', job.id);

    const jobSkillsPayload = finalSkillIds.map((skill_id) => ({
        job_id: job.id,
        skill_id
      }));
    const { error: jobSkillsError } = await supabaseClient.from('job_skills').insert(jobSkillsPayload);
    
    if (jobSkillsError) {
      console.error(`create-job: Failed to assign skills to job ${job.id}. Attempting to rollback job creation.`, jobSkillsError);
      await supabaseClient.from('jobs').delete().eq('id', job.id); 
      return new Response(JSON.stringify({ error: 'Failed to assign skills to job, job creation rolled back.', details: jobSkillsError.message }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 });
    }
    console.log(`create-job: Skills assigned to job ${job.id}`);

    return new Response(JSON.stringify({ success: true, job_id: job.id }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 201 }); 
  } catch (error: any) {
    console.error('create-job: Unhandled error in main try-catch', error);
    return new Response(JSON.stringify({ error: error.message || 'Unknown error' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 });
  }
}); 