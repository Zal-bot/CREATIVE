"use client";

import { useState, useCallback, useEffect } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { 
  createApplicationStatusService,
  ApplicationStatusHistoryEntry
} from '@/services/applicationStatusService';

interface UseApplicationStatusOptions {
  applicationId: string;
  autoRefresh?: boolean;
  onStatusChange?: (newStatus: string, oldStatus: string) => void;
  onError?: (error: string) => void;
}

interface ApplicationStatusStats {
  totalChanges: number;
  timeInCurrentStatus: number;
  averageTimePerStatus: Record<string, number>;
  statusDuration: Record<string, number>;
}

interface UseApplicationStatusReturn {
  currentStatus: string | null;
  statusHistory: ApplicationStatusHistoryEntry[];
  stats: ApplicationStatusStats;
  isLoading: boolean;
  error: string | null;
  refreshHistory: () => Promise<void>;
  refreshStats: () => Promise<void>;
}

export function useApplicationStatus({
  applicationId,
  autoRefresh = true,
  onStatusChange,
  onError
}: UseApplicationStatusOptions): UseApplicationStatusReturn {
  const [currentStatus, setCurrentStatus] = useState<string | null>(null);
  const [statusHistory, setStatusHistory] = useState<ApplicationStatusHistoryEntry[]>([]);
  const [stats, setStats] = useState<ApplicationStatusStats>({
    totalChanges: 0,
    timeInCurrentStatus: 0,
    averageTimePerStatus: {},
    statusDuration: {}
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClientComponentClient();
  const statusService = createApplicationStatusService(supabase);

  /**
   * Fetch current application status
   */
  const fetchCurrentStatus = useCallback(async () => {
    if (!applicationId) return;

    try {
      const { data, error: fetchError } = await supabase
        .from('job_applications')
        .select('status')
        .eq('id', applicationId)
        .single();

      if (fetchError) throw fetchError;

      const newStatus = data.status;
      const oldStatus = currentStatus;
      
      setCurrentStatus(newStatus);
      
      if (oldStatus && oldStatus !== newStatus) {
        onStatusChange?.(newStatus, oldStatus);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch application status';
      setError(errorMessage);
      onError?.(errorMessage);
    }
  }, [applicationId, currentStatus, supabase, onStatusChange, onError]);

  /**
   * Refresh status history
   */
  const refreshHistory = useCallback(async () => {
    if (!applicationId) return;

    try {
      setIsLoading(true);
      setError(null);

      const history = await statusService.getApplicationStatusHistory(applicationId);
      setStatusHistory(history);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch status history';
      setError(errorMessage);
      onError?.(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [applicationId, statusService, onError]);

  /**
   * Refresh status statistics
   */
  const refreshStats = useCallback(async () => {
    if (!applicationId) return;

    try {
      const statistics = await statusService.getApplicationStatusStats(applicationId);
      setStats(statistics);
    } catch (err) {
      /* TODO: S28 — replace with structured logger */
    }
  }, [applicationId, statusService]);

  /**
   * Initialize data on mount
   */
  useEffect(() => {
    if (applicationId) {
      fetchCurrentStatus();
      refreshHistory();
      refreshStats();
    }
  }, [applicationId, fetchCurrentStatus, refreshHistory, refreshStats]);

  /**
   * Set up real-time subscription for status changes
   */
  useEffect(() => {
    if (!applicationId || !autoRefresh) return;

    const channel = supabase
      .channel(`application-status-${applicationId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'job_applications',
          filter: `id=eq.${applicationId}`
        },
        (payload) => {
          const newStatus = payload.new.status;
          const oldStatus = payload.old.status;
          
          if (newStatus !== oldStatus) {
            setCurrentStatus(newStatus);
            onStatusChange?.(newStatus, oldStatus);
            
            // Refresh history and stats after a short delay to ensure the trigger has run
            setTimeout(() => {
              refreshHistory();
              refreshStats();
            }, 1000);
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'application_status_history',
          filter: `application_id=eq.${applicationId}`
        },
        () => {
          refreshHistory();
          refreshStats();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [applicationId, autoRefresh, supabase, onStatusChange, refreshHistory, refreshStats]);

  return {
    currentStatus,
    statusHistory,
    stats,
    isLoading,
    error,
    refreshHistory,
    refreshStats
  };
}

// Hook for tracking multiple applications' status changes
export function useApplicationStatusTracking(jobId?: string, hoursBack: number = 24) {
  const [recentChanges, setRecentChanges] = useState<Record<string, unknown>[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClientComponentClient();
  const statusService = createApplicationStatusService(supabase);

  const fetchRecentChanges = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .rpc('get_recent_application_status_changes', {
          p_hours_back: hoursBack,
          p_job_id: jobId
        });

      if (fetchError) throw fetchError;

      setRecentChanges(data || []);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch recent changes';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [supabase, hoursBack, jobId]);

  useEffect(() => {
    fetchRecentChanges();
  }, [fetchRecentChanges]);

  // Set up real-time subscription for new status changes
  useEffect(() => {
    const channel = supabase
      .channel('application-status-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'application_status_history'
        },
        () => {
          fetchRecentChanges();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, fetchRecentChanges]);

  return {
    recentChanges,
    isLoading,
    error,
    refresh: fetchRecentChanges
  };
}

// Hook for application status analytics
export function useApplicationStatusAnalytics(
  startDate: Date,
  endDate: Date,
  jobId?: string
) {
  const [analytics, setAnalytics] = useState<{
    totalApplications: number;
    statusBreakdown: Record<string, number>;
    averageTimeToDecision: number;
    conversionRates: Record<string, number>;
  }>({
    totalApplications: 0,
    statusBreakdown: {},
    averageTimeToDecision: 0,
    conversionRates: {}
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClientComponentClient();
  const statusService = createApplicationStatusService(supabase);

  const fetchAnalytics = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Get applications with status changes in the date range
      const applicationsWithChanges = await statusService.getApplicationsWithStatusChanges(
        startDate,
        endDate,
        jobId
      );

      // Calculate analytics
      const totalApplications = applicationsWithChanges.length;
      const statusBreakdown: Record<string, number> = {};
      let totalDecisionTime = 0;
      let decisionsCount = 0;

      applicationsWithChanges.forEach(app => {
        // Get final status
        const finalStatus = app.statusChanges[0]?.new_status;
        if (finalStatus) {
          statusBreakdown[finalStatus] = (statusBreakdown[finalStatus] || 0) + 1;
        }

        // Calculate time to decision (pending -> accepted/rejected)
        const pendingToDecision = app.statusChanges.find(change => 
          change.old_status === 'pending' && 
          ['accepted', 'rejected'].includes(change.new_status)
        );

        if (pendingToDecision) {
          const applicationStart = app.statusChanges[app.statusChanges.length - 1]?.created_at;
          if (applicationStart) {
            const decisionTime = new Date(pendingToDecision.created_at).getTime() - 
                                new Date(applicationStart).getTime();
            totalDecisionTime += decisionTime;
            decisionsCount++;
          }
        }
      });

      // Calculate conversion rates
      const conversionRates: Record<string, number> = {};
      if (totalApplications > 0) {
        Object.keys(statusBreakdown).forEach(status => {
          conversionRates[status] = (statusBreakdown[status] / totalApplications) * 100;
        });
      }

      const averageTimeToDecision = decisionsCount > 0 
        ? totalDecisionTime / decisionsCount / (1000 * 60 * 60 * 24) // Convert to days
        : 0;

      setAnalytics({
        totalApplications,
        statusBreakdown,
        averageTimeToDecision,
        conversionRates
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch analytics';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [statusService, startDate, endDate, jobId]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  return {
    analytics,
    isLoading,
    error,
    refresh: fetchAnalytics
  };
}