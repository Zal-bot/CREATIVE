import { createClient, SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.39.0';

// --- CORS Headers ---
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// --- Base Helper Interfaces ---
interface StatValue {
  month: string;
  value: number;
}

interface JobTypeValue {
  name: string;
  value: number;
}

// --- User Profile Interface ---
interface UserProfile {
  id: string;
  role: 'creator' | 'connector';
  display_name: string | null;
  email?: string;
  bio?: string | null;
  portfolio_url?: string | null;
  experience_level?: 'beginner' | 'intermediate' | 'expert' | null;
  profile_image_url?: string | null;
  auth_id?: string;
  created_at?: string;
  updated_at?: string;
  skills?: string[] | null;
  hourly_rate?: number | null;
  job_title?: string | null;
  timezone?: string | null;
  availability_status?: 'available' | 'unavailable' | 'limited' | null;
  rating?: number | null;
  completed_jobs_count?: number; // For Connector
  total_earnings?: number; // For Connector
  // Creator specific might be total_spent, etc.
  preferred_communication?: string[] | null;
  social_links?: {
    linkedin?: string | null;
    github?: string | null;
    twitter?: string | null;
    website?: string | null;
  };
  notification_preferences?: {
    email?: boolean;
    push?: boolean;
    job_alerts?: boolean;
    newsletter?: boolean;
  };
  payment_methods?: {
    bank_account?: {
      last_four?: string;
      bank_name?: string;
    };
    paypal_email?: string | null;
  };
  verification_status?: {
    email_verified?: boolean;
    phone_verified?: boolean;
    identity_verified?: boolean;
    payment_verified?: boolean;
  };
  settings?: {
    two_factor_auth?: boolean;
    show_contact_info?: boolean;
    show_earnings?: boolean;
    show_ratings?: boolean;
  };
  metadata?: Record<string, unknown>;
}

// --- Job and Application Interfaces ---
interface Job {
  id: string;
  creator_id: string;
  assigned_to?: string | null;
  title: string;
  description: string;
  status: 'active' | 'pending' | 'completed' | 'draft' | 'open' | 'in_progress' | 'cancelled' | string; // Allow string for flexibility if DB has other statuses
  min_budget?: number | null;
  max_budget?: number | null;
  deadline?: string | null;
  job_type?: string | null; // Or category
  created_at: string;
  updated_at: string | null;
  skills_required?: string[] | null;
  experience_level_required?: 'beginner' | 'intermediate' | 'expert' | null;
  rating?: number | null; // Rating given to the job/connector
  // For creator stats, we might look at applications count here
  applications?: { count: number }[]; // If fetched via join
  application_count?: { count: number }[] | number; // To handle both possible structures
  category?: string | null;
}

interface Application {
  id: string;
  job_id: string;
  user_id: string; // Connector's user_id
  status: 'under_review' | 'rejected' | 'accepted' | 'withdrawn' | 'completed' | string; // Allow string
  proposal: string;
  bid_amount?: number | null;
  estimated_days?: number | null;
  created_at: string;
  updated_at: string | null;
  // Potentially include job details if fetched via join
  jobs?: Job & { creator_profile?: { display_name: string | null, profile_image_url: string | null } };
}

// --- Stats Interfaces ---
interface ActiveJobStats {
  total_count: number;
  new_applications_count: number; // For creator: new applications on their active jobs
  nearing_deadline_count: number;
  avg_time_unassigned_hours: number;
}

interface PendingJobStats { // Jobs creator has posted that are awaiting action/assignment
  total_count: number;
  nearing_deadline_count: number;
  exceeded_deadline_count: number;
  avg_duration_pending_days: number;
}

interface CompletedJobStats {
  total_count: number;
  avg_completion_time_days: number;
  total_earnings: number; // For creator: total_spent; For connector: total_earned
  avg_rating: number;
}

interface BaseStats {
  monthlyData: StatValue[];
  jobTypeData: JobTypeValue[];
}

interface CreatorStats extends BaseStats {
  active_jobs: ActiveJobStats;
  pending_jobs: PendingJobStats;
  completed_jobs: CompletedJobStats;
  totalApplications?: number; // Total applications received on all their jobs
  openJobs?: number; // Fallback: active_jobs.total_count
  projectsInProgress?: number; // Fallback: pending_jobs.total_count (or assigned active jobs)
  totalSpent?: number; // Fallback: completed_jobs.total_earnings
  chartMonthlySpendingData?: StatValue[];
  chartJobCategoryData?: JobTypeValue[];
  trendAnalysisData_JobStatus?: JobStatusTrendPoint[];
}

interface JobStatusTrendPoint {
  date: string; // YYYY-MM-DD
  active: number;
  pending: number;
  delayed: number;
  completed: number;
}

interface DeadlineUrgencyStats {
  green: number;
  amber: number;
  red: number;
  total: number;
}

interface ApplicationStatusStats {
  under_review: number;
  rejected: number;
  // Potentially accepted, withdrawn etc.
}

interface ConnectorPerformanceStats {
  avg_rating_completed: number | null;
  avg_completion_time_hours: number | null;
  performance_trend_indicator: 'up' | 'down' | 'neutral' | null;
}

// --- Chart Data Interfaces (Placeholders, to be refined based on actual data needs) ---
interface AvailableJobsChartData {
  by_category: JobTypeValue[];
}

interface ApplicationConversionFunnelData {
  submitted_count: number;
  accepted_count: number;
  completed_count: number;
  delayed_completion_count: number;
  by_category: Array<{
    category: string;
    submitted_count: number;
    accepted_count: number;
    completed_count: number;
    delayed_completion_count: number;
  }>;
}

interface AvgDeliverableTimeTrendData {
  time_series: Array<{ date: string; avg_time_hours: number; category?: string }>;
}

interface ConnectorStats extends BaseStats {
  appliedJobs?: number;
  assignedJobs?: number; // Actively assigned jobs
  completedJobs?: number; // Connector's completed jobs
  totalEarnings?: number; // Connector's total earnings

  available_jobs_summary?: DeadlineUrgencyStats;
  active_applications_summary?: ApplicationStatusStats;
  active_assignments_summary?: DeadlineUrgencyStats; // Deadlines for jobs assigned to connector
  performance_summary?: ConnectorPerformanceStats;

  available_jobs_chart_data?: AvailableJobsChartData;
  application_conversion_funnel_data?: ApplicationConversionFunnelData;
  avg_deliverable_time_trend_data?: AvgDeliverableTimeTrendData;
}

// --- Combined Dashboard Data Interfaces ---
interface BaseDashboardData {
  user: UserProfile;
  stats?: CreatorStats | ConnectorStats; // This will be narrowed down
  created_jobs?: Job[]; // For Creator
  applied_jobs?: Application[]; // For Connector (applications they made)
  assigned_jobs?: Job[]; // For Connector (jobs assigned to them)
  // applications_summary might be for creator: summary of apps on their jobs
  applications_summary?: { total_applications: number }; 
}

// Role-specific dashboard data types for clarity in handleDashboardData
interface CreatorDashboardData extends BaseDashboardData {
  stats: CreatorStats;
  created_jobs: Job[];
  // Potentially applications received on their jobs
}

interface ConnectorDashboardData extends BaseDashboardData {
  stats: ConnectorStats;
  applied_jobs: Application[]; // Applications connector has made
  assigned_jobs: Job[]; // Jobs assigned to connector
}

// For initializing stats object before role-specific logic
type InitialStats = Partial<BaseStats>;

// --- Helper Functions ---
function _getDeadlineUrgency(deadline: string | null | undefined): 'green' | 'amber' | 'red' | 'none' {
  if (!deadline) return 'none';
  const now = new Date();
  const deadlineDate = new Date(deadline);
  const hoursRemaining = (deadlineDate.getTime() - now.getTime()) / (1000 * 60 * 60);

  if (hoursRemaining < 0) return 'red'; // Past deadline
  if (hoursRemaining <= 72) return 'amber'; // 0-72 hours remaining
  return 'green'; // 72+ hours remaining
}

function _getMonthName(monthIndex: number): string {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return months[monthIndex];
}

// Helper to safely get application count from the joined table
function getApplicationCount(job: { application_count?: { count: number }[] | null }): number {
  if (Array.isArray(job.application_count) && job.application_count.length > 0 && job.application_count[0]) {
    return job.application_count[0].count || 0;
  }
  return 0;
}

// --- Main Request Handler ---
const handleRequest = async (req: Request): Promise<Response> => {
  // Set CORS headers
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };

  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    console.log('Request received:', {
      method: req.method,
      url: req.url,
      headers: Object.fromEntries(req.headers.entries())
    });

    // Check for authorization header
    const authHeader = req.headers.get('authorization') || req.headers.get('Authorization');
    if (!authHeader) {
      console.error('No authorization header found');
      return new Response(
        JSON.stringify({ error: 'Authorization header is required' }),
        { 
          status: 401, 
          headers: { 
            'Content-Type': 'application/json',
            ...corsHeaders 
          } 
        }
      );
    }

    // Log the auth header (without the token for security)
    console.log('Auth header present, creating Supabase client');
    
    // Create a Supabase client with the service role key and the provided auth token
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') || '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '',
      {
        global: {
          headers: {
            Authorization: authHeader,
          },
        },
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false
        }
      }
    );

    console.log('Supabase client created, getting user from token');

    // Get the user from the token
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
    
    if (userError || !user) {
      console.error('Error getting user from token:', userError?.message);
      return new Response(
        JSON.stringify({ 
          error: 'Invalid or expired token',
          details: userError?.message 
        }),
        { 
          status: 401, 
          headers: { 
            'Content-Type': 'application/json',
            ...corsHeaders 
          } 
        }
      );
    }

    console.log('User authenticated:', { userId: user.id, email: user.email });
    
    // Parse the request body
    let requestBody;
    try {
      requestBody = await req.json();
      console.log('Request body:', JSON.stringify(requestBody, null, 2));
    } catch (parseError) {
      console.error('Error parsing request body:', parseError);
      return new Response(
        JSON.stringify({ error: 'Invalid request body' }),
        { 
          status: 400, 
          headers: { 
            'Content-Type': 'application/json',
            ...corsHeaders 
          } 
        }
      );
    }
    
    const { userId, userRole } = requestBody;

    if (!userId || !userRole) {
      console.error('Missing required fields in request body');
      return new Response(
        JSON.stringify({ 
          error: 'Missing required fields: userId and userRole are required',
          received: { userId, userRole }
        }),
        { 
          status: 400, 
          headers: { 
            'Content-Type': 'application/json',
            ...corsHeaders 
          } 
        }
      );
    }

    // Fetch user profile from 'users' table
    const { data: userProfile, error: profileError } = await supabaseClient
      .from('users')
      .select('*')
      .eq('id', userId) // Use the userId from the request body
      .single();
    
    // Verify the user exists and the auth_id matches
    if (!userProfile || userProfile.auth_id !== user.id) {
      console.error('User profile not found or auth_id mismatch', { 
        requestedUserId: userId,
        authUserId: user.id,
        profileAuthId: userProfile?.auth_id 
      });
      return new Response(
        JSON.stringify({ 
          error: 'User not found or unauthorized',
          details: 'The requested user profile does not match the authenticated user'
        }),
        { 
          status: 403,
          headers: { 
            'Content-Type': 'application/json',
            ...corsHeaders 
          } 
        }
      );
    }

    if (profileError || !userProfile) {
      console.error('Error fetching user profile:', profileError?.message);
      return new Response(
        JSON.stringify({ 
          error: 'User profile not found',
          details: profileError?.message || 'No profile found for this user'
        }),
        { 
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }
    
    // Ensure the requested user matches the authenticated user
    if (userProfile.id !== userId) {
      console.error('User ID mismatch:', { requested: userId, authenticated: userProfile.id });
      return new Response(
        JSON.stringify({ 
          error: 'Unauthorized',
          details: 'You can only access your own dashboard'
        }),
        { 
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Ensure role is valid
    if (userRole !== 'creator' && userRole !== 'connector') {
      console.error('Invalid user role:', userRole, 'for user_id:', userProfile.id);
      return new Response(
        JSON.stringify({ 
          error: 'Invalid user role', 
          details: `User role '${userRole}' is not supported.`
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    console.log('User profile found:', userProfile.id, 'Role:', userRole);
    
    // Update the user profile with the requested role
    const finalUserProfile = {
      ...userProfile,
      role: userRole
    };

    // Process the dashboard data
    return await handleDashboardData(finalUserProfile as UserProfile, supabaseClient);

  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error('Unknown error in request handler:', err.message, { stack: err.stack });
    return new Response(
      JSON.stringify({ 
        error: 'Error fetching dashboard data', 
        details: `An unexpected error occurred: ${err.message}`
      }),
      { 
        status: 500, 
        headers: { 
          'Content-Type': 'application/json',
          ...corsHeaders 
        } 
      }
    );
  }
};

// --- Dashboard Data Logic ---
async function handleDashboardData(userRecord: UserProfile, supabaseClient: SupabaseClient): Promise<Response> {
  console.log(`Handling dashboard data for user: ${userRecord.id}, role: ${userRecord.role}`);
  
  // Initialize with BaseDashboardData structure and then narrow down
  let dashboardData: CreatorDashboardData | ConnectorDashboardData;

  try {
    if (userRecord.role === 'creator') {
      // --- Creator Logic ---
      console.log('Fetching data for creator:', userRecord.id);
      
      const { data: created_jobs, error: jobsError } = await supabaseClient
        .from('jobs')
        .select('*, application_count:job_applications(count)')
        .eq('creator_id', userRecord.id);

      if (jobsError) {
        console.error('Error fetching created jobs:', jobsError.message);
        throw jobsError;
      }
      console.log(`Fetched ${created_jobs?.length || 0} created jobs.`);

      const initialStats: CreatorStats = {
        active_jobs: { total_count: 0, new_applications_count: 0, nearing_deadline_count: 0, avg_time_unassigned_hours: 0 },
        pending_jobs: { total_count: 0, nearing_deadline_count: 0, exceeded_deadline_count: 0, avg_duration_pending_days: 0 },
        completed_jobs: { total_count: 0, avg_completion_time_days: 0, total_earnings: 0, avg_rating: 0 },
        monthlyData: [],
        jobTypeData: [],
        totalApplications: 0,
      };

      const creatorStats = (created_jobs || []).reduce((stats, job) => {
        const appCount = getApplicationCount(job);
        stats.totalApplications = (stats.totalApplications || 0) + appCount;

        if (['active', 'open', 'in_progress'].includes(job.status)) {
          stats.active_jobs.total_count++;
          stats.active_jobs.new_applications_count += appCount;
          const urgency = _getDeadlineUrgency(job.deadline);
          if (urgency === 'amber' || urgency === 'red') {
            stats.active_jobs.nearing_deadline_count++;
          }
        } else if (job.status === 'pending') {
          stats.pending_jobs.total_count++;
          const urgency = _getDeadlineUrgency(job.deadline);
          if (urgency === 'red') stats.pending_jobs.exceeded_deadline_count++;
          else if (urgency === 'amber') stats.pending_jobs.nearing_deadline_count++;
        } else if (job.status === 'completed') {
          stats.completed_jobs.total_count++;
          stats.completed_jobs.total_earnings += job.max_budget || job.min_budget || 0;
          if (job.rating) {
            stats.completed_jobs.avg_rating = (stats.completed_jobs.avg_rating * (stats.completed_jobs.total_count - 1) + job.rating) / stats.completed_jobs.total_count;
          }
        }
        return stats;
      }, initialStats);
      
      creatorStats.openJobs = creatorStats.active_jobs.total_count;
      creatorStats.projectsInProgress = creatorStats.pending_jobs.total_count;
      creatorStats.totalSpent = creatorStats.completed_jobs.total_earnings;

      dashboardData = {
        user: userRecord,
        stats: creatorStats,
        created_jobs: created_jobs || [],
      } as CreatorDashboardData;

    } else if (userRecord.role === 'connector') {
      // --- Connector Logic ---
      console.log('Fetching data for connector:', userRecord.id);

      // Fetch jobs applied to by the connector
      const { data: appliedApplications, error: appliedError } = await supabaseClient
        .from('job_applications')
        .select('*, jobs(*, creator_profile:users!creator_id(display_name, profile_image_url))') // Fetch related job and creator info
        .eq('user_id', userRecord.id);

      if (appliedError) {
        console.error('Error fetching applied jobs:', appliedError.message);
        throw appliedError;
      }
      console.log(`Fetched ${appliedApplications?.length || 0} applied applications.`);

      // Fetch jobs assigned to the connector
            const { data: assignedJobs, error: assignedError } = await supabaseClient
        .from('jobs')
        .select('*')
        .eq('assigned_to', userRecord.id);

      if (assignedError) {
        console.error('Error fetching assigned jobs:', assignedError.message);
        throw assignedError;
      }
      console.log(`Fetched ${assignedJobs?.length || 0} assigned jobs.`);

      // Initialize connector stats
      const connectorStats: ConnectorStats = {
        appliedJobs: appliedApplications?.length || 0,
        assignedJobs: 0, // Will count active assignments
        completedJobs: 0,
        totalEarnings: 0,
        monthlyData: [], // Placeholder
        jobTypeData: [],   // Placeholder
        available_jobs_summary: { green: 0, amber: 0, red: 0, total: 0 }, // Placeholder
        active_applications_summary: { under_review: 0, rejected: 0 },
        active_assignments_summary: { green: 0, amber: 0, red: 0, total: 0 },
        performance_summary: { avg_rating_completed: null, avg_completion_time_hours: null, performance_trend_indicator: null }, // Placeholder
      };

      if (appliedApplications) {
        appliedApplications.forEach((app: Application) => {
          if (app.status === 'under_review') connectorStats.active_applications_summary!.under_review++;
          else if (app.status === 'rejected') connectorStats.active_applications_summary!.rejected++;
          // TODO: Populate jobTypeData based on categories of jobs applied to
        });
      }

      if (assignedJobs) {
        assignedJobs.forEach((job: Job) => {
          if (job.status === 'completed') {
            connectorStats.completedJobs!++;
            connectorStats.totalEarnings! += job.min_budget || 0; // Or actual earned amount
            // TODO: Calculate avg_rating_completed, avg_completion_time_hours for performance_summary
          } else if (job.status === 'active' || job.status === 'in_progress') {
            connectorStats.assignedJobs!++; // Count active assignments
            if (job.deadline) {
              const urgency = _getDeadlineUrgency(job.deadline);
              if (urgency === 'green') connectorStats.active_assignments_summary!.green++;
              else if (urgency === 'amber') connectorStats.active_assignments_summary!.amber++;
              else if (urgency === 'red') connectorStats.active_assignments_summary!.red++;
              connectorStats.active_assignments_summary!.total++;
            }
          }
          // TODO: Populate monthlyData based on earnings/completions
        });
      }
      
      // TODO: Fetch data for available_jobs_summary, chart data etc.
      // This might involve another query for all 'open' jobs, then calculating urgency.

      dashboardData = {
        user: userRecord,
        stats: connectorStats,
        applied_jobs: appliedApplications || [],
        assigned_jobs: assignedJobs || [],
      };

    } else {
      // This case should ideally be caught by handleRequest, but as a safeguard:
      console.error('Unknown user role in handleDashboardData:', userRecord.role);
      return new Response(JSON.stringify({ error: 'Invalid user role processing data' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      });
    }

    console.log('Successfully processed dashboard data. Sending response.');
    return new Response(JSON.stringify(dashboardData), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error('Error in handleDashboardData:', err.message, err.stack);
    return new Response(JSON.stringify({ error: 'Failed to process dashboard data', details: err.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
}

// --- Deno Serve Entry Point ---
Deno.serve(handleRequest);
