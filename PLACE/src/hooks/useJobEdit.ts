"use client";

import { useState, useCallback, useEffect } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { 
  JobFormData, 
  Job, 
  JobEditHistory,
  EditImpactAssessment 
} from '@/types/job-management';
import { createJobEditService } from '@/services/jobEditService';

interface UseJobEditOptions {
  jobId: string;
  onEditSuccess?: (updatedJob: JobFormData) => void;
  onError?: (error: string) => void;
}

interface UseJobEditReturn {
  job: Job | null;
  editHistory: JobEditHistory[];
  applicationCount: number;
  canEdit: boolean;
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  updateJob: (updatedData: JobFormData) => Promise<boolean>;
  assessImpact: (updatedData: JobFormData) => EditImpactAssessment[];
  refreshJob: () => Promise<void>;
  refreshHistory: () => Promise<void>;
}

export function useJobEdit({
  jobId,
  onEditSuccess,
  onError
}: UseJobEditOptions): UseJobEditReturn {
  const [job, setJob] = useState<Job | null>(null);
  const [editHistory, setEditHistory] = useState<JobEditHistory[]>([]);
  const [applicationCount, setApplicationCount] = useState(0);
  const [canEdit, setCanEdit] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClientComponentClient();
  const jobEditService = createJobEditService(supabase);

  /**
   * Fetch job details
   */
  const refreshJob = useCallback(async () => {
    if (!jobId) return;

    try {
      setIsLoading(true);
      setError(null);

      // Get job details with application count
      const { data: jobData, error: jobError } = await supabase
        .rpc('get_job_with_applications', { p_job_id: jobId });

      if (jobError) {
        throw new Error('Failed to fetch job details');
      }

      if (!jobData || jobData.length === 0) {
        throw new Error('Job not found');
      }

      const jobDetails = jobData[0];
      setJob(jobDetails);
      setApplicationCount(jobDetails.application_count || 0);

      // Check edit permissions
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const editPermission = await jobEditService.canEditJob(jobId, user.id);
        setCanEdit(editPermission.canEdit);
        
        if (!editPermission.canEdit && editPermission.reason) {
          setError(editPermission.reason);
        }
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch job details';
      setError(errorMessage);
      onError?.(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [jobId, supabase, jobEditService, onError]);

  /**
   * Fetch edit history
   */
  const refreshHistory = useCallback(async () => {
    if (!jobId) return;

    try {
      const history = await jobEditService.getJobEditHistory(jobId);
      setEditHistory(history);
    } catch (err) {
      /* TODO: S28 — replace with structured logger */
    }
  }, [jobId, jobEditService]);

  /**
   * Update job
   */
  const updateJob = useCallback(async (updatedData: JobFormData): Promise<boolean> => {
    if (!jobId || !job) return false;

    try {
      setIsSaving(true);
      setError(null);

      // Validate the data
      const validation = jobEditService.validateJobEdit(updatedData);
      if (!validation.isValid) {
        setError(validation.errors.join(', '));
        onError?.(validation.errors.join(', '));
        return false;
      }

      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setError('User not authenticated');
        onError?.('User not authenticated');
        return false;
      }

      // Update the job
      const result = await jobEditService.updateJob(jobId, updatedData, user.id);

      if (result.success) {
        // Update local state
        setJob(prev => prev ? { ...prev, ...updatedData } : null);
        onEditSuccess?.(updatedData);
        
        // Refresh data
        await Promise.all([
          refreshJob(),
          refreshHistory()
        ]);

        return true;
      } else {
        const errorMessage = result.error || 'Failed to update job';
        setError(errorMessage);
        onError?.(errorMessage);
        return false;
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update job';
      setError(errorMessage);
      onError?.(errorMessage);
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [jobId, job, jobEditService, supabase, onEditSuccess, onError, refreshJob, refreshHistory]);

  /**
   * Assess edit impact
   */
  const assessImpact = useCallback((updatedData: JobFormData): EditImpactAssessment[] => {
    if (!job) return [];
    
    return jobEditService.assessEditImpact(job, updatedData, applicationCount);
  }, [job, applicationCount, jobEditService]);

  /**
   * Initialize data on mount
   */
  useEffect(() => {
    if (jobId) {
      refreshJob();
      refreshHistory();
    }
  }, [jobId, refreshJob, refreshHistory]);

  /**
   * Set up real-time subscription for job changes
   */
  useEffect(() => {
    if (!jobId) return;

    const channel = supabase
      .channel(`job-edit-${jobId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'jobs',
          filter: `id=eq.${jobId}`
        },
        (payload) => {
          // Update local job state with new data
          setJob(prev => prev ? { ...prev, ...payload.new } : null);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'job_edit_history',
          filter: `job_id=eq.${jobId}`
        },
        () => {
          // Refresh edit history when new edits are made
          refreshHistory();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [jobId, supabase, refreshHistory]);

  return {
    job,
    editHistory,
    applicationCount,
    canEdit,
    isLoading,
    isSaving,
    error,
    updateJob,
    assessImpact,
    refreshJob,
    refreshHistory
  };
}

// Hook for getting job edit history only
export function useJobEditHistory(jobId: string) {
  const [editHistory, setEditHistory] = useState<JobEditHistory[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClientComponentClient();
  const jobEditService = createJobEditService(supabase);

  const fetchHistory = useCallback(async () => {
    if (!jobId) return;

    try {
      setIsLoading(true);
      setError(null);

      const history = await jobEditService.getJobEditHistory(jobId);
      setEditHistory(history);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch edit history';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [jobId, jobEditService]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  // Set up real-time subscription
  useEffect(() => {
    if (!jobId) return;

    const channel = supabase
      .channel(`job-edit-history-${jobId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'job_edit_history',
          filter: `job_id=eq.${jobId}`
        },
        () => {
          fetchHistory();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [jobId, supabase, fetchHistory]);

  return {
    editHistory,
    isLoading,
    error,
    refetch: fetchHistory
  };
}