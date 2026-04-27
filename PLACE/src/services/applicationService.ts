// Application Management Service
// Handles application workflow, assignment, and status management

import { createNotificationService, NotificationService } from "./notificationService";
import { SupabaseClient } from '@supabase/supabase-js';
import { Database, Tables, TablesInsert, TablesUpdate } from '@/types/supabase';
import { ApplicationStatus, JobStatus } from "@/types/job-management";

export interface Application {
  id: string;
  user_id: string;
  job_id: string;
  status: ApplicationStatus;
  proposal: string;
  proposed_budget: number;
  proposed_timeline: string;
  cover_letter?: string;
  portfolio_links?: string[];
  created_at: string;
  updated_at: string;
  user?: {
    id: string;
    display_name: string;
    email: string;
    avatar_url?: string;
    rating?: number;
    completed_jobs?: number;
  };
}

export interface ApplicationUpdateResult {
  success: boolean;
  error?: string;
  updatedApplication?: Application;
}

export class ApplicationService {
  private supabase: SupabaseClient<Database>;
  private notificationService: NotificationService;

  constructor(supabaseClient: SupabaseClient<Database>) {
    this.supabase = supabaseClient;
    this.notificationService = createNotificationService(supabaseClient);
  }

  /**
   * Get applications for a job
   */
  async getJobApplications(jobId: string): Promise<Application[]> {
    try {
      const { data, error } = await this.supabase
        .from("job_applications")
        .select(`
          *,
          users (
            id,
            display_name,
            profile_image_url,
            rating,
            completed_jobs_count
          )
        `)
        .eq("job_id", jobId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return (data || []).map(row => ({
        ...row,
        status: row.status as ApplicationStatus,
        proposal: row.cover_letter || "",
        proposed_budget: row.proposed_rate || 0,
        proposed_timeline: "",
        user: row.users ? {
            id: row.users.id,
            display_name: row.users.display_name,
            avatar_url: (row.users as unknown as { profile_image_url: string | null }).profile_image_url || undefined,
            email: '', // Email not available in users table
            rating: row.users.rating || 0,
            completed_jobs: (row.users as unknown as { completed_jobs_count: number }).completed_jobs_count || 0
        } : undefined
      })) as Application[];
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return [];
    }
  }

  /**
   * Update application status
   */
  async updateApplicationStatus(
    applicationId: string,
    newStatus: string,
    feedback?: string,
  ): Promise<ApplicationUpdateResult> {
    try {
      // Invoke the canonical Edge Function to handle status update, job assignment, and notifications
      const { data, error: invokeError } = await this.supabase.functions.invoke('update-application-status', {
        body: { 
          application_id: applicationId, 
          status: newStatus,
          feedback: feedback
        }
      });

      if (invokeError || (data && data.error)) {
        return { 
          success: false, 
          error: invokeError?.message || data?.error || "Failed to update application status" 
        };
      }

      // Return success with the updated application data from the EF response
      return { 
        success: true, 
        updatedApplication: data.application 
      };
    } catch (err: any) {
      /* TODO: S28 — replace with structured logger */
      return { 
        success: false, 
        error: err.message || "An unexpected error occurred during update" 
      };
    }
  }


  // Evaluate a condition based on operator
  private evaluateCondition(actualValue: string | number | boolean | null | undefined, operator: string, expectedValue: string | number | boolean | null | undefined): boolean {
    if (actualValue === null || actualValue === undefined || expectedValue === null || expectedValue === undefined) {
      if (operator === 'exists') return actualValue != null && actualValue !== '';
      if (operator === 'not_exists') return actualValue == null || actualValue === '';
      if (operator === 'equals') return actualValue === expectedValue;
      return false;
    }

    switch (operator) {
      case 'equals':
        return actualValue === expectedValue;
      case 'greater_than':
        return actualValue > expectedValue;
      case 'less_than':
        return actualValue < expectedValue;
      case 'exists':
        return actualValue != null && actualValue !== '';
      case 'not_exists':
        return actualValue == null || actualValue === '';
      default:
        return true;
    }
  }

  /**
   * Bulk update applications
   */
  async bulkUpdateApplications(
    applicationIds: string[],
    newStatus: string,
    feedback?: string,
  ): Promise<{ success: boolean; errors: string[]; updated: number }> {
    const errors: string[] = [];
    let updated = 0;

    for (const applicationId of applicationIds) {
      try {
        const result = await this.updateApplicationStatus(
          applicationId,
          newStatus,
          feedback,
        );
        if (result.success) {
          updated++;
        } else {
          errors.push(
            `Failed to update application ${applicationId}: ${result.error}`,
          );
        }
      } catch (error) {
        errors.push(`Error updating application ${applicationId}: ${error}`);
      }
    }

    return {
      success: errors.length === 0,
      errors,
      updated,
    };
  }



  /**
   * Get application statistics for a job
   */
  async getApplicationStats(jobId: string): Promise<{
    total: number;
    pending: number;
    under_review: number;
    accepted: number;
    rejected: number;
    withdrawn: number;
  }> {
    try {
      const { data, error } = await this.supabase
        .from("job_applications")
        .select("status")
        .eq("job_id", jobId);

      if (error) throw error;

      const stats = {
        total: data.length,
        pending: 0,
        under_review: 0,
        accepted: 0,
        rejected: 0,
        withdrawn: 0,
      };

      data.forEach((app: { status: string }) => {
        if (stats.hasOwnProperty(app.status)) {
          (stats as Record<string, number>)[app.status]++;
        }
      });

      return stats;
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return {
        total: 0,
        pending: 0,
        under_review: 0,
        accepted: 0,
        rejected: 0,
        withdrawn: 0,
      };
    }
  }

  /**
   * Check if user can manage applications for a job
   */
  async canManageApplications(jobId: string, userId: string): Promise<boolean> {
    try {
      const { data: job, error } = await this.supabase
        .from("jobs")
        .select("creator_id")
        .eq("id", jobId)
        .single();

      if (error || !job) return false;

      // Get user info
      const { data: user, error: userError } = await this.supabase
        .from("users")
        .select("id")
        .eq("auth_id", userId)
        .single();

      if (userError || !user) return false;

      return job.creator_id === user.id;
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return false;
    }
  }

  /**
   * Withdraw application (for applicants)
   */
  async withdrawApplication(
    applicationId: string,
    reason?: string,
  ): Promise<ApplicationUpdateResult> {
    try {
      // Invoke the canonical Edge Function to handle withdrawal
      const { data, error: invokeError } = await this.supabase.functions.invoke('update-application-status', {
        body: { 
          application_id: applicationId, 
          status: 'withdrawn',
          feedback: reason || "Application withdrawn by applicant"
        }
      });

      if (invokeError || (data && data.error)) {
        return { 
          success: false, 
          error: invokeError?.message || data?.error || "Failed to withdraw application" 
        };
      }

      return { 
        success: true, 
        updatedApplication: data.application 
      };
    } catch (err: any) {
      /* TODO: S28 — replace with structured logger */
      return { 
        success: false, 
        error: err.message || "An unexpected error occurred during withdrawal" 
      };
    }
  }
}

// Export factory function
export const createApplicationService = (supabaseClient: SupabaseClient<Database>) => {
  return new ApplicationService(supabaseClient);
};
