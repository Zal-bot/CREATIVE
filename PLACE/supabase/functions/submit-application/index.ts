import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

console.log("submit-application function initialized");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

async function submitApplication(supabase: SupabaseClient, jobId: string, details: string | undefined, authUserId: string) {
  // 1. Get the public profile ID of the authenticated user
  const { data: userProfile, error: userProfileError } = await supabase
    .from("users")
    .select("id") // Select the primary key of the public.users table
    .eq("auth_id", authUserId) // Match auth.users.id against the foreign key in public.users
    .single();

  if (userProfileError || !userProfile) {
    console.error("Error fetching user profile for auth user ID:", authUserId, userProfileError);
    return { data: null, error: { message: "User profile not found for authenticated user.", status: 403 } };
  }
  const publicUserId = userProfile.id;

  // 2. Check if the user has already applied for this job
  const { data: existingApplication, error: existingApplicationError } = await supabase
    .from("job_applications")
    .select("id")
    .eq("job_id", jobId)
    .eq("user_id", publicUserId)
    .maybeSingle(); // Use maybeSingle as it's okay if no application exists

  if (existingApplicationError) {
    console.error("Error checking for existing application:", existingApplicationError);
    return { data: null, error: { message: "Error checking for existing application.", status: 500 } };
  }

  if (existingApplication) {
    return { data: null, error: { message: "You have already applied for this job.", status: 409 } }; // 409 Conflict
  }
  
  // 3. Insert the new application
  const { data: newApplication, error: insertError } = await supabase
    .from("job_applications")
    .insert([{
      job_id: jobId,
      user_id: publicUserId, // Use the public profile ID
      details: details,
      status: "pending", // Default status
      // cover_letter and proposed_rate can be added if the form collects them
    }])
    .select()
    .single();

  if (insertError) {
    console.error("Error inserting application:", insertError);
    return { data: null, error: { message: "Failed to submit application.", details: insertError.message, status: 500 } };
  }

  return { data: newApplication, error: null };
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", // Use service role key for direct DB operations
      // If you want to use the user's token for RLS, you'd pass it here,
      // but for inserting into applications with a known user_id, service_role might be simpler
      // if RLS allows users to insert their own applications.
      // For now, let's assume service role is fine and RLS is set up accordingly or not restrictive on insert.
    );

    // Get auth user from token
    const authHeader = req.headers.get("Authorization")?.split(" ")[1];
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "No authorization header" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 401,
      });
    }
    const { data: { user: authUser }, error: authError } = await supabase.auth.getUser(authHeader);

    if (authError || !authUser) {
      console.error("Auth error:", authError);
      return new Response(JSON.stringify({ error: "Invalid user session" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 401,
      });
    }
    
    if (req.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 405,
      });
    }

    const body = await req.json();
    const { job_id, details } = body;

    if (!job_id) {
      return new Response(JSON.stringify({ error: "job_id is required" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 400,
      });
    }

    const { data, error } = await submitApplication(supabase, job_id, details, authUser.id);

    if (error) {
      return new Response(JSON.stringify({ error: error.message, details: error.details }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: error.status || 500,
      });
    }

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 201, // 201 Created
    });

  } catch (e: any) {
    console.error("Unhandled error in submit-application:", e);
    return new Response(JSON.stringify({ error: "Internal server error", details: e.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
}); 