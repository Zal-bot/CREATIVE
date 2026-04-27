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
      console.error('manage-reviews: No authorization header');
      return new Response(JSON.stringify({ error: 'No authorization header' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 });
    }

    const { data: { user: authUser }, error: authError } = await supabase.auth.getUser(authHeader);
    if (authError || !authUser) {
      console.error('manage-reviews: Auth error or no auth user from token', authError);
      return new Response(JSON.stringify({ error: 'Invalid user session' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 });
    }
    
    const { data: reviewerUserRecord, error: reviewerUserError } = await supabase
        .from('users')
        .select('id, role')
        .eq('auth_id', authUser.id)
        .single();

    if (reviewerUserError || !reviewerUserRecord) {
        console.error('manage-reviews: Reviewer user record not found or error fetching.', reviewerUserError);
        return new Response(JSON.stringify({ error: 'Reviewer profile not found.' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 });
    }
    const reviewerId = reviewerUserRecord.id;

    if (req.method === 'POST') {
      const { job_id, reviewed_user_id, rating, comment, review_type } = await req.json();
      if (!job_id || !reviewed_user_id || rating === undefined || !review_type) {
        return new Response(JSON.stringify({ error: 'Missing required fields: job_id, reviewed_user_id, rating, review_type' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 });
      }
      if (rating < 1 || rating > 5) {
        return new Response(JSON.stringify({ error: 'Rating must be between 1 and 5' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 });
      }
      if (!['creator_reviewing_connector', 'connector_reviewing_creator'].includes(review_type)) {
          return new Response(JSON.stringify({ error: 'Invalid review_type' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 });
      }

      // Authorization: Ensure the reviewer is part of the job and in the correct role for the review_type
      const { data: jobData, error: jobError } = await supabase
        .from('jobs')
        .select('creator_id, assigned_to, status')
        .eq('id', job_id)
        .single();

      if (jobError || !jobData) {
        return new Response(JSON.stringify({ error: 'Job not found' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 404 });
      }

      let authorizedToReview = false;
      if (review_type === 'creator_reviewing_connector' && jobData.creator_id === reviewerId && jobData.assigned_to === reviewed_user_id) {
          authorizedToReview = true;
      } else if (review_type === 'connector_reviewing_creator' && jobData.assigned_to === reviewerId && jobData.creator_id === reviewed_user_id) {
          authorizedToReview = true;
      }
      
      // Optionally, only allow reviews for completed jobs
      // if (jobData.status !== 'completed') {
      //     return new Response(JSON.stringify({ error: 'Reviews can only be submitted for completed jobs' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 });
      // }

      if (!authorizedToReview) {
        return new Response(JSON.stringify({ error: 'You are not authorized to review this user for this job' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 });
      }
      
      // Check for existing review
      const { data: existingReview, error: existingReviewError } = await supabase
        .from('reviews')
        .select('id')
        .eq('job_id', job_id)
        .eq('reviewer_id', reviewerId)
        .eq('reviewed_user_id', reviewed_user_id)
        .eq('review_type', review_type)
        .maybeSingle();

      if (existingReviewError) throw existingReviewError;
      if (existingReview) {
          return new Response(JSON.stringify({ error: 'You have already submitted a review for this user on this job' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 409 });
      }


      const { data, error } = await supabase
        .from('reviews')
        .insert([{ job_id, reviewer_id: reviewerId, reviewed_user_id, rating, comment: comment || null, review_type }])
        .select();
      if (error) throw error;
      return new Response(JSON.stringify(data), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 201 });
    }

    // Implement GET, PUT, DELETE for reviews if needed based on reviewerId and ownership
    return new Response(JSON.stringify({ error: 'Method not supported' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 405 });

  } catch (error: any) {
    console.error('manage-reviews: Unhandled error:', error);
    return new Response(JSON.stringify({ error: error.message || 'Unknown error' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 });
  }
}); 