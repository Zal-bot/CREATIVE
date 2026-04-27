// Job Deletion Service
// Handles job deletion, validation, cleanup, and recovery

import { createNotificationService, NotificationService } from './notificationService';
import { SupabaseClient } from '@supabase/supabase-js';
import { Database, Tables, TablesInsert, TablesUpdate } from '@/types/supabase';

// Extension for missing schema tables
type ExtendedDatabase = Database & {
  public: {
    Tables: {
      job_deletion_logs: {
        Row: Record<string, unknown>;
        Insert: Record<string, unknown>;
        Update: Record<string, unknown>;
        Relationships: [];
      };
      notification_logs: {
        Row: Record<string, unknown>;
        Insert: Record<string, unknown>;
        Update: Record<string, unknown>;
        Relationships: [];
      };
      job_bookmarks: {
        Row: Record<string, unknown>;
        Insert: Record<string, unknown>;
        Update: Record<string, unknown>;
        Relationships: [];
      };
      job_views: {
        Row: Record<string, unknown>;
        Insert: Record<string, unknown>;
        Update: Record<string, unknown>;
        Relationships: [];
      };
    };
  };
};

type LoggableTable = keyof Database['public']['Tables'] | keyof ExtendedDatabase['public']['Tables'];

type JobWithRelations = Tables<'jobs'> & {
  job_applications?: (Tables<'job_applications'> & {
    users?: { id: string; display_name: string | null } | null;
  })[];
  users?: { id: string; display_name: string | null } | null;
};

export interface DeletionValidation {
  canDelete: boolean;
  warnings: string[];
  blockers: string[];
  affectedData: {
    applications: number;
    activeApplications: number;
    assignedUser?: {
      id: string;
      name: string;
      email: string;
    };
    completedWork?: boolean;
    hasPayments?: boolean;
    hasReviews?: boolean;
  };
}

export interface DeletionResult {
  success: boolean;
  error?: string;
  deletedData?: {
    jobId: string;
    applicationsAffected: number;
    usersNotified: number;
  };
}

export class JobDeletionService {
  private supabase: SupabaseClient<Database>;
  private notificationService: NotificationService;

  constructor(supabaseClient: SupabaseClient<Database>) {
    this.supabase = supabaseClient;
    this.notificationService = createNotificationService(supabaseClient);
  }

  /**
   * Validate if a job can be deleted
   */
  async validateDeletion(
    jobId: string,
    deletionType: 'soft' | 'permanent'
  ): Promise<DeletionValidation> {
    try {
      // Get job details with related data
      const { data: jobData, error: jobError } = await this.supabase
        .from('jobs')
        .select(`
          *,
          job_applications (
            id,
            status,
            user_id,
            users (id, display_name)
          ),
          users!jobs_assigned_to_fkey (
            id,
            display_name
          )
        `)
        .eq('id', jobId)
        .single();

      if (jobError || !jobData) {
        return {
          canDelete: false,
          warnings: [],
          blockers: ['Job not found'],
          affectedData: { applications: 0, activeApplications: 0 }
        };
      }

      const job = jobData as unknown as JobWithRelations;
      const validation: DeletionValidation = {
        canDelete: true,
        warnings: [],
        blockers: [],
        affectedData: {
          applications: job.job_applications?.length || 0,
          activeApplications: 0,
          completedWork: job.status === 'completed',
          hasPayments: false,
          hasReviews: false
        }
      };

      // Count active applications
      const activeApplications = job.job_applications?.filter((app) => 
        ['pending', 'under_review', 'accepted'].includes(app.status || '')
      ) || [];
      validation.affectedData.activeApplications = activeApplications.length;

      // Check for assigned user
      if (job.assigned_to && job.users) {
        validation.affectedData.assignedUser = {
          id: job.users.id,
          name: job.users.display_name || 'Unknown',
          email: '' // Email not available in users table
        };
      }

      // Check for reviews (if reviews table exists)
      try {
        const { data: reviews } = await (this.supabase as unknown as SupabaseClient<ExtendedDatabase>)
          .from('reviews' as never)
          .select('id')
          .eq('job_id', jobId)
          .limit(1);
        
        validation.affectedData.hasReviews = (reviews?.length || 0) > 0;
      } catch (error) {
        // Reviews table doesn't exist or other error
        validation.affectedData.hasReviews = false;
      }

      // Add warnings based on job state
      if (validation.affectedData.activeApplications > 0) {
        validation.warnings.push(
          `${validation.affectedData.activeApplications} active applications will be automatically rejected`
        );
      }

      if (validation.affectedData.assignedUser) {
        validation.warnings.push(
          `Job is assigned to ${validation.affectedData.assignedUser.name} - they will be notified`
        );
      }

      if (jobData.status === 'in_progress') {
        validation.warnings.push(
          'Job is currently in progress - this may disrupt ongoing work'
        );
      }

      if (validation.affectedData.completedWork) {
        validation.warnings.push(
          'Job has been completed - consider archiving instead of deleting'
        );
      }

      if (validation.affectedData.hasReviews) {
        validation.warnings.push(
          'Job has reviews that will be preserved for user profiles'
        );
      }

      // Add blockers for permanent deletion
      if (deletionType === 'permanent') {
        if (validation.affectedData.completedWork) {
          validation.blockers.push(
            'Completed jobs cannot be permanently deleted for audit and legal compliance'
          );
        }

        if (jobData.status === 'in_progress') {
          validation.blockers.push(
            'Jobs in progress cannot be permanently deleted - complete or cancel first'
          );
        }
      }

      // Check user permissions
      const { data: { user } } = await this.supabase.auth.getUser();
      if (user) {
        const { data: userData } = await this.supabase
          .from('users')
          .select('id, role')
          .eq('auth_id', user.id)
          .single();

        if (userData && jobData.creator_id !== userData.id && userData.role !== 'admin') {
          validation.blockers.push('Only job creators or administrators can delete jobs');
        }
      }

      validation.canDelete = validation.blockers.length === 0;
      return validation;
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return {
        canDelete: false,
        warnings: [],
        blockers: ['Failed to validate deletion - please try again'],
        affectedData: { applications: 0, activeApplications: 0 }
      };
    }
  }

  /**
   * Soft delete a job
   */
  async softDeleteJob(
    jobId: string,
    reason?: string,
    userId?: string
  ): Promise<DeletionResult> {
    try {
      // Validate deletion
      const validation = await this.validateDeletion(jobId, 'soft');
      if (!validation.canDelete) {
        return {
          success: false,
          error: validation.blockers.join(', ')
        };
      }

      // Get job data before deletion
      const { data: job, error: fetchError } = await this.supabase
        .from('jobs')
        .select(`
          *,
          job_applications (
            id,
            status,
            user_id,
            users (display_name)
          )
        `)
        .eq('id', jobId)
        .single();

      if (fetchError || !job) {
        return { success: false, error: 'Job not found' };
      }

      // Soft delete the job
      const { error: deleteError } = await this.supabase
        .from('jobs')
        .update({
          deleted_at: new Date().toISOString(),
          status: 'deleted',
          updated_at: new Date().toISOString()
        })
        .eq('id', jobId);

      if (deleteError) {
        return { success: false, error: 'Failed to delete job' };
      }

      // Handle active applications
      const activeApplications = (job as unknown as JobWithRelations).job_applications?.filter((app) => 
        ['pending', 'under_review', 'accepted'].includes(app.status || '')
      ) || [];

      if (activeApplications.length > 0) {
        await this.handleApplicationsOnDeletion(jobId, activeApplications, 'soft', reason);
      }

      // Send notifications
      await this.sendDeletionNotifications(job as unknown as JobWithRelations, 'soft', reason, userId);

      // Log the deletion
      await this.logDeletion(jobId, 'soft', reason, userId, {
        applicationsAffected: activeApplications.length,
        jobStatus: job.status
      });

      return {
        success: true,
        deletedData: {
          jobId,
          applicationsAffected: activeApplications.length,
          usersNotified: activeApplications.length + (job.assigned_to ? 1 : 0)
        }
      };
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return { success: false, error: 'An unexpected error occurred' };
    }
  }

  /**
   * Permanently delete a job
   */
  async permanentDeleteJob(
    jobId: string,
    reason: string,
    userId?: string
  ): Promise<DeletionResult> {
    try {
      // Validate deletion
      const validation = await this.validateDeletion(jobId, 'permanent');
      if (!validation.canDelete) {
        return {
          success: false,
          error: validation.blockers.join(', ')
        };
      }

      // Get job data before deletion
      const { data: job, error: fetchError } = await this.supabase
        .from('jobs')
        .select(`
          *,
          job_applications (
            id,
            status,
            user_id,
            users (display_name)
          )
        `)
        .eq('id', jobId)
        .single();

      if (fetchError || !job) {
        return { success: false, error: 'Job not found' };
      }

      // Log the deletion before removing data
      const jobWithApps = job as unknown as JobWithRelations;
      await this.logDeletion(jobId, 'permanent', reason, userId, {
        applicationsAffected: jobWithApps.job_applications?.length || 0,
        jobStatus: job.status,
        jobData: job // Store complete job data for audit
      });

      // Send notifications before deletion
      await this.sendDeletionNotifications(jobWithApps, 'permanent', reason, userId);

      // Handle applications
      if (jobWithApps.job_applications && jobWithApps.job_applications.length > 0) {
        await this.handleApplicationsOnDeletion(jobId, jobWithApps.job_applications, 'permanent', reason);
      }

      // Permanently delete related data in correct order
      await this.cleanupJobData(jobId);

      // Finally delete the job
      const { error: deleteError } = await this.supabase
        .from('jobs')
        .delete()
        .eq('id', jobId);

      if (deleteError) {
        return { success: false, error: 'Failed to permanently delete job' };
      }

      return {
        success: true,
        deletedData: {
          jobId,
          applicationsAffected: jobWithApps.job_applications?.length || 0,
          usersNotified: (jobWithApps.job_applications?.length || 0) + (job.assigned_to ? 1 : 0)
        }
      };
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return { success: false, error: 'An unexpected error occurred' };
    }
  }

  /**
   * Restore a soft-deleted job
   */
  async restoreJob(jobId: string, userId?: string): Promise<DeletionResult> {
    try {
      // Check if job exists and is soft-deleted
      const { data: job, error: fetchError } = await this.supabase
        .from('jobs')
        .select('*')
        .eq('id', jobId)
        .not('deleted_at', 'is', null)
        .single();

      if (fetchError || !job) {
        return { success: false, error: 'Deleted job not found' };
      }

      // Restore the job
      const { error: restoreError } = await this.supabase
        .from('jobs')
        .update({
          deleted_at: null,
          status: 'draft', // Or we should probably read the previous status, but draft is safe
          updated_at: new Date().toISOString()
        })
        .eq('id', jobId);

      if (restoreError) {
        return { success: false, error: 'Failed to restore job' };
      }

      // Log the restoration
      await this.logDeletion(jobId, 'restore', 'Job restored', userId, {
        restoredAt: new Date().toISOString()
      });

      // Send restoration notifications
      await this.sendRestorationNotifications(job as unknown as JobWithRelations, userId);

      return { success: true };
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return { success: false, error: 'An unexpected error occurred' };
    }
  }

  /**
   * Handle applications when job is deleted
   */
  private async handleApplicationsOnDeletion(
    jobId: string,
    applications: { status: string }[],
    deletionType: 'soft' | 'permanent',
    reason?: string
  ): Promise<void> {
    try {
      const activeApplications = applications.filter(app => 
        ['pending', 'under_review', 'accepted'].includes(app.status)
      );

      if (activeApplications.length === 0) return;

      // Update application status based on deletion type
      const newStatus = deletionType === 'permanent' ? 'expired' : 'rejected';
      const feedback = deletionType === 'permanent' 
        ? 'Job was permanently deleted'
        : `Job was deleted. Reason: ${reason || 'No reason provided'}`;

      await this.supabase
        .from('job_applications')
        .update({
          status: newStatus,
          feedback: feedback,
          updated_at: new Date().toISOString()
        })
        .eq('job_id', jobId)
        .in('status', ['pending', 'under_review', 'accepted']);

    } catch (error) {
      /* TODO: S28 — replace with structured logger */
    }
  }

  /**
   * Clean up job-related data for permanent deletion
   */
  private async cleanupJobData(jobId: string): Promise<void> {
    try {
      // Delete in order to respect foreign key constraints
      const tables: LoggableTable[] = [
        'job_edit_history',
        'job_status_history',
        'application_status_history', // via job_applications cascade
        'job_applications',
        'job_bookmarks',
        'job_views',
        'notifications' // where job_id is referenced
      ];

      for (const table of tables) {
        try {
          if (table === 'notifications') {
            // Delete notifications that reference this job
            await this.supabase
              .from('notifications')
              .delete()
              .eq('data->job_id', jobId);
          } else {
            await this.supabase
              .from(table as 'jobs')
              .delete()
              .eq('job_id', jobId);
          }
        } catch (error) {
          /* TODO: S28 — replace with structured logger */
          // Continue with other tables even if one fails
        }
      }
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
    }
  }

  /**
   * Send deletion notifications
   */
  private async sendDeletionNotifications(
    job: JobWithRelations,
    deletionType: 'soft' | 'permanent',
    reason?: string,
    userId?: string
  ): Promise<void> {
    try {
      const notifications: TablesInsert<'notifications'>[] = [];

      // Notify applicants
      if (job.job_applications) {
        for (const application of job.job_applications) {
          if (['pending', 'under_review', 'accepted'].includes(application.status)) {
            notifications.push({
              user_id: application.user_id,
              type: 'job_deleted',
              title: `Job ${deletionType === 'permanent' ? 'Permanently ' : ''}Deleted`,
              message: `The job "${job.title}" has been ${deletionType === 'permanent' ? 'permanently ' : ''}deleted.`,
              data: {
                job_id: job.id,
                job_title: job.title,
                deletion_type: deletionType,
                reason: reason
              },
              created_at: new Date().toISOString()
            });
          }
        }
      }

      // Notify assigned user
      if (job.assigned_to && job.assigned_to !== userId) {
        notifications.push({
          user_id: job.assigned_to,
          type: 'job_deleted',
          title: `Assigned Job ${deletionType === 'permanent' ? 'Permanently ' : ''}Deleted`,
          message: `The job "${job.title}" you were working on has been ${deletionType === 'permanent' ? 'permanently ' : ''}deleted.`,
          data: {
            job_id: job.id,
            job_title: job.title,
            deletion_type: deletionType,
            reason: reason
          },
          created_at: new Date().toISOString()
        });
      }

      if (notifications.length > 0) {
        await this.supabase
          .from('notifications')
          .insert(notifications);
      }
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
    }
  }

  /**
   * Send restoration notifications
   */
  private async sendRestorationNotifications(job: JobWithRelations, userId?: string): Promise<void> {
    try {
      // Notify job creator if different from restorer
      if (job.creator_id && job.creator_id !== userId) {
        await this.supabase
          .from('notifications')
          .insert({
            user_id: job.creator_id,
            type: 'job_restored',
            title: 'Job Restored',
            message: `Your job "${job.title}" has been restored and is now active again.`,
            data: {
              job_id: job.id,
              job_title: job.title
            },
            created_at: new Date().toISOString()
          } as TablesInsert<'notifications'>);
      }
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
    }
  }

  /**
   * Log deletion activity
   */
  private async logDeletion(
    jobId: string,
    action: 'soft' | 'permanent' | 'restore',
    reason?: string,
    userId?: string,
    metadata?: Record<string, unknown>
  ): Promise<void> {
    try {
      await (this.supabase as unknown as SupabaseClient<ExtendedDatabase>)
        .from('job_deletion_logs')
        .insert({
          job_id: jobId,
          action: action,
          reason: reason,
          performed_by: userId,
          metadata: (metadata || {}),
          created_at: new Date().toISOString()
        });
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
    }
  }

  /**
   * Get deletion history for a job
   */
  async getDeletionHistory(jobId: string): Promise<Record<string, unknown>[]> {
    try {
      const { data, error } = await (this.supabase as unknown as SupabaseClient<ExtendedDatabase>)
        .from('job_deletion_logs')
        .select(`
          *,
          users!job_deletion_logs_performed_by_fkey(display_name)
        `)
        .eq('job_id', jobId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data as Record<string, unknown>[]) || [];
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return [];
    }
  }

  /**
   * Get deleted jobs (for admin/recovery purposes)
   */
  async getDeletedJobs(limit: number = 50): Promise<Record<string, unknown>[]> {
    try {
      const { data, error } = await this.supabase
        .from('jobs')
        .select(`
          *,
          users!jobs_creator_id_fkey (display_name)
        `)
        .not('deleted_at', 'is', null)
        .order('deleted_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data || [];
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return [];
    }
  }
}

// Export factory function
export const createJobDeletionService = (supabaseClient: SupabaseClient<Database>) => {
  return new JobDeletionService(supabaseClient);
};