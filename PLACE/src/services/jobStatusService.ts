// Job Status Management Service
// Handles job status transitions, validation, and audit logging

import { 
  JobStatus, 
  StatusTransitionRule, 
  TransitionCondition,
  JobWithApplications,
  JobStatusHistory,
  isValidJobStatusTransition,
  getValidTransitions
} from '@/types/job-management';
import { createNotificationService, NotificationService } from './notificationService';
import { SupabaseClient } from '@supabase/supabase-js';
import { Database, Tables } from '@/types/supabase';
export class JobStatusService {
  private supabase: SupabaseClient<Database>; // Will be injected
  private notificationService: NotificationService;

  constructor(supabaseClient: SupabaseClient<Database>) {
    this.supabase = supabaseClient;
    this.notificationService = createNotificationService(supabaseClient);
  }

  /**
   * Validate if a status transition is allowed
   */
  async validateStatusTransition(
    jobId: string,
    fromStatus: JobStatus,
    toStatus: JobStatus,
    applicationCount?: number
  ): Promise<{ isValid: boolean; errors: string[] }> {
    const errors: string[] = [];

    // Check if transition is valid in general
    if (!isValidJobStatusTransition(fromStatus, toStatus)) {
      errors.push(`Invalid transition from ${fromStatus} to ${toStatus}`);
      return { isValid: false, errors };
    }

    // Get the transition rule
    const validTransitions = getValidTransitions(fromStatus);
    const transitionRule = validTransitions.find(rule => rule.to === toStatus);
    
    if (!transitionRule) {
      errors.push(`No transition rule found for ${fromStatus} to ${toStatus}`);
      return { isValid: false, errors };
    }

    // Check conditions if they exist
    if (transitionRule.conditions) {
      const conditionErrors = await this.validateTransitionConditions(
        jobId,
        transitionRule.conditions,
        applicationCount
      );
      errors.push(...conditionErrors);
    }

    return { isValid: errors.length === 0, errors };
  }

  /**
   * Validate transition conditions
   */
  private async validateTransitionConditions(
    jobId: string,
    conditions: TransitionCondition[],
    applicationCount?: number
  ): Promise<string[]> {
    const errors: string[] = [];

    for (const condition of conditions) {
      switch (condition.type) {
        case 'application_count':
          const appCount = applicationCount ?? await this.getApplicationCount(jobId);
          const isConditionMet = this.evaluateCondition(appCount, condition.operator, condition.value);
          
          if (!isConditionMet) {
            errors.push(condition.message || `Application count condition not met`);
          }
          break;

        case 'assignment_status':
          const assignmentStatus = await this.getJobAssignmentStatus(jobId);
          const isAssignmentConditionMet = this.evaluateCondition(
            assignmentStatus, 
            condition.operator, 
            condition.value
          );
          
          if (!isAssignmentConditionMet) {
            errors.push(condition.message || `Assignment status condition not met`);
          }
          break;

        case 'time_constraint':
          const timeConditionMet = await this.validateTimeConstraint(jobId, condition);
          if (!timeConditionMet) {
            errors.push(condition.message || `Time constraint not met`);
          }
          break;

        default:
          // Skip unknown condition types
          break;
      }
    }

    return errors;
  }

  /**
   * Evaluate a condition based on operator
   */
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
   * Get application count for a job
   */
  private async getApplicationCount(jobId: string): Promise<number> {
    try {
      const { count, error } = await this.supabase
        .from('job_applications')
        .select('*', { count: 'exact', head: true })
        .eq('job_id', jobId)
        .in('status', ['pending', 'under_review', 'accepted']);

      if (error) throw error;
      return count || 0;
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return 0;
    }
  }

  /**
   * Get job assignment status
   */
  private async getJobAssignmentStatus(jobId: string): Promise<string | null> {
    try {
      const { data, error } = await this.supabase
        .from('jobs')
        .select('assigned_to')
        .eq('id', jobId)
        .single();

      if (error) throw error;
      return data?.assigned_to ? 'assigned' : 'unassigned';
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return null;
    }
  }

  /**
   * Validate time constraints
   */
  private async validateTimeConstraint(jobId: string, condition: TransitionCondition): Promise<boolean> {
    try {
      const { data, error } = await this.supabase
        .from('jobs')
        .select('created_at, deadline')
        .eq('id', jobId)
        .single();

      if (error) throw error;

      const now = new Date();
      const createdAt = data.created_at ? new Date(data.created_at) : now;
      const deadline = data.deadline ? new Date(data.deadline) : now;

      switch (condition.value) {
        case 'before_deadline':
          return now < deadline;
        case 'after_deadline':
          return now > deadline;
        case 'within_24h_of_creation':
          const hoursSinceCreation = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60);
          return hoursSinceCreation <= 24;
        default:
          return true;
      }
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return false;
    }
  }

  /**
   * Update job status with validation and audit logging
   */
  async updateJobStatus(
    jobId: string,
    newStatus: JobStatus,
    reason?: string,
    userId?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Get current job status
      const { data: currentJob, error: fetchError } = await this.supabase
        .from('jobs')
        .select('status, creator_id')
        .eq('id', jobId)
        .single();

      if (fetchError) {
        return { success: false, error: 'Job not found' };
      }

      const currentStatus = currentJob.status as JobStatus;

      // Validate the transition
      const validation = await this.validateStatusTransition(jobId, currentStatus, newStatus);
      
      if (!validation.isValid) {
        return { success: false, error: validation.errors.join(', ') };
      }

      // Update the job status
      const { error: updateError } = await this.supabase
        .from('jobs')
        .update({ 
          status: newStatus,
          updated_at: new Date().toISOString(),
          last_edited_at: new Date().toISOString(),
          status_change_reason: reason // This will be picked up by the trigger
        })
        .eq('id', jobId);

      if (updateError) {
        return { success: false, error: 'Failed to update job status' };
      }

      // Handle side effects based on status change
      await this.handleStatusChangeEffects(jobId, currentStatus, newStatus, userId);

      return { success: true };
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return { success: false, error: 'An unexpected error occurred' };
    }
  }

  /**
   * Handle side effects of status changes
   */
  private async handleStatusChangeEffects(
    jobId: string,
    oldStatus: JobStatus,
    newStatus: JobStatus,
    userId?: string
  ): Promise<void> {
    try {
      // Handle specific status change effects
      switch (newStatus) {
        case 'cancelled':
          // Reject all pending applications
          await this.rejectAllPendingApplications(jobId);
          break;

        case 'deleted':
          // Mark all applications as expired
          await this.expireAllApplications(jobId);
          break;

        case 'completed':
          // Trigger completion notifications and updates
          await this.handleJobCompletion(jobId);
          break;

        default:
          // No specific side effects
          break;
      }

      // Send notifications (would be implemented based on notification system)
      await this.sendStatusChangeNotifications(jobId, oldStatus, newStatus, userId);
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      // Don't throw here as the main status update succeeded
    }
  }

  /**
   * Reject all pending applications for a job
   */
  private async rejectAllPendingApplications(jobId: string): Promise<void> {
    await this.supabase
      .from('job_applications')
      .update({ 
        status: 'rejected',
        updated_at: new Date().toISOString(),
        status_change_reason: 'Job was cancelled'
      })
      .eq('job_id', jobId)
      .in('status', ['pending', 'under_review']);
  }

  /**
   * Expire all applications for a job
   */
  private async expireAllApplications(jobId: string): Promise<void> {
    await this.supabase
      .from('job_applications')
      .update({ 
        status: 'expired',
        updated_at: new Date().toISOString(),
        status_change_reason: 'Job was deleted'
      })
      .eq('job_id', jobId)
      .in('status', ['pending', 'under_review', 'rejected']);
  }

  /**
   * Handle job completion effects
   */
  private async handleJobCompletion(jobId: string): Promise<void> {
    // Update user completed jobs count (handled by database trigger)
    // Send completion notifications
    // Trigger review request
    // This would be expanded based on business requirements
  }

  /**
   * Send status change notifications
   */
  private async sendStatusChangeNotifications(
    jobId: string,
    oldStatus: JobStatus,
    newStatus: JobStatus,
    userId?: string
  ): Promise<void> {
    try {
      // Get job details for notification
      const { data: job } = await this.supabase
        .from('jobs')
        .select('title')
        .eq('id', jobId)
        .single();

      if (!job) return;

      // Get notification recipients
      const recipients = await this.notificationService.getJobStatusChangeRecipients(jobId, newStatus);

      if (recipients.length === 0) return;

      // Send notifications
      await this.notificationService.sendJobStatusChangeNotifications({
        jobId,
        jobTitle: job.title,
        oldStatus,
        newStatus,
        changedBy: userId || 'system',
        recipients
      });
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      // Don't throw here as the main status update succeeded
    }
  }

  /**
   * Get job status history
   */
  async getJobStatusHistory(jobId: string): Promise<JobStatusHistory[]> {
    try {
      const { data, error } = await this.supabase
        .from('job_status_history')
        .select(`
          *,
          users!job_status_history_changed_by_fkey(
            display_name
          )
        `)
        .eq('job_id', jobId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []).map((row: Tables<'job_status_history'> & { users?: { display_name: string | null } | null }) => ({
        id: row.id,
        job_id: row.job_id,
        old_status: (row.old_status as JobStatus) || undefined,
        new_status: row.new_status as JobStatus,
        changed_by: row.changed_by || undefined,
        changed_by_name: row.users?.display_name || 'System',
        reason: row.reason || undefined,
        created_at: row.created_at
      }));
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return [];
    }
  }

  /**
   * Get available transitions for a job
   */
  async getAvailableTransitions(jobId: string): Promise<StatusTransitionRule[]> {
    try {
      // Get job details
      const { data: job, error } = await this.supabase
        .from('jobs')
        .select('status')
        .eq('id', jobId)
        .single();

      if (error) throw error;

      const currentStatus = job.status as JobStatus;
      const applicationCount = await this.getApplicationCount(jobId);

      // Get valid transitions
      const validTransitions = getValidTransitions(currentStatus);

      // Filter based on conditions
      const availableTransitions: StatusTransitionRule[] = [];

      for (const transition of validTransitions) {
        const validation = await this.validateStatusTransition(
          jobId,
          currentStatus,
          transition.to,
          applicationCount
        );

        if (validation.isValid) {
          availableTransitions.push(transition);
        }
      }

      return availableTransitions;
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return [];
    }
  }
}

// Export a factory function to create the service with Supabase client
export const createJobStatusService = (supabaseClient: SupabaseClient<Database>) => {
  return new JobStatusService(supabaseClient);
};