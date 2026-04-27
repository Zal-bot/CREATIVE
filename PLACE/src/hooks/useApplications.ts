"use client";

import { useState, useCallback, useEffect } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { 
  createApplicationService, 
  Application, 
  ApplicationUpdateResult 
} from '@/services/applicationService';

interface UseApplicationsOptions {
  jobId: string;
  autoRefresh?: boolean;
  onApplicationUpdate?: (application: Application) => void;
  onError?: (error: string) => void;
}

interface UseApplicationsReturn {
  applications: Application[];
  stats: {
    total: number;
    pending: number;
    under_review: number;
    accepted: number;
    rejected: number;
    withdrawn: number;
  };
  isLoading: boolean;
  isUpdating: boolean;
  canManage: boolean;
  error: string | null;
  updateApplication: (applicationId: string, status: string, feedback?: string) => Promise<boolean>;
  bulkUpdateApplications: (applicationIds: string[], status: string, feedback?: string) => Promise<{ success: boolean; updated: number; errors: string[] }>;
  withdrawApplication: (applicationId: string, reason?: string) => Promise<boolean>;
  refreshApplications: () => Promise<void>;
}

export function useApplications({
  jobId,
  autoRefresh = true,
  onApplicationUpdate,
  onError
}: UseApplicationsOptions): UseApplicationsReturn {
  const [applications, setApplications] = useState<Application[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    under_review: 0,
    accepted: 0,
    rejected: 0,
    withdrawn: 0
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [canManage, setCanManage] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClientComponentClient();
  const applicationService = createApplicationService(supabase);

  /**
   * Fetch applications for the job
   */
  const refreshApplications = useCallback(async () => {
    if (!jobId) return;

    try {
      setIsLoading(true);
      setError(null);

      // Fetch applications and stats in parallel
      const [applicationsData, statsData] = await Promise.all([
        applicationService.getJobApplications(jobId),
        applicationService.getApplicationStats(jobId)
      ]);

      setApplications(applicationsData);
      setStats(statsData);

      // Check management permissions
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const canManageApps = await applicationService.canManageApplications(jobId, user.id);
        setCanManage(canManageApps);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch applications';
      setError(errorMessage);
      onError?.(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [jobId, applicationService, supabase, onError]);

  /**
   * Update single application status
   */
  const updateApplication = useCallback(async (
    applicationId: string,
    status: string,
    feedback?: string
  ): Promise<boolean> => {
    try {
      setIsUpdating(true);
      setError(null);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setError('User not authenticated');
        onError?.('User not authenticated');
        return false;
      }

      const result = await applicationService.updateApplicationStatus(
        applicationId,
        status,
        feedback,
      );

      if (result.success && result.updatedApplication) {
        // Update local state
        setApplications(prev => 
          prev.map(app => 
            app.id === applicationId ? result.updatedApplication! : app
          )
        );

        // Update stats
        await applicationService.getApplicationStats(jobId).then(setStats);

        onApplicationUpdate?.(result.updatedApplication);
        return true;
      } else {
        const errorMessage = result.error || 'Failed to update application';
        setError(errorMessage);
        onError?.(errorMessage);
        return false;
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update application';
      setError(errorMessage);
      onError?.(errorMessage);
      return false;
    } finally {
      setIsUpdating(false);
    }
  }, [applicationService, supabase, jobId, onApplicationUpdate, onError]);

  /**
   * Bulk update applications
   */
  const bulkUpdateApplications = useCallback(async (
    applicationIds: string[],
    status: string,
    feedback?: string
  ): Promise<{ success: boolean; updated: number; errors: string[] }> => {
    try {
      setIsUpdating(true);
      setError(null);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setError('User not authenticated');
        onError?.('User not authenticated');
        return { success: false, updated: 0, errors: ['User not authenticated'] };
      }

      const result = await applicationService.bulkUpdateApplications(
        applicationIds,
        status,
        feedback,
      );

      if (result.updated > 0) {
        // Refresh applications to get updated data
        await refreshApplications();
      }

      if (result.errors.length > 0) {
        const errorMessage = `${result.errors.length} applications failed to update`;
        setError(errorMessage);
        onError?.(errorMessage);
      }

      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update applications';
      setError(errorMessage);
      onError?.(errorMessage);
      return { success: false, updated: 0, errors: [errorMessage] };
    } finally {
      setIsUpdating(false);
    }
  }, [applicationService, supabase, refreshApplications, onError]);

  /**
   * Withdraw application (for applicants)
   */
  const withdrawApplication = useCallback(async (
    applicationId: string,
    reason?: string
  ): Promise<boolean> => {
    try {
      setIsUpdating(true);
      setError(null);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setError('User not authenticated');
        onError?.('User not authenticated');
        return false;
      }

      const result = await applicationService.withdrawApplication(
        applicationId,
        reason
      );

      if (result.success && result.updatedApplication) {
        // Update local state
        setApplications(prev => 
          prev.map(app => 
            app.id === applicationId ? result.updatedApplication! : app
          )
        );

        // Update stats
        await applicationService.getApplicationStats(jobId).then(setStats);

        onApplicationUpdate?.(result.updatedApplication);
        return true;
      } else {
        const errorMessage = result.error || 'Failed to withdraw application';
        setError(errorMessage);
        onError?.(errorMessage);
        return false;
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to withdraw application';
      setError(errorMessage);
      onError?.(errorMessage);
      return false;
    } finally {
      setIsUpdating(false);
    }
  }, [applicationService, supabase, jobId, onApplicationUpdate, onError]);

  /**
   * Initialize data on mount
   */
  useEffect(() => {
    if (jobId) {
      refreshApplications();
    }
  }, [jobId, refreshApplications]);

  /**
   * Set up real-time subscription for application changes
   */
  useEffect(() => {
    if (!jobId || !autoRefresh) return;

    const channel = supabase
      .channel(`applications-${jobId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'job_applications',
          filter: `job_id=eq.${jobId}`
        },
        () => {
          refreshApplications();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'job_applications',
          filter: `job_id=eq.${jobId}`
        },
        () => {
          refreshApplications();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'job_applications',
          filter: `job_id=eq.${jobId}`
        },
        () => {
          refreshApplications();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [jobId, autoRefresh, supabase, refreshApplications]);

  return {
    applications,
    stats,
    isLoading,
    isUpdating,
    canManage,
    error,
    updateApplication,
    bulkUpdateApplications,
    withdrawApplication,
    refreshApplications
  };
}

// Hook for managing a single application (for applicants)
export function useApplication(applicationId: string) {
  const [application, setApplication] = useState<Application | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClientComponentClient();
  const applicationService = createApplicationService(supabase);

  const fetchApplication = useCallback(async () => {
    if (!applicationId) return;

    try {
      setIsLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('job_applications')
        .select(`
          *,
          users (
            id,
            display_name,
            email,
            avatar_url,
            rating,
            completed_jobs
          ),
          jobs (
            id,
            title,
            status
          )
        `)
        .eq('id', applicationId)
        .single();

      if (fetchError) throw fetchError;

      setApplication(data);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch application';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [applicationId, supabase]);

  const withdrawApplication = useCallback(async (reason?: string): Promise<boolean> => {
    if (!applicationId) return false;

    try {
      setIsUpdating(true);
      setError(null);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setError('User not authenticated');
        return false;
      }

      const result = await applicationService.withdrawApplication(
        applicationId,
        reason
      );

      if (result.success && result.updatedApplication) {
        setApplication(result.updatedApplication);
        return true;
      } else {
        setError(result.error || 'Failed to withdraw application');
        return false;
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to withdraw application';
      setError(errorMessage);
      return false;
    } finally {
      setIsUpdating(false);
    }
  }, [applicationId, applicationService, supabase]);

  useEffect(() => {
    fetchApplication();
  }, [fetchApplication]);

  // Set up real-time subscription
  useEffect(() => {
    if (!applicationId) return;

    const channel = supabase
      .channel(`application-${applicationId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'job_applications',
          filter: `id=eq.${applicationId}`
        },
        () => {
          fetchApplication();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [applicationId, supabase, fetchApplication]);

  return {
    application,
    isLoading,
    isUpdating,
    error,
    withdrawApplication,
    refresh: fetchApplication
  };
}