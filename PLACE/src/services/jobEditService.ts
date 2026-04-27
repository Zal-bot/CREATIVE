// Job Edit Service
// Handles job editing, change tracking, and impact assessment

import {
  EditImpactAssessment,
  Job,
  JobEditHistory,
  JobFormData,
} from "@/types/job-management";
import { SupabaseClient } from '@supabase/supabase-js';
import { Database, Tables, TablesInsert, TablesUpdate } from '@/types/supabase';
import { createNotificationService, NotificationService } from './notificationService';

export class JobEditService {
  private supabase: SupabaseClient<Database>;

  constructor(supabaseClient: SupabaseClient<Database>) {
    this.supabase = supabaseClient;
  }

  /**
   * Update a job with change tracking
   */
  async updateJob(
    jobId: string,
    updatedData: JobFormData,
    userId?: string,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Get current job data for comparison
      const { data: currentJob, error: fetchError } = await this.supabase
        .from("jobs")
        .select("*")
        .eq("id", jobId)
        .single();

      if (fetchError) {
        return { success: false, error: "Job not found" };
      }

      // Prepare update data
      const updatePayload = {
        ...updatedData,
        updated_at: new Date().toISOString(),
        last_edited_at: new Date().toISOString(),
      };

      // Update the job
      const { error: updateError } = await this.supabase
        .from("jobs")
        .update(updatePayload)
        .eq("id", jobId);

      if (updateError) {
        return { success: false, error: "Failed to update job" };
      }

      // Send notifications for significant changes
      await this.handleEditNotifications(
        jobId,
        currentJob as Job,
        updatedData,
        userId,
      );

      return { success: true };
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return { success: false, error: "An unexpected error occurred" };
    }
  }

  /**
   * Get job edit history
   */
  async getJobEditHistory(jobId: string): Promise<JobEditHistory[]> {
    try {
      const { data, error } = await this.supabase
        .from("job_edit_history")
        .select(`
          *,
          users!job_edit_history_edited_by_fkey(
            display_name
          )
        `)
        .eq("job_id", jobId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return (data || []).map((row: Tables<'job_edit_history'> & { users?: { display_name: string | null } | null }) => ({
        id: row.id,
        job_id: row.job_id,
        edited_by: row.edited_by ?? undefined,
        edited_by_name: row.users?.display_name || 'System',
        field_name: row.field_name,
        created_at: row.created_at,
        old_value: row.old_value ?? undefined,
        new_value: row.new_value ?? undefined
      }));
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return [];
    }
  }

  /**
   * Assess the impact of job changes
   */
  assessEditImpact(
    originalJob: Job,
    updatedData: JobFormData,
    applicationCount: number = 0,
  ): EditImpactAssessment[] {
    const impacts: EditImpactAssessment[] = [];

    // Budget changes
    if (
      updatedData.min_budget !== originalJob.min_budget ||
      updatedData.max_budget !== originalJob.max_budget
    ) {
      const budgetIncreased = updatedData.max_budget > originalJob.max_budget;
      const budgetDecreased = updatedData.max_budget < originalJob.max_budget;

      impacts.push({
        field: "budget",
        impact: budgetDecreased ? "critical" : "major",
        affectedUsers: applicationCount > 0 ? ["applicants"] : [],
        notificationRequired: applicationCount > 0,
        message: budgetDecreased
          ? "Budget decrease may affect applicant proposals and interest"
          : budgetIncreased
          ? "Budget increase may attract more applicants"
          : "Budget range has been adjusted",
      });
    }

    // Deadline changes
    const originalDeadline = new Date(originalJob.deadline);
    const newDeadline = new Date(updatedData.deadline);

    if (originalDeadline.getTime() !== newDeadline.getTime()) {
      const isEarlier = newDeadline < originalDeadline;
      const daysDifference = Math.abs(
        (newDeadline.getTime() - originalDeadline.getTime()) /
          (1000 * 60 * 60 * 24),
      );

      impacts.push({
        field: "deadline",
        impact: isEarlier && daysDifference > 7 ? "critical" : "major",
        affectedUsers: applicationCount > 0 ? ["applicants"] : [],
        notificationRequired: applicationCount > 0,
        message: isEarlier
          ? `Deadline moved earlier by ${
            Math.ceil(daysDifference)
          } days - may affect applicant ability to complete work`
          : `Deadline extended by ${
            Math.ceil(daysDifference)
          } days - gives more time for completion`,
      });
    }

    // Skills changes
    const originalSkills = new Set(originalJob.skills || []);
    const newSkills = new Set(updatedData.skills);
    const skillsAdded = [...newSkills].filter((skill) =>
      !originalSkills.has(skill)
    );
    const skillsRemoved = [...originalSkills].filter((skill) =>
      !newSkills.has(skill)
    );

    if (skillsAdded.length > 0 || skillsRemoved.length > 0) {
      impacts.push({
        field: "skills",
        impact: skillsRemoved.length > 0 ? "major" : "minor",
        affectedUsers: applicationCount > 0 ? ["applicants"] : [],
        notificationRequired: applicationCount > 0,
        message:
          `Skills updated: ${skillsAdded.length} added, ${skillsRemoved.length} removed`,
      });
    }

    // Requirements changes
    const originalReqs = originalJob.requirements || "";
    const newReqs = updatedData.requirements || "";

    if (originalReqs !== newReqs) {
      const isSignificantChange =
        Math.abs(newReqs.length - originalReqs.length) > 100;

      impacts.push({
        field: "requirements",
        impact: isSignificantChange ? "major" : "minor",
        affectedUsers: applicationCount > 0 ? ["applicants"] : [],
        notificationRequired: applicationCount > 0 && isSignificantChange,
        message: isSignificantChange
          ? "Significant changes to job requirements"
          : "Job requirements updated",
      });
    }

    // Title changes
    if (updatedData.title !== originalJob.title) {
      impacts.push({
        field: "title",
        impact: "minor",
        affectedUsers: applicationCount > 0 ? ["applicants"] : [],
        notificationRequired: false,
        message: "Job title updated for clarity",
      });
    }

    // Description changes
    if (updatedData.description !== originalJob.description) {
      const isSignificantChange = Math.abs(
        updatedData.description.length - originalJob.description.length,
      ) > 200;

      impacts.push({
        field: "description",
        impact: isSignificantChange ? "major" : "minor",
        affectedUsers: applicationCount > 0 ? ["applicants"] : [],
        notificationRequired: false,
        message: isSignificantChange
          ? "Significant updates to job description"
          : "Job description refined",
      });
    }

    // Location changes
    const originalLocation = originalJob.location || "";
    const newLocation = updatedData.location || "";

    if (originalLocation !== newLocation) {
      impacts.push({
        field: "location",
        impact: "minor",
        affectedUsers: applicationCount > 0 ? ["applicants"] : [],
        notificationRequired: applicationCount > 0,
        message: "Location requirements updated",
      });
    }

    // Job length changes
    if (updatedData.job_length !== originalJob.job_length) {
      impacts.push({
        field: "job_length",
        impact: "minor",
        affectedUsers: applicationCount > 0 ? ["applicants"] : [],
        notificationRequired: false,
        message: "Expected duration updated",
      });
    }

    return impacts;
  }

  /**
   * Check if user can edit job
   */
  async canEditJob(
    jobId: string,
    userId: string,
  ): Promise<{ canEdit: boolean; reason?: string }> {
    try {
      const { data: job, error } = await this.supabase
        .from("jobs")
        .select("creator_id, status, deleted_at")
        .eq("id", jobId)
        .single();

      if (error || !job) {
        return { canEdit: false, reason: "Job not found" };
      }

      if (job.deleted_at) {
        return { canEdit: false, reason: "Cannot edit deleted job" };
      }

      // Get user info
      const { data: user, error: userError } = await this.supabase
        .from("users")
        .select("id")
        .eq("auth_id", userId)
        .single();

      if (userError || !user) {
        return { canEdit: false, reason: "User not found" };
      }

      if (job.creator_id !== user.id) {
        return { canEdit: false, reason: "Only job creator can edit this job" };
      }

      // Check if job status allows editing
      const editableStatuses = ["draft", "active", "paused"];
      if (!editableStatuses.includes(job.status)) {
        return {
          canEdit: false,
          reason: `Cannot edit job with status: ${job.status}`,
        };
      }

      return { canEdit: true };
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return { canEdit: false, reason: "Permission check failed" };
    }
  }

  /**
   * Get application count for impact assessment
   */
  async getApplicationCount(jobId: string): Promise<number> {
    try {
      const { count, error } = await this.supabase
        .from("job_applications")
        .select("*", { count: "exact", head: true })
        .eq("job_id", jobId)
        .in("status", ["pending", "under_review", "accepted"]);

      if (error) throw error;
      return count || 0;
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return 0;
    }
  }

  /**
   * Handle notifications for job edits
   */
  private async handleEditNotifications(
    jobId: string,
    originalJob: Job,
    updatedData: JobFormData,
    userId?: string,
  ): Promise<void> {
    try {
      // Get application count
      const applicationCount = await this.getApplicationCount(jobId);

      if (applicationCount === 0) {
        return; // No notifications needed if no applications
      }

      // Assess impact
      const impacts = this.assessEditImpact(
        originalJob,
        updatedData,
        applicationCount,
      );
      const notificationRequired = impacts.some((impact) =>
        impact.notificationRequired
      );

      if (!notificationRequired) {
        return;
      }

      // Get applicants to notify
      const { data: applicants, error } = await this.supabase
        .from("job_applications")
        .select("user_id, users(display_name, auth_id)")
        .eq("job_id", jobId)
        .in("status", ["pending", "under_review", "accepted"]);

      if (error || !applicants) {
        /* TODO: S28 — replace with structured logger */
        return;
      }

      // Create notifications for each applicant
      const notifications = applicants.map((applicant) => ({
        user_id: applicant.user_id,
        title: "Job Updated",
        message:
          `The job "${updatedData.title}" has been updated. Please review the changes.`,
        type: "job_edit",
        data: { job_id: jobId },
        created_at: new Date().toISOString(),
      }));

      // Insert notifications
      const { error: notificationError } = await this.supabase
        .from("notifications")
        .insert(notifications as TablesInsert<'notifications'>[]);

      if (notificationError) {
        /* TODO: S28 — replace with structured logger */
      }

      // Log the notification activity
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
    }
  }

  /**
   * Validate job edit data
   */
  validateJobEdit(data: JobFormData): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Title validation
    if (!data.title || data.title.trim().length < 5) {
      errors.push("Title must be at least 5 characters long");
    }
    if (data.title && data.title.length > 100) {
      errors.push("Title must be less than 100 characters");
    }

    // Description validation
    if (!data.description || data.description.trim().length < 50) {
      errors.push("Description must be at least 50 characters long");
    }
    if (data.description && data.description.length > 2000) {
      errors.push("Description must be less than 2000 characters");
    }

    // Budget validation
    if (data.min_budget <= 0) {
      errors.push("Minimum budget must be greater than 0");
    }
    if (data.max_budget <= 0) {
      errors.push("Maximum budget must be greater than 0");
    }
    if (data.max_budget < data.min_budget) {
      errors.push(
        "Maximum budget must be greater than or equal to minimum budget",
      );
    }

    // Deadline validation
    const deadline = new Date(data.deadline);
    const now = new Date();
    if (deadline <= now) {
      errors.push("Deadline must be in the future");
    }

    // Skills validation
    if (!data.skills || data.skills.length === 0) {
      errors.push("At least one skill is required");
    }
    if (data.skills && data.skills.length > 10) {
      errors.push("Maximum 10 skills allowed");
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}

// Export factory function
export const createJobEditService = (supabaseClient: SupabaseClient<Database>) => {
  return new JobEditService(supabaseClient);
};
