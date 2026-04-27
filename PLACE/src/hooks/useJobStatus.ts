"use client";

import { useState, useCallback, useEffect } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { 
  JobStatus, 
  StatusTransitionRule, 
  JobStatusHistory 
} from '@/types/job-management';
import { createJobStatusService } from '@/services/jobStatusService';

interface UseJobStatusOptions {
  jobId: string;
  initialStatus?: JobStatus;
  onStatusChange?: (newStatus: JobStatus) => void;
  onError?: (error: string) => void;
}

interface UseJobStatusReturn {
  currentStatus: JobStatus | null;
  availableTransitions: StatusTransitionRule[];
  statusHistory: JobStatusHistory[];
  isLoading: boolean;
  isUpdating: boolean;
  error: string | null;
  updateStatus: (newStatus: JobStatus, reason?: string) => Promise<boolean>;
  refreshTransitions: () => Promise<void>;
  refreshHistory: () => Promise<void>;
}

export function useJobStatus({
  jobId,
  initialStatus,
  onStatusChange,
  onError
}: UseJobStatusOptions): UseJobStatusReturn {
  const [currentStatus, setCurrentStatus] = useState<JobStatus | null>(initialStatus || null);
  const [availableTransitions, setAvailableTransitions] = useState<StatusTransitionRule[]>([]);
  const [statusHistory, setStatusHistory] = useState<JobStatusHistory[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClientComponentClient();
  const jobStatusService = createJobStatusService(supabase);

  /**
   * Fetch current job status
   */
  const fetchCurrentStatus = useCallback(async () => {
    if (!jobId) return;

    try {
      setIsLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('jobs')
        .select('status')
        .eq('id', jobId)
        .single();

      if (fetchError) {
        throw new Error('Failed to fetch job status');
      }

      setCurrentStatus(data.status as JobStatus);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch job status';
      setError(errorMessage);
      onError?.(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [jobId, supabase, onError]);

  /**
   * Fetch available transitions
   */
  const refreshTransitions = useCallback(async () => {
    if (!jobId) return;

    try {
      const transitions = await jobStatusService.getAvailableTransitions(jobId);
      setAvailableTransitions(transitions);
    } catch (err) {
      /* TODO: S28 — replace with structured logger */
    }
  }, [jobId, jobStatusService]);

  /**
   * Fetch status history
   */
  const refreshHistory = useCallback(async () => {
    if (!jobId) return;

    try {
      const history = await jobStatusService.getJobStatusHistory(jobId);
      setStatusHistory(history);
    } catch (err) {
      /* TODO: S28 — replace with structured logger */
    }
  }, [jobId, jobStatusService]);

  /**
   * Update job status
   */
  const updateStatus = useCallback(async (
    newStatus: JobStatus, 
    reason?: string
  ): Promise<boolean> => {
    if (!jobId || !currentStatus) return false;

    try {
      setIsUpdating(true);
      setError(null);

      const result = await jobStatusService.updateJobStatus(jobId, newStatus, reason);

      if (result.success) {
        setCurrentStatus(newStatus);
        onStatusChange?.(newStatus);
        
        // Refresh transitions and history
        await Promise.all([
          refreshTransitions(),
          refreshHistory()
        ]);

        return true;
      } else {
        const errorMessage = result.error || 'Failed to update job status';
        setError(errorMessage);
        onError?.(errorMessage);
        return false;
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update job status';
      setError(errorMessage);
      onError?.(errorMessage);
      return false;
    } finally {
      setIsUpdating(false);
    }
  }, [jobId, currentStatus, jobStatusService, onStatusChange, onError, refreshTransitions, refreshHistory]);

  /**
   * Initialize data on mount
   */
  useEffect(() => {
    if (jobId) {
      if (!initialStatus) {
        fetchCurrentStatus();
      }
      refreshTransitions();
      refreshHistory();
    }
  }, [jobId, initialStatus, fetchCurrentStatus, refreshTransitions, refreshHistory]);

  /**
   * Refresh transitions when status changes
   */
  useEffect(() => {
    if (currentStatus) {
      refreshTransitions();
    }
  }, [currentStatus, refreshTransitions]);

  /**
   * Set up real-time subscription for status changes
   */
  useEffect(() => {
    if (!jobId) return;

    const channel = supabase
      .channel(`job-status-${jobId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'jobs',
          filter: `id=eq.${jobId}`
        },
        (payload) => {
          const newStatus = payload.new.status as JobStatus;
          if (newStatus !== currentStatus) {
            setCurrentStatus(newStatus);
            onStatusChange?.(newStatus);
            refreshTransitions();
            refreshHistory();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [jobId, currentStatus, supabase, onStatusChange, refreshTransitions, refreshHistory]);

  return {
    currentStatus,
    availableTransitions,
    statusHistory,
    isLoading,
    isUpdating,
    error,
    updateStatus,
    refreshTransitions,
    refreshHistory
  };
}

// Hook for getting job status history only
export function useJobStatusHistory(jobId: string) {
  const [statusHistory, setStatusHistory] = useState<JobStatusHistory[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClientComponentClient();
  const jobStatusService = createJobStatusService(supabase);

  const fetchHistory = useCallback(async () => {
    if (!jobId) return;

    try {
      setIsLoading(true);
      setError(null);

      const history = await jobStatusService.getJobStatusHistory(jobId);
      setStatusHistory(history);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch status history';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [jobId, jobStatusService]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  return {
    statusHistory,
    isLoading,
    error,
    refetch: fetchHistory
  };
}