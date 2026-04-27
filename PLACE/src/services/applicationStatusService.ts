// Application Status Service
// Handles application status tracking, history, and notifications

import { ApplicationStatus, StatusTransitionRule, JobStatus } from '@/types/job-management';
import { createNotificationService, NotificationService } from './notificationService';
import { SupabaseClient } from '@supabase/supabase-js';
import { Database, Tables, TablesUpdate } from '@/types/supabase';

export interface ApplicationStatusHistoryEntry {
  id: string;
  application_id: string;
  old_status: string;
  new_status: string;
  changed_by: string | null;
  changed_by_name: string;
  reason?: string | null;
  created_at: string;
}

export interface StatusChangeNotification {
  applicationId: string;
  jobId: string;
  jobTitle: string;
  applicantId: string;
  applicantName: string;
  applicantEmail: string;
  oldStatus: string;
  newStatus: string;
  feedback?: string;
  changedBy: string;
}

export class ApplicationStatusService {
  private supabase: SupabaseClient<Database>;
  private notificationService: NotificationService;

  constructor(supabaseClient: SupabaseClient<Database>) {
    this.supabase = supabaseClient;
    this.notificationService = createNotificationService(supabaseClient);
  }

  /**
   * Get application status history
   */
  async getApplicationStatusHistory(applicationId: string): Promise<ApplicationStatusHistoryEntry[]> {
    try {
      const { data, error } = await this.supabase
        .from('application_status_history')
        .select(`
          *,
          users!application_status_history_changed_by_fkey(
            display_name
          )
        `)
        .eq('application_id', applicationId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Map the results to our internal interface
      return (data || []).map((row: Tables<'application_status_history'> & { users?: { display_name: string | null } | null }) => ({
        id: row.id,
        application_id: row.application_id,
        old_status: row.old_status as ApplicationStatus,
        new_status: row.new_status as ApplicationStatus,
        changed_by: row.changed_by,
        changed_by_name: row.users?.display_name || 'System',
        reason: row.reason,
        created_at: row.created_at
      }));
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return [];
    }
  }

  /**
   * Log status change
   */
  async logStatusChange(
    applicationId: string,
    oldStatus: string,
    newStatus: string,
    userId: string,
    reason?: string,
    feedback?: string,
    metadata?: Record<string, unknown>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const insertData = {
        application_id: applicationId,
        old_status: oldStatus as Database["public"]["Enums"]["application_status"],
        new_status: newStatus as Database["public"]["Enums"]["application_status"],
        changed_by: userId,
        reason,
        created_at: new Date().toISOString()
      };

      const { error } = await this.supabase
        .from('application_status_history')
        .insert(insertData);

      if (error) throw error;
      return { success: true };
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return { success: false, error: 'Failed to log status change' };
    }
  }

  /**
   * Send status change notifications
   */
  async sendStatusChangeNotifications(
    notification: StatusChangeNotification
  ): Promise<{ success: boolean; errors: string[] }> {
    const errors: string[] = [];

    try {
      // Send notification to applicant
      await this.sendApplicantNotification(notification);

      // Send notification to job creator (if different from changer)
      await this.sendCreatorNotification(notification);

      // Send email notifications for critical status changes
      if (['accepted', 'rejected'].includes(notification.newStatus)) {
        await this.sendEmailNotification(notification);
      }

      return { success: errors.length === 0, errors };
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return { success: false, errors: ['Failed to send notifications'] };
    }
  }

  /**
   * Send notification to applicant
   */
  private async sendApplicantNotification(notification: StatusChangeNotification): Promise<void> {
    const statusMessages: Record<string, string> = {
      under_review: 'Your application is now under review',
      accepted: 'Congratulations! Your application has been accepted',
      rejected: 'Your application was not selected this time',
      withdrawn: 'Your application has been withdrawn'
    };

    const message = statusMessages[notification.newStatus] || 'Your application status has been updated';

    await this.supabase
      .from('notifications')
      .insert({
        user_id: notification.applicantId,
        type: 'application_status_change',
        title: 'Application Status Update',
        message: message,
        data: {
          application_id: notification.applicationId,
          job_id: notification.jobId,
          job_title: notification.jobTitle,
          old_status: notification.oldStatus,
          new_status: notification.newStatus,
          feedback: notification.feedback
        },
        created_at: new Date().toISOString()
      });
  }

  /**
   * Send notification to job creator
   */
  private async sendCreatorNotification(notification: StatusChangeNotification): Promise<void> {
    try {
      // Get job creator
      const { data: job } = await this.supabase
        .from('jobs')
        .select('creator_id')
        .eq('id', notification.jobId)
        .single();

      if (!job) return;

      // Don't notify creator if they made the change
      if (job.creator_id === notification.changedBy) return;

      const statusMessages: Record<string, string> = {
        under_review: `Application from ${notification.applicantName} is under review`,
        accepted: `Application from ${notification.applicantName} has been accepted`,
        rejected: `Application from ${notification.applicantName} has been rejected`,
        withdrawn: `${notification.applicantName} has withdrawn their application`
      };

      const message = statusMessages[notification.newStatus] || 
        `Application status updated for ${notification.applicantName}`;

      await this.supabase
        .from('notifications')
        .insert({
          user_id: job.creator_id,
          type: 'application_status_change',
          title: 'Application Update',
          message: message,
          data: {
            application_id: notification.applicationId,
            job_id: notification.jobId,
            job_title: notification.jobTitle,
            applicant_name: notification.applicantName,
            old_status: notification.oldStatus,
            new_status: notification.newStatus
          },
          created_at: new Date().toISOString()
        });
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
    }
  }

  /**
   * Send email notification
   */
  private async sendEmailNotification(notification: StatusChangeNotification): Promise<void> {
    try {
      const emailData = {
        to: notification.applicantEmail,
        subject: `Application ${notification.newStatus === 'accepted' ? 'Accepted' : 'Update'} - ${notification.jobTitle}`,
        template: 'application_status_change',
        data: {
          applicant_name: notification.applicantName,
          job_title: notification.jobTitle,
          old_status: notification.oldStatus,
          new_status: notification.newStatus,
          feedback: notification.feedback,
          status_color: this.getStatusColor(notification.newStatus),
          dashboard_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard`
        }
      };

      // Call email service (would be implemented based on your email provider)
      await this.supabase.functions.invoke('send-email', {
        body: emailData
      });
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
    }
  }

  /**
   * Get status color for email templates
   */
  private getStatusColor(status: string): string {
    switch (status) {
      case 'accepted':
        return '#10B981'; // green
      case 'rejected':
        return '#EF4444'; // red
      case 'under_review':
        return '#3B82F6'; // blue
      case 'pending':
        return '#F59E0B'; // yellow
      default:
        return '#6B7280'; // gray
    }
  }

  /**
   * Get application status statistics
   */
  async getApplicationStatusStats(
    applicationId: string
  ): Promise<{
    totalChanges: number;
    timeInCurrentStatus: number;
    averageTimePerStatus: Record<string, number>;
    statusDuration: Record<string, number>;
  }> {
    try {
      const history = await this.getApplicationStatusHistory(applicationId);
      
      if (history.length === 0) {
        return {
          totalChanges: 0,
          timeInCurrentStatus: 0,
          averageTimePerStatus: {},
          statusDuration: {}
        };
      }

      const totalChanges = history.length;
      const now = new Date();
      const currentStatusStart = new Date(history[0].created_at);
      const timeInCurrentStatus = now.getTime() - currentStatusStart.getTime();

      // Calculate time spent in each status
      const statusDuration: Record<string, number> = {};
      const statusCounts: Record<string, number> = {};

      for (let i = 0; i < history.length; i++) {
        const entry = history[i];
        const nextEntry = history[i + 1];
        
        const startTime = new Date(entry.created_at);
        const endTime = nextEntry ? new Date(nextEntry.created_at) : now;
        const duration = endTime.getTime() - startTime.getTime();

        if (!statusDuration[entry.new_status]) {
          statusDuration[entry.new_status] = 0;
          statusCounts[entry.new_status] = 0;
        }

        statusDuration[entry.new_status] += duration;
        statusCounts[entry.new_status]++;
      }

      // Calculate average time per status
      const averageTimePerStatus: Record<string, number> = {};
      Object.keys(statusDuration).forEach(status => {
        averageTimePerStatus[status] = statusDuration[status] / statusCounts[status];
      });

      return {
        totalChanges,
        timeInCurrentStatus,
        averageTimePerStatus,
        statusDuration
      };
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return {
        totalChanges: 0,
        timeInCurrentStatus: 0,
        averageTimePerStatus: {},
        statusDuration: {}
      };
    }
  }

  /**
   * Get applications with status changes in date range
   */
  async getApplicationsWithStatusChanges(
    startDate: Date,
    endDate: Date,
    jobId?: string
  ): Promise<{
    applicationId: string;
    jobId: string;
    jobTitle: string;
    applicantName: string;
    statusChanges: ApplicationStatusHistoryEntry[];
  }[]> {
    try {
      let query = this.supabase
        .from('application_status_history')
        .select(`
          *,
          job_applications (
            id,
            job_id,
            users (display_name),
            jobs (title)
          )
        `)
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString())
        .order('created_at', { ascending: false });

      if (jobId) {
        query = query.eq('job_applications.job_id', jobId);
      }

      const { data, error } = await query;

      if (error) throw error;

      // Group by application
      const grouped: Record<string, { applicationId: string; jobId: string; jobTitle: string; applicantName: string; statusChanges: ApplicationStatusHistoryEntry[] }> = {};
      
      data?.forEach((entry) => {
        const appId = entry.application_id;
        if (!grouped[appId]) {
          grouped[appId] = {
            applicationId: appId,
            jobId: entry.job_applications?.job_id || '',
            jobTitle: entry.job_applications?.jobs?.title || 'Unknown Job',
            applicantName: entry.job_applications?.users?.display_name || 'Unknown Applicant',
            statusChanges: []
          };
        }
        grouped[appId].statusChanges.push(entry as unknown as ApplicationStatusHistoryEntry);
      });

      return Object.values(grouped);
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return [];
    }
  }

  /**
   * Create automated status change (for system events)
   */
  async createAutomatedStatusChange(
    applicationId: string,
    newStatus: string,
    reason: string,
    systemUserId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Get current application status
      const { data: application, error: fetchError } = await this.supabase
        .from('job_applications')
        .select('status')
        .eq('id', applicationId)
        .single();

      if (fetchError || !application) {
        return { success: false, error: 'Application not found' };
      }

      // Log the automated change
      const logResult = await this.logStatusChange(
        applicationId,
        application.status || 'pending',
        newStatus,
        systemUserId,
        reason,
        undefined,
        { automated: true }
      );

      if (!logResult.success) {
        return logResult;
      }

      // Update application status
      const { error: updateError } = await this.supabase
        .from('job_applications')
        .update({ 
          status: newStatus as Database["public"]["Enums"]["application_status"],
          updated_at: new Date().toISOString(),
          status_change_reason: reason // This will be picked up by the trigger
        } as TablesUpdate<'job_applications'>)
        .eq('id', applicationId);

      if (updateError) {
        return { success: false, error: 'Failed to update application status' };
      }

      return { success: true };
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return { success: false, error: 'An unexpected error occurred' };
    }
  }
}

// Export factory function
export const createApplicationStatusService = (supabaseClient: SupabaseClient<Database>) => {
  return new ApplicationStatusService(supabaseClient);
};