import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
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

    const { data: { user: authUser }, error: authError } = await supabase.auth.getUser(authHeader);
    if (authError || !authUser) {
      return new Response(JSON.stringify({ error: 'Invalid user session' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 401,
      });
    }

    // Fetch the user record from the public.users table using auth_id
    const { data: userRecord, error: userRecordError } = await supabase
      .from('users')
      .select('*') // Select all columns from users table
      .eq('auth_id', authUser.id) // Query by auth_id linked to auth.users.id
      .single();

    if (userRecordError) {
      if (userRecordError.code === 'PGRST116') { // "single" row not found
        return new Response(JSON.stringify({ error: 'User profile not found in public.users' }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 404, 
        });
      }
      console.error('get-user-data: Error fetching user from public.users:', userRecordError);
      return new Response(JSON.stringify({ error: 'Database error fetching user profile', details: userRecordError.message }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      });
    }
    
    if (!userRecord) { // Should be redundant given PGRST116 check, but good for safety
        return new Response(JSON.stringify({ error: 'User profile not found in public.users (unexpected)' }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 404, 
        });
    }

    return new Response(JSON.stringify(userRecord), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error: any) {
    console.error('get-user-data: Unhandled error:', error);
    return new Response(JSON.stringify({ error: error.message || 'Unknown error' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
}); 