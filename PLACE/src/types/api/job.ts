export interface JobDetails {
  id: string;
  title: string;
  description: string;
  min_budget: number;
  max_budget: number;
  creator_id?: string;
  status: string; // Required for JobCard
  skills: string[]; // Required for JobCard
  job_length: string; // Required for JobCard
  deadline: string; // Required for JobCard
  posted_date: string; // Required for JobCard
  application_count: Array<{ count: number }>; // Required for JobCard
}

export interface Application {
  id: string;
  job_id: string;
  user_id: string;
  status: string;
  created_at: string;
  cover_letter?: string;
  proposed_rate?: number;
  applicant?: {
    id: string;
    display_name?: string;
    email?: string;
    profile_image_url?: string;
    role?: string;
  };
}

export interface DashboardData {
  created_jobs: Array<JobDetails>;
}
