// Job Management Types
// Comprehensive TypeScript types for the enhanced job management system

export type JobStatus = 
  | 'draft'
  | 'active' 
  | 'paused'
  | 'assigned'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'deleted';

export type ApplicationStatus = 
  | 'pending'
  | 'under_review'
  | 'accepted'
  | 'rejected'
  | 'withdrawn'
  | 'expired';

export type ExperienceLevel = 
  | 'beginner'
  | 'intermediate'
  | 'expert'
  | 'professional';

export type UserRole = 'creator' | 'connector';

// Enhanced Job interface
export interface Job {
  id: string;
  title: string;
  description: string;
  status: JobStatus;
  min_budget: number;
  max_budget: number;
  deadline: string;
  job_length?: string;
  requirements?: string;
  location?: string;
  skills: string[];
  creator_id: string;
  assigned_to?: string;
  created_at: string;
  updated_at: string;
  last_edited_at?: string;
  deleted_at?: string;
}

// Job with application statistics
export interface JobWithApplications extends Job {
  application_count: number;
  pending_applications: number;
  accepted_applications: number;
}

// Job Application interface
export interface JobApplication {
  id: string;
  job_id: string;
  user_id: string;
  status: ApplicationStatus;
  proposed_rate?: number;
  cover_letter?: string;
  portfolio_links: string[];
  created_at: string;
  updated_at: string;
}

// Job Application with user profile
export interface JobApplicationWithProfile extends JobApplication {
  user_display_name: string;
  user_bio?: string;
  user_portfolio_url?: string;
  user_experience_level?: ExperienceLevel;
  user_profile_image_url?: string;
  user_completed_jobs_count: number;
  user_rating: number;
  user_skills: string[];
}

// Status History interfaces
export interface JobStatusHistory {
  id: string;
  job_id: string;
  old_status?: JobStatus;
  new_status: JobStatus;
  changed_by?: string;
  changed_by_name?: string;
  reason?: string;
  created_at: string;
}

export interface ApplicationStatusHistory {
  id: string;
  application_id: string;
  old_status?: ApplicationStatus;
  new_status: ApplicationStatus;
  changed_by?: string;
  changed_by_name?: string;
  reason?: string;
  created_at: string;
}

// Job Edit History interface
export interface JobEditHistory {
  id: string;
  job_id: string;
  field_name?: string;
  old_value?: string;
  new_value?: string;
  previous_values?: Record<string, any>;
  new_values?: Record<string, any>;
  reason?: string | null;
  edited_by?: string;
  edited_by_name?: string;
  created_at: string;
}

// Status Transition Rules
export interface StatusTransitionRule {
  from: JobStatus;
  to: JobStatus;
  label: string;
  requiresReason: boolean;
  confirmationMessage?: string;
  warningMessage?: string;
  conditions?: TransitionCondition[];
}

export interface TransitionCondition {
  type: 'application_count' | 'user_role' | 'time_constraint' | 'assignment_status';
  operator: 'equals' | 'greater_than' | 'less_than' | 'exists' | 'not_exists';
  value: any;
  message?: string;
}

// Application Transition Rules
export interface ApplicationTransitionRule {
  from: ApplicationStatus;
  to: ApplicationStatus;
  label: string;
  requiresReason: boolean;
  confirmationMessage?: string;
  warningMessage?: string;
}

// Dashboard Data interfaces
export interface UserJobDashboard {
  user_role: UserRole;
  // Creator stats
  active_jobs_count?: number;
  pending_jobs_count?: number;
  completed_jobs_count?: number;
  total_applications_received?: number;
  // Connector stats
  applications_submitted?: number;
  applications_accepted?: number;
  jobs_completed?: number;
  // Recent activity
  recent_jobs?: RecentJobSummary[];
  recent_applications?: RecentApplicationSummary[];
}

export interface RecentJobSummary {
  id: string;
  title: string;
  status: JobStatus;
  created_at: string;
  application_count: number;
}

export interface RecentApplicationSummary {
  id: string;
  job_id: string;
  job_title: string;
  status: ApplicationStatus;
  created_at: string;
  proposed_rate?: number;
}

// Form Data interfaces
export interface JobFormData {
  title: string;
  description: string;
  min_budget: number;
  max_budget: number;
  deadline: string;
  job_length?: string;
  requirements?: string;
  location?: string;
  skills: string[];
}

export interface ApplicationFormData {
  proposed_rate?: number;
  cover_letter?: string;
  portfolio_links: string[];
}

// Edit Impact Assessment
export interface EditImpactAssessment {
  field: string;
  impact: 'minor' | 'major' | 'critical';
  affectedUsers: string[];
  notificationRequired: boolean;
  message: string;
}

// API Response interfaces
export interface JobManagementResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  count: number;
  page: number;
  limit: number;
  total_pages: number;
}

// Validation interfaces
export interface ValidationError {
  field: string;
  message: string;
  code: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

// Notification interfaces
export interface JobNotification {
  id: string;
  type: 'job_status_change' | 'application_status_change' | 'job_edit' | 'assignment';
  title: string;
  message: string;
  job_id?: string;
  application_id?: string;
  created_at: string;
  read_at?: string;
}

// Search and Filter interfaces
export interface JobSearchFilters {
  status?: JobStatus[];
  min_budget?: number;
  max_budget?: number;
  skills?: string[];
  location?: string;
  deadline_before?: string;
  deadline_after?: string;
  creator_id?: string;
}

export interface ApplicationSearchFilters {
  status?: ApplicationStatus[];
  job_id?: string;
  user_id?: string;
  min_rate?: number;
  max_rate?: number;
  created_after?: string;
  created_before?: string;
}

// Constants
export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  draft: 'Draft',
  active: 'Active',
  paused: 'Paused',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
  deleted: 'Deleted'
};

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  pending: 'Pending',
  under_review: 'Under Review',
  accepted: 'Accepted',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
  expired: 'Expired'
};

// Status transition rules
export const JOB_STATUS_TRANSITIONS: StatusTransitionRule[] = [
  {
    from: 'draft',
    to: 'active',
    label: 'Publish Job',
    requiresReason: false,
    confirmationMessage: 'Are you sure you want to publish this job?'
  },
  {
    from: 'draft',
    to: 'deleted',
    label: 'Delete Draft',
    requiresReason: false,
    confirmationMessage: 'Are you sure you want to delete this draft?'
  },
  {
    from: 'active',
    to: 'paused',
    label: 'Pause Job',
    requiresReason: true,
    warningMessage: 'Pausing will hide this job from search results'
  },
  {
    from: 'active',
    to: 'assigned',
    label: 'Assign Job',
    requiresReason: false,
    conditions: [
      {
        type: 'application_count',
        operator: 'greater_than',
        value: 0,
        message: 'Job must have applications to assign'
      }
    ]
  },
  {
    from: 'active',
    to: 'cancelled',
    label: 'Cancel Job',
    requiresReason: true,
    confirmationMessage: 'Are you sure you want to cancel this job? This action cannot be undone.',
    warningMessage: 'All applications will be rejected'
  },
  {
    from: 'active',
    to: 'deleted',
    label: 'Delete Job',
    requiresReason: false,
    confirmationMessage: 'Are you sure you want to delete this job?',
    conditions: [
      {
        type: 'application_count',
        operator: 'equals',
        value: 0,
        message: 'Cannot delete job with applications'
      }
    ]
  },
  {
    from: 'paused',
    to: 'active',
    label: 'Resume Job',
    requiresReason: false
  },
  {
    from: 'paused',
    to: 'cancelled',
    label: 'Cancel Job',
    requiresReason: true,
    confirmationMessage: 'Are you sure you want to cancel this job?'
  },
  {
    from: 'paused',
    to: 'deleted',
    label: 'Delete Job',
    requiresReason: false,
    confirmationMessage: 'Are you sure you want to delete this job?',
    conditions: [
      {
        type: 'application_count',
        operator: 'equals',
        value: 0,
        message: 'Cannot delete job with applications'
      }
    ]
  },
  {
    from: 'assigned',
    to: 'in_progress',
    label: 'Start Work',
    requiresReason: false
  },
  {
    from: 'assigned',
    to: 'cancelled',
    label: 'Cancel Assignment',
    requiresReason: true,
    confirmationMessage: 'Are you sure you want to cancel this assignment?'
  },
  {
    from: 'in_progress',
    to: 'completed',
    label: 'Mark Complete',
    requiresReason: false,
    confirmationMessage: 'Are you sure the work is completed?'
  },
  {
    from: 'in_progress',
    to: 'cancelled',
    label: 'Cancel Job',
    requiresReason: true,
    confirmationMessage: 'Are you sure you want to cancel this job?'
  }
];

export const APPLICATION_STATUS_TRANSITIONS: ApplicationTransitionRule[] = [
  {
    from: 'pending',
    to: 'under_review',
    label: 'Review Application',
    requiresReason: false
  },
  {
    from: 'pending',
    to: 'accepted',
    label: 'Accept Application',
    requiresReason: false,
    confirmationMessage: 'Are you sure you want to accept this application? This will reject all other applications.'
  },
  {
    from: 'pending',
    to: 'rejected',
    label: 'Reject Application',
    requiresReason: true
  },
  {
    from: 'pending',
    to: 'withdrawn',
    label: 'Withdraw Application',
    requiresReason: false,
    confirmationMessage: 'Are you sure you want to withdraw this application?'
  },
  {
    from: 'under_review',
    to: 'accepted',
    label: 'Accept Application',
    requiresReason: false,
    confirmationMessage: 'Are you sure you want to accept this application? This will reject all other applications.'
  },
  {
    from: 'under_review',
    to: 'rejected',
    label: 'Reject Application',
    requiresReason: true
  },
  {
    from: 'under_review',
    to: 'withdrawn',
    label: 'Withdraw Application',
    requiresReason: false,
    confirmationMessage: 'Are you sure you want to withdraw this application?'
  },
  {
    from: 'accepted',
    to: 'withdrawn',
    label: 'Withdraw Accepted Application',
    requiresReason: true,
    confirmationMessage: 'Are you sure you want to withdraw this accepted application?',
    warningMessage: 'This will make the job available for other applicants again'
  }
];

// Utility functions
export function getValidTransitions(currentStatus: JobStatus): StatusTransitionRule[] {
  return JOB_STATUS_TRANSITIONS.filter(rule => rule.from === currentStatus);
}

export function getValidApplicationTransitions(currentStatus: ApplicationStatus): ApplicationTransitionRule[] {
  return APPLICATION_STATUS_TRANSITIONS.filter(rule => rule.from === currentStatus);
}

export function isValidJobStatusTransition(from: JobStatus, to: JobStatus): boolean {
  return JOB_STATUS_TRANSITIONS.some(rule => rule.from === from && rule.to === to);
}

export function isValidApplicationStatusTransition(from: ApplicationStatus, to: ApplicationStatus): boolean {
  return APPLICATION_STATUS_TRANSITIONS.some(rule => rule.from === from && rule.to === to);
}

export function getStatusColor(status: JobStatus | ApplicationStatus): string {
  const colorMap: Record<string, string> = {
    // Job statuses
    draft: 'gray',
    active: 'blue',
    paused: 'yellow',
    assigned: 'purple',
    in_progress: 'orange',
    completed: 'green',
    cancelled: 'red',
    deleted: 'gray',
    // Application statuses
    pending: 'yellow',
    under_review: 'blue',
    accepted: 'green',
    rejected: 'red',
    withdrawn: 'gray',
    expired: 'gray'
  };
  
  return colorMap[status] || 'gray';
}