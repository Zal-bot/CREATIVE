// Notification Service
// Handles sending notifications for job status changes and other events

import { JobStatus } from '@/types/job-management';
import { SupabaseClient } from '@supabase/supabase-js';
import { Database, TablesInsert } from '@/types/supabase';

export interface NotificationRecipient {
  id: string;
  email?: string;
  name: string;
  role: 'creator' | 'connector';
}

export interface NotificationTemplate {
  subject: string;
  body: string;
  type: 'email' | 'in_app' | 'push';
}

export interface JobStatusChangeNotification {
  jobId: string;
  jobTitle: string;
  oldStatus: JobStatus;
  newStatus: JobStatus;
  reason?: string;
  changedBy: string;
  recipients: NotificationRecipient[];
}

// Extension for missing schema tables
type ExtendedDatabase = Database & {
  public: {
    Tables: {
      notification_logs: {
        Row: Record<string, unknown>;
        Insert: Record<string, unknown>;
        Update: Record<string, unknown>;
        Relationships: [];
      };
    };
  };
};

export class NotificationService {
  private supabase: SupabaseClient<Database>;

  constructor(supabaseClient: SupabaseClient<Database>) {
    this.supabase = supabaseClient;
  }

  /**
   * Send notifications for job status changes
   */
  async sendJobStatusChangeNotifications(
    notification: JobStatusChangeNotification
  ): Promise<{ success: boolean; errors: string[] }> {
    const errors: string[] = [];

    try {
      // Get notification preferences and templates
      const templates = this.getStatusChangeTemplates(
        notification.oldStatus,
        notification.newStatus
      );

      // Send notifications to each recipient
      for (const recipient of notification.recipients) {
        for (const template of templates) {
          try {
            await this.sendNotification(recipient, template, notification);
          } catch (error) {
            errors.push(`Failed to send ${template.type} notification to ${recipient.email}`);
          }
        }
      }

      // Log notification in database
      await this.logNotification(notification);

      return { success: errors.length === 0, errors };
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return { success: false, errors: ['Failed to send notifications'] };
    }
  }

  /**
   * Get notification templates for status changes
   */
  private getStatusChangeTemplates(
    oldStatus: JobStatus,
    newStatus: JobStatus
  ): NotificationTemplate[] {
    const templates: NotificationTemplate[] = [];

    // Always send in-app notification
    templates.push({
      type: 'in_app',
      subject: `Job Status Changed: ${this.getStatusLabel(newStatus)}`,
      body: `Job status has been updated from ${this.getStatusLabel(oldStatus)} to ${this.getStatusLabel(newStatus)}.`
    });

    // Send email for critical status changes
    const criticalChanges: JobStatus[] = ['cancelled', 'deleted', 'completed', 'assigned'];
    if (criticalChanges.includes(newStatus)) {
      templates.push({
        type: 'email',
        subject: `Important: Job Status Changed to ${this.getStatusLabel(newStatus)}`,
        body: this.getEmailTemplate(oldStatus, newStatus)
      });
    }

    return templates;
  }

  /**
   * Get email template for status change
   */
  private getEmailTemplate(oldStatus: JobStatus, newStatus: JobStatus): string {
    const statusLabel = this.getStatusLabel(newStatus);
    
    switch (newStatus) {
      case 'cancelled':
        return `
          <h2>Job Cancelled</h2>
          <p>A job you were interested in has been cancelled by the creator.</p>
          <p><strong>Previous Status:</strong> ${this.getStatusLabel(oldStatus)}</p>
          <p><strong>New Status:</strong> ${statusLabel}</p>
          <p>If you had an active application for this job, it has been automatically rejected.</p>
        `;
      
      case 'deleted':
        return `
          <h2>Job Deleted</h2>
          <p>A job has been permanently deleted.</p>
          <p><strong>Previous Status:</strong> ${this.getStatusLabel(oldStatus)}</p>
          <p>All associated applications have been marked as expired.</p>
        `;
      
      case 'completed':
        return `
          <h2>Job Completed</h2>
          <p>A job has been marked as completed!</p>
          <p><strong>Previous Status:</strong> ${this.getStatusLabel(oldStatus)}</p>
          <p><strong>New Status:</strong> ${statusLabel}</p>
          <p>Thank you for your participation in this project.</p>
        `;
      
      case 'assigned':
        return `
          <h2>Job Assigned</h2>
          <p>A job has been assigned to a connector.</p>
          <p><strong>Previous Status:</strong> ${this.getStatusLabel(oldStatus)}</p>
          <p><strong>New Status:</strong> ${statusLabel}</p>
          <p>The work will begin shortly.</p>
        `;
      
      default:
        return `
          <h2>Job Status Updated</h2>
          <p>A job status has been updated.</p>
          <p><strong>Previous Status:</strong> ${this.getStatusLabel(oldStatus)}</p>
          <p><strong>New Status:</strong> ${statusLabel}</p>
        `;
    }
  }

  /**
   * Send individual notification
   */
  private async sendNotification(
    recipient: NotificationRecipient,
    template: NotificationTemplate,
    notification: JobStatusChangeNotification
  ): Promise<void> {
    switch (template.type) {
      case 'in_app':
        await this.sendInAppNotification(recipient, template, notification);
        break;
      
      case 'email':
        await this.sendEmailNotification(recipient, template, notification);
        break;
      
      case 'push':
        await this.sendPushNotification(recipient, template, notification);
        break;
    }
  }

  /**
   * Send in-app notification
   */
  private async sendInAppNotification(
    recipient: NotificationRecipient,
    template: NotificationTemplate,
    notification: JobStatusChangeNotification
  ): Promise<void> {
    await this.supabase
      .from('notifications')
      .insert({
        user_id: recipient.id,
        type: 'job_status_change',
        title: template.subject,
        message: template.body,
        data: {
          job_id: notification.jobId,
          old_status: notification.oldStatus,
          new_status: notification.newStatus,
          reason: notification.reason
        },
        created_at: new Date().toISOString()
      } as TablesInsert<'notifications'>);
  }

  /**
   * Send email notification
   */
  private async sendEmailNotification(
    recipient: NotificationRecipient,
    template: NotificationTemplate,
    notification: JobStatusChangeNotification
  ): Promise<void> {
    // This would integrate with your email service (SendGrid, AWS SES, etc.)
    // For now, we'll use Supabase Edge Functions or a similar service
    
    const emailData = {
      to: recipient.email,
      subject: template.subject,
      html: this.formatEmailBody(template.body, notification, recipient),
      from: 'noreply@yourapp.com'
    };

    // Call email service
    await this.supabase.functions.invoke('send-email', {
      body: emailData
    });
  }

  /**
   * Send push notification
   */
  private async sendPushNotification(
    recipient: NotificationRecipient,
    template: NotificationTemplate,
    notification: JobStatusChangeNotification
  ): Promise<void> {
    // This would integrate with your push notification service
    // For now, we'll just log it
    /* TODO: S28 — replace with structured logger */
  }

  /**
   * Format email body with job and recipient details
   */
  private formatEmailBody(
    body: string,
    notification: JobStatusChangeNotification,
    recipient: NotificationRecipient
  ): string {
    return `
      <html>
        <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px;">
            <h1 style="color: #333; margin-bottom: 20px;">Job Status Update</h1>
            
            <div style="background-color: white; padding: 20px; border-radius: 6px; margin-bottom: 20px;">
              <h3 style="color: #555; margin-top: 0;">Job: ${notification.jobTitle}</h3>
              ${body}
              
              ${notification.reason ? `
                <div style="margin-top: 15px; padding: 10px; background-color: #f1f3f4; border-radius: 4px;">
                  <strong>Reason:</strong> ${notification.reason}
                </div>
              ` : ''}
            </div>
            
            <div style="text-align: center; margin-top: 30px;">
              <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard" 
                 style="background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
                View Dashboard
              </a>
            </div>
            
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; text-align: center; color: #666; font-size: 12px;">
              <p>This is an automated notification from Your App Name.</p>
              <p>If you no longer wish to receive these notifications, you can update your preferences in your account settings.</p>
            </div>
          </div>
        </body>
      </html>
    `;
  }

  /**
   * Log notification in database
   */
  private async logNotification(notification: JobStatusChangeNotification): Promise<void> {
    await (this.supabase as unknown as SupabaseClient<ExtendedDatabase>)
      .from('notification_logs')
      .insert({
        job_id: notification.jobId,
        event_type: 'status_change',
        old_status: notification.oldStatus,
        new_status: notification.newStatus,
        reason: notification.reason,
        changed_by: notification.changedBy,
        recipient_count: notification.recipients.length,
        created_at: new Date().toISOString()
      } as Record<string, unknown>);
  }

  /**
   * Get recipients for job status change notifications
   */
  async getJobStatusChangeRecipients(
    jobId: string,
    newStatus: JobStatus
  ): Promise<NotificationRecipient[]> {
    const recipients: NotificationRecipient[] = [];

    try {
      // Get job creator
      const { data: job } = await this.supabase
        .from('jobs')
        .select(`
          creator_id,
          assigned_to,
          users!jobs_creator_id_fkey (id, display_name)
        `)
        .eq('id', jobId)
        .single();

      if (job?.users) {
        recipients.push({
          id: job.users.id,
          email: '', // Not available in users table
          name: job.users.display_name,
          role: 'creator'
        });
      }

      // Get assigned connector if applicable
      if (job?.assigned_to) {
        const { data: assignedUser } = await this.supabase
          .from('users')
          .select('id, display_name')
          .eq('id', job.assigned_to)
          .single();

        if (assignedUser) {
          recipients.push({
            id: assignedUser.id,
            email: '',
            name: assignedUser.display_name,
            role: 'connector'
          });
        }
      }

      // Get applicants for certain status changes
      const applicantStatuses = ['cancelled', 'deleted', 'completed'];
      if (applicantStatuses.includes(newStatus)) {
        const { data: applicants } = await this.supabase
          .from('job_applications')
          .select(`
            user_id,
            users (id, display_name)
          `)
          .eq('job_id', jobId)
          .in('status', ['pending', 'under_review', 'accepted']);

        if (applicants) {
          for (const application of applicants) {
            if (application.users && !recipients.find(r => r.id === application.users.id)) {
              recipients.push({
                id: application.users.id,
                email: '',
                name: application.users.display_name,
                role: 'connector'
              });
            }
          }
        }
      }

      return recipients;
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return recipients;
    }
  }

  /**
   * Get human-readable status label
   */
  private getStatusLabel(status: JobStatus): string {
    const labels: Record<JobStatus, string> = {
      draft: 'Draft',
      active: 'Active',
      paused: 'Paused',
      assigned: 'Assigned',
      in_progress: 'In Progress',
      completed: 'Completed',
      cancelled: 'Cancelled',
      deleted: 'Deleted'
    };
    
    return labels[status] || status;
  }
}

// Export factory function
export const createNotificationService = (supabaseClient: SupabaseClient<Database>) => {
  return new NotificationService(supabaseClient);
};