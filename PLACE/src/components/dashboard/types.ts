// Dashboard Types and Interfaces
// Comprehensive type definitions for dashboard components with validation

export type UserRole = 'creator' | 'connector' | 'admin';
export type JobStatus = 'draft' | 'active' | 'pending' | 'completed' | 'cancelled' | 'paused';
export type ApplicationStatus = 'pending' | 'accepted' | 'rejected' | 'under_review';

// Base User Interface
export interface BaseUser {
  id: string;
  email: string;
  full_name?: string;
  username?: string;
  role: UserRole;
  avatar_url?: string;
  created_at: string;
  updated_at?: string;
}

// Dashboard User Interface (simplified for dashboard display)
export interface DashboardUser {
  id: string;
  full_name: string;
  username: string;
  email: string;
  user_metadata?: {
    role?: string;
    full_name?: string;
  };
}

// Job Status Trend Data Point
export interface JobStatusTrendPoint {
  date: string; // YYYY-MM-DD format
  active: number;
  pending: number;
  completed: number;
  cancelled?: number;
}

// Recent Job Interface
export interface RecentJob {
  id: string;
  title: string;
  status: JobStatus;
  job_length?: string;
  posted_date?: string;
  deadline?: string;
  application_count: { count: number }[] | number;
  budget?: number;
  min_budget?: number;
  max_budget?: number;
  description?: string;
  skills?: string[];
  creator_id?: string;
  assigned_to?: string;
  [key: string]: any; // Allow additional properties
}

// Creator Dashboard Statistics
export interface CreatorStats {
  active_jobs: {
    total_count: number;
    new_applications_count: number;
    nearing_deadline_count: number;
    avg_time_unassigned_hours: number;
  };
  pending_jobs: {
    total_count: number;
    awaiting_approval_count?: number;
    in_revision_count?: number;
    avg_pending_days?: number;
  };
  completed_jobs: {
    total_count: number;
    completed_on_time_count?: number;
    completed_late_count?: number;
    avg_completion_time_days?: number;
  };
  trendAnalysisData_JobStatus?: JobStatusTrendPoint[];
}

// Connector Dashboard Statistics
export interface ConnectorStats {
  appliedJobs: number;
  assignedJobs: number;
  completedJobs: number;
  totalEarnings: number;
  available_jobs_summary?: {
    total: number;
    green: number;
    amber: number;
    red: number;
  };
  active_applications_summary?: {
    under_review: number;
    rejected: number;
    [key: string]: number;
  };
  active_assignments_summary?: {
    total: number;
    green: number;
    amber: number;
    red: number;
  };
  performance_summary?: {
    avg_rating_completed: number | null;
    avg_completion_time_hours: number | null;
    performance_trend_indicator: string | null;
    [key: string]: any;
  };
}

// Combined Dashboard Statistics
export interface DashboardStats extends Partial<CreatorStats>, Partial<ConnectorStats> {
  monthlyData?: Array<{ month: string; value: number }>;
  jobTypeData?: Array<{ name: string; value: number }>;
  available_jobs_chart_data?: {
    by_category?: Array<{ name: string; value: number }>
  };
  application_conversion_funnel_data?: { [key: string]: number };
  avg_deliverable_time_trend_data?: Array<{
    date: string;
    avg_time_hours: number
  }>;
}

// Main Dashboard Data Interface
export interface DashboardData {
  user: DashboardUser;
  stats: DashboardStats;
  recent_jobs?: RecentJob[];
  created_jobs?: RecentJob[];
  charts?: any;
}

// Component Props Interfaces
export interface SidebarProps {
  userRole?: UserRole;
  currentView?: string;
  onViewChange?: (view: string) => void;
}

export interface CreatorDashboardProps {
  username: string;
  onViewApplications: (jobId: string) => void;
  stats: CreatorStats;
  recentJobs?: RecentJob[];
}

export interface ConnectorDashboardProps {
  data: {
    user: {
      display_name: string;
      email: string;
    };
    stats: ConnectorStats;
    recent_activity: any[];
  };
}

// Application Management Types
export interface ApplicationProfile {
  full_name: string;
  avatar_url?: string;
  email: string;
}

export interface JobApplication {
  id: string;
  status: ApplicationStatus;
  proposed_rate?: number;
  cover_letter?: string;
  profiles?: ApplicationProfile;
  user_id: string;
  created_at: string;
}

export interface JobDetails {
  id: string;
  title: string;
  description: string;
  min_budget?: number;
  max_budget?: number;
  status: string;
  skills?: string[];
  deadline?: string;
  job_length?: string;
}

export interface AssignmentData {
  job: JobDetails;
  applications: JobApplication[];
}

export interface CreatorAssignmentViewProps {
  jobId: string;
  onBack: () => void;
}

// Data Validation Utilities
export class DashboardDataValidator {
  static validateUser(user: any): DashboardUser | null {
    if (!user || typeof user !== 'object') return null;

    try {
      return {
        id: String(user.id || ''),
        full_name: String(user.full_name || user.username || 'User'),
        username: String(user.username || user.full_name || 'user'),
        email: String(user.email || ''),
        user_metadata: user.user_metadata || {}
      };
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return null;
    }
  }

  static validateStats(stats: any, userRole: UserRole): DashboardStats {
    if (!stats || typeof stats !== 'object') {
      return userRole === 'creator' ? this.getDefaultCreatorStats() : this.getDefaultConnectorStats();
    }

    const validatedStats: DashboardStats = {};

    // Validate creator stats
    if (userRole === 'creator') {
      validatedStats.active_jobs = {
        total_count: Number(stats.active_jobs?.total_count || 0),
        new_applications_count: Number(stats.active_jobs?.new_applications_count || 0),
        nearing_deadline_count: Number(stats.active_jobs?.nearing_deadline_count || 0),
        avg_time_unassigned_hours: Number(stats.active_jobs?.avg_time_unassigned_hours || 0)
      };

      validatedStats.pending_jobs = {
        total_count: Number(stats.pending_jobs?.total_count || 0),
        awaiting_approval_count: Number(stats.pending_jobs?.awaiting_approval_count || 0),
        in_revision_count: Number(stats.pending_jobs?.in_revision_count || 0),
        avg_pending_days: Number(stats.pending_jobs?.avg_pending_days || 0)
      };

      validatedStats.completed_jobs = {
        total_count: Number(stats.completed_jobs?.total_count || 0),
        completed_on_time_count: Number(stats.completed_jobs?.completed_on_time_count || 0),
        completed_late_count: Number(stats.completed_jobs?.completed_late_count || 0),
        avg_completion_time_days: Number(stats.completed_jobs?.avg_completion_time_days || 0)
      };

      if (Array.isArray(stats.trendAnalysisData_JobStatus)) {
        validatedStats.trendAnalysisData_JobStatus = stats.trendAnalysisData_JobStatus.map((point: any) => ({
          date: String(point.date || new Date().toISOString().split('T')[0]),
          active: Number(point.active || 0),
          pending: Number(point.pending || 0),
          completed: Number(point.completed || 0),
          cancelled: point.cancelled ? Number(point.cancelled) : undefined
        }));
      }
    }

    // Validate connector stats
    if (userRole === 'connector') {
      validatedStats.appliedJobs = Number(stats.appliedJobs || 0);
      validatedStats.assignedJobs = Number(stats.assignedJobs || 0);
      validatedStats.completedJobs = Number(stats.completedJobs || 0);
      validatedStats.totalEarnings = Number(stats.totalEarnings || 0);

      if (stats.available_jobs_summary) {
        validatedStats.available_jobs_summary = {
          total: Number(stats.available_jobs_summary.total || 0),
          green: Number(stats.available_jobs_summary.green || 0),
          amber: Number(stats.available_jobs_summary.amber || 0),
          red: Number(stats.available_jobs_summary.red || 0)
        };
      }

      if (stats.performance_summary) {
        validatedStats.performance_summary = {
          avg_rating_completed: stats.performance_summary.avg_rating_completed ?
            Number(stats.performance_summary.avg_rating_completed) : null,
          avg_completion_time_hours: stats.performance_summary.avg_completion_time_hours ?
            Number(stats.performance_summary.avg_completion_time_hours) : null,
          performance_trend_indicator: stats.performance_summary.performance_trend_indicator || null
        };
      }
    }

    return validatedStats;
  }

  static validateRecentJobs(jobs: any[]): RecentJob[] {
    if (!Array.isArray(jobs)) return [];

    return jobs.map(job => ({
      id: String(job.id || ''),
      title: String(job.title || 'Untitled Job'),
      status: this.validateJobStatus(job.status),
      job_length: job.job_length ? String(job.job_length) : undefined,
      posted_date: job.posted_date ? String(job.posted_date) : undefined,
      deadline: job.deadline ? String(job.deadline) : undefined,
      application_count: Array.isArray(job.application_count)
        ? job.application_count
        : [{ count: Number(job.application_count || 0) }],
      budget: job.budget ? Number(job.budget) : undefined,
      min_budget: job.min_budget ? Number(job.min_budget) : undefined,
      max_budget: job.max_budget ? Number(job.max_budget) : undefined,
      description: job.description ? String(job.description) : undefined,
      skills: Array.isArray(job.skills) ? job.skills.map(String) : undefined,
      creator_id: job.creator_id ? String(job.creator_id) : undefined,
      assigned_to: job.assigned_to ? String(job.assigned_to) : undefined,
      ...job // Preserve additional properties
    })).filter(job => job.id); // Remove jobs without IDs
  }

  static validateJobStatus(status: any): JobStatus {
    const validStatuses: JobStatus[] = ['draft', 'active', 'pending', 'completed', 'cancelled', 'paused'];
    return validStatuses.includes(status) ? status : 'draft';
  }

  static validateApplicationStatus(status: any): ApplicationStatus {
    const validStatuses: ApplicationStatus[] = ['pending', 'accepted', 'rejected', 'under_review'];
    return validStatuses.includes(status) ? status : 'pending';
  }

  static getDefaultCreatorStats(): CreatorStats {
    return {
      active_jobs: {
        total_count: 0,
        new_applications_count: 0,
        nearing_deadline_count: 0,
        avg_time_unassigned_hours: 0
      },
      pending_jobs: {
        total_count: 0,
        awaiting_approval_count: 0,
        in_revision_count: 0,
        avg_pending_days: 0
      },
      completed_jobs: {
        total_count: 0,
        completed_on_time_count: 0,
        completed_late_count: 0,
        avg_completion_time_days: 0
      }
    };
  }

  static getDefaultConnectorStats(): ConnectorStats {
    return {
      appliedJobs: 0,
      assignedJobs: 0,
      completedJobs: 0,
      totalEarnings: 0
    };
  }

  static validateDashboardData(data: any, userRole: UserRole): DashboardData | null {
    if (!data || typeof data !== 'object') return null;

    const validatedUser = this.validateUser(data.user);
    if (!validatedUser) return null;

    return {
      user: validatedUser,
      stats: this.validateStats(data.stats, userRole),
      recent_jobs: this.validateRecentJobs(data.recent_jobs || []),
      created_jobs: this.validateRecentJobs(data.created_jobs || [])
    };
  }
}

// Type Guards
export function isCreatorStats(stats: DashboardStats): stats is CreatorStats {
  return 'active_jobs' in stats && 'pending_jobs' in stats && 'completed_jobs' in stats;
}

export function isConnectorStats(stats: DashboardStats): stats is ConnectorStats {
  return 'appliedJobs' in stats && 'assignedJobs' in stats && 'completedJobs' in stats;
}

export function isValidUserRole(role: any): role is UserRole {
  return ['creator', 'connector', 'admin'].includes(role);
}

export function isValidJobStatus(status: any): status is JobStatus {
  return ['draft', 'active', 'pending', 'completed', 'cancelled', 'paused'].includes(status);
}

export function isValidApplicationStatus(status: any): status is ApplicationStatus {
  return ['pending', 'accepted', 'rejected', 'under_review'].includes(status);
}