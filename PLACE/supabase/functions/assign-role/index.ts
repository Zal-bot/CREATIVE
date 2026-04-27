import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient, User } from 'https://esm.sh/@supabase/supabase-js@2.39.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface UserInsertPayload {
  auth_id: string;
  email?: string;
  role: string;
  display_name?: string;
  bio?: string;
  portfolio_url?: string;
  experience_level?: string;
  profile_image_url?: string;
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { role, display_name, bio, portfolio_url, experience_level, profile_image_url } = await req.json();
    const authHeader = req.headers.get('Authorization')?.split(' ')[1];
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'No authorization header' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 401,
      });
    }

    // Get the user from the token
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser(authHeader);
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'User not found' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 401,
      });
    }

    const authenticatedUserId = user.id;

    console.log(`Checking for existing user with id: ${authenticatedUserId}`);
    const { data: existingUser, error: existingUserError } = await supabaseClient
      .from('users')
      .select('id, role') 
      .eq('id', authenticatedUserId) 
      .single();

    if (existingUserError && existingUserError.code !== 'PGRST116') { 
        console.error('Error checking for existing user:', existingUserError);
        return new Response(JSON.stringify({ error: 'Database error checking for existing user', details: existingUserError.message }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 500,
        });
    }
    
    if (existingUser) {
      console.log('User found in public.users based on id:', existingUser);
      if (existingUser.role !== role) {
        console.log(`Updating role for user (id: ${authenticatedUserId}) from ${existingUser.role} to ${role}`);
        const { error: updateError } = await supabaseClient
          .from('users')
          .update({ role })
          .eq('id', authenticatedUserId); 
        if (updateError) {
          console.error('Failed to update user role:', updateError);
          return new Response(JSON.stringify({ error: 'Failed to update user role', details: updateError.message }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 500,
          });
        }
        return new Response(JSON.stringify({ success: true, updated: true, message: 'User already existed, role updated.' }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 200,
        });
      }
      return new Response(JSON.stringify({ success: true, updated: false, message: 'User already existed, role is current.' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });
    }

    console.log(`User not found with id: ${authenticatedUserId}, proceeding to insert.`);
    const insertPayload: UserInsertPayload = {
      auth_id: authenticatedUserId,
      email: user.email,
      role,
    };
    if (display_name) insertPayload.display_name = display_name;
    if (bio) insertPayload.bio = bio;
    if (portfolio_url) insertPayload.portfolio_url = portfolio_url;
    if (experience_level) insertPayload.experience_level = experience_level;
    if (profile_image_url) insertPayload.profile_image_url = profile_image_url;
    
    console.log('assign-role: Attempting to insert user with payload:', insertPayload);

    const { data: newUserData, error: insertError } = await supabaseClient
      .from('users')
      .insert(insertPayload)
      .select('id, role, email')
      .single();

    if (insertError) {
      console.error('assign-role: Failed to insert user into public.users:', insertError);
      return new Response(JSON.stringify({ error: 'Failed to insert user profile', details: insertError.message }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      });
    }

    if (!newUserData) {
      console.error('assign-role: Insert into public.users returned no data, though no explicit error. Payload was:', insertPayload);
      return new Response(JSON.stringify({ error: 'User profile creation failed silently after insert attempt.' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      });
    }

    console.log('assign-role: Successfully inserted user, returned data:', newUserData);

    return new Response(JSON.stringify({ success: true, message: 'User created/role assigned.', createdUser: newUserData }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (e: unknown) {
    let errorMessage = 'An unknown error occurred';
    if (e instanceof Error) {
      errorMessage = e.message;
    }
    console.error('assign-role: Unhandled error in try-catch block:', e);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
}); 