"use client";

import { useState, useCallback } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { 
  createJobDeletionService,
  DeletionValidation,
  DeletionResult
} from '@/services/jobDeletionService';

interface UseJobDeletionOptions {
  jobId: string;
  onDeleteSuccess?: (result: DeletionResult) => void;
  onRestoreSuccess?: () => void;
  onError?: (error: string) => void;
}

interface UseJobDeletionReturn {
  validation: DeletionValidation | null;
  isValidating: boolean;
  isDeleting: boolean;
  isRestoring: boolean;
  error: string | null;
  validateDeletion: (type: 'soft' | 'permanent') => Promise<DeletionValidation>;
  softDelete: (reason?: string) => Promise<boolean>;
  permanentDelete: (reason: string) => Promise<boolean>;
  restore: () => Promise<boolean>;
}

export function useJobDeletion({
  jobId,
  onDeleteSuccess,
  onRestoreSuccess,
  onError
}: UseJobDeletionOptions): UseJobDeletionReturn {
  const [validation, setValidation] = useState<DeletionValidation | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClientComponentClient();
  const deletionService = createJobDeletionService(supabase);

  /**
   * Validate job deletion
   */
  const validateDeletion = useCallback(async (
    type: 'soft' | 'permanent'
  ): Promise<DeletionValidation> => {
    setIsValidating(true);
    setError(null);

    try {
      const validationResult = await deletionService.validateDeletion(jobId, type);
      setValidation(validationResult);
      return validationResult;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to validate deletion';
      setError(errorMessage);
      onError?.(errorMessage);
      
      const errorValidation: DeletionValidation = {
        canDelete: false,
        warnings: [],
        blockers: [errorMessage],
        affectedData: { applications: 0, activeApplications: 0 }
      };
      setValidation(errorValidation);
      return errorValidation;
    } finally {
      setIsValidating(false);
    }
  }, [jobId, deletionService, onError]);

  /**
   * Soft delete job
   */
  const softDelete = useCallback(async (reason?: string): Promise<boolean> => {
    setIsDeleting(true);
    setError(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setError('User not authenticated');
        onError?.('User not authenticated');
        return false;
      }

      const result = await deletionService.softDeleteJob(jobId, reason, user.id);

      if (result.success) {
        onDeleteSuccess?.(result);
        return true;
      } else {
        const errorMessage = result.error || 'Failed to delete job';
        setError(errorMessage);
        onError?.(errorMessage);
        return false;
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete job';
      setError(errorMessage);
      onError?.(errorMessage);
      return false;
    } finally {
      setIsDeleting(false);
    }
  }, [jobId, deletionService, supabase, onDeleteSuccess, onError]);

  /**
   * Permanently delete job
   */
  const permanentDelete = useCallback(async (reason: string): Promise<boolean> => {
    setIsDeleting(true);
    setError(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setError('User not authenticated');
        onError?.('User not authenticated');
        return false;
      }

      const result = await deletionService.permanentDeleteJob(jobId, reason, user.id);

      if (result.success) {
        onDeleteSuccess?.(result);
        return true;
      } else {
        const errorMessage = result.error || 'Failed to permanently delete job';
        setError(errorMessage);
        onError?.(errorMessage);
        return false;
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to permanently delete job';
      setError(errorMessage);
      onError?.(errorMessage);
      return false;
    } finally {
      setIsDeleting(false);
    }
  }, [jobId, deletionService, supabase, onDeleteSuccess, onError]);

  /**
   * Restore job
   */
  const restore = useCallback(async (): Promise<boolean> => {
    setIsRestoring(true);
    setError(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setError('User not authenticated');
        onError?.('User not authenticated');
        return false;
      }

      const result = await deletionService.restoreJob(jobId, user.id);

      if (result.success) {
        onRestoreSuccess?.();
        return true;
      } else {
        const errorMessage = result.error || 'Failed to restore job';
        setError(errorMessage);
        onError?.(errorMessage);
        return false;
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to restore job';
      setError(errorMessage);
      onError?.(errorMessage);
      return false;
    } finally {
      setIsRestoring(false);
    }
  }, [jobId, deletionService, supabase, onRestoreSuccess, onError]);

  return {
    validation,
    isValidating,
    isDeleting,
    isRestoring,
    error,
    validateDeletion,
    softDelete,
    permanentDelete,
    restore
  };
}

// Hook for managing deleted jobs (admin/recovery)
export function useDeletedJobs(limit: number = 50) {
  const [deletedJobs, setDeletedJobs] = useState<Record<string, unknown>[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [offset, setOffset] = useState(0);

  const supabase = createClientComponentClient();
  const deletionService = createJobDeletionService(supabase);

  const fetchDeletedJobs = useCallback(async (reset: boolean = false) => {
    setIsLoading(true);
    setError(null);

    try {
      const currentOffset = reset ? 0 : offset;
      const jobs = await deletionService.getDeletedJobs(limit);
      
      if (reset) {
        setDeletedJobs(jobs);
        setOffset(limit);
      } else {
        setDeletedJobs(prev => [...prev, ...jobs]);
        setOffset(prev => prev + limit);
      }
      
      setHasMore(jobs.length === limit);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch deleted jobs';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [deletionService, limit, offset]);

  const refresh = useCallback(() => {
    fetchDeletedJobs(true);
  }, [fetchDeletedJobs]);

  const loadMore = useCallback(() => {
    if (!isLoading && hasMore) {
      fetchDeletedJobs(false);
    }
  }, [fetchDeletedJobs, isLoading, hasMore]);

  return {
    deletedJobs,
    isLoading,
    error,
    hasMore,
    refresh,
    loadMore,
    fetchDeletedJobs
  };
}

// Hook for job deletion history
export function useJobDeletionHistory(jobId: string) {
  const [history, setHistory] = useState<Record<string, unknown>[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClientComponentClient();
  const deletionService = createJobDeletionService(supabase);

  const fetchHistory = useCallback(async () => {
    if (!jobId) return;

    setIsLoading(true);
    setError(null);

    try {
      const historyData = await deletionService.getDeletionHistory(jobId);
      setHistory(historyData);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch deletion history';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [jobId, deletionService]);

  return {
    history,
    isLoading,
    error,
    refresh: fetchHistory
  };
}

// Hook for bulk job operations
export function useBulkJobDeletion() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState<{
    successful: string[];
    failed: { jobId: string; error: string }[];
  }>({ successful: [], failed: [] });

  const supabase = createClientComponentClient();
  const deletionService = createJobDeletionService(supabase);

  const bulkSoftDelete = useCallback(async (
    jobIds: string[],
    reason?: string
  ): Promise<typeof results> => {
    setIsProcessing(true);
    const successful: string[] = [];
    const failed: { jobId: string; error: string }[] = [];

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      for (const jobId of jobIds) {
        try {
          const result = await deletionService.softDeleteJob(jobId, reason, user.id);
          if (result.success) {
            successful.push(jobId);
          } else {
            failed.push({ jobId, error: result.error || 'Unknown error' });
          }
        } catch (error) {
          failed.push({ 
            jobId, 
            error: error instanceof Error ? error.message : 'Unknown error' 
          });
        }
      }

      const finalResults = { successful, failed };
      setResults(finalResults);
      return finalResults;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Bulk operation failed';
      const failedAll = jobIds.map(jobId => ({ jobId, error: errorMessage }));
      const finalResults = { successful: [], failed: failedAll };
      setResults(finalResults);
      return finalResults;
    } finally {
      setIsProcessing(false);
    }
  }, [deletionService, supabase]);

  const bulkRestore = useCallback(async (
    jobIds: string[]
  ): Promise<typeof results> => {
    setIsProcessing(true);
    const successful: string[] = [];
    const failed: { jobId: string; error: string }[] = [];

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      for (const jobId of jobIds) {
        try {
          const result = await deletionService.restoreJob(jobId, user.id);
          if (result.success) {
            successful.push(jobId);
          } else {
            failed.push({ jobId, error: result.error || 'Unknown error' });
          }
        } catch (error) {
          failed.push({ 
            jobId, 
            error: error instanceof Error ? error.message : 'Unknown error' 
          });
        }
      }

      const finalResults = { successful, failed };
      setResults(finalResults);
      return finalResults;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Bulk operation failed';
      const failedAll = jobIds.map(jobId => ({ jobId, error: errorMessage }));
      const finalResults = { successful: [], failed: failedAll };
      setResults(finalResults);
      return finalResults;
    } finally {
      setIsProcessing(false);
    }
  }, [deletionService, supabase]);

  return {
    isProcessing,
    results,
    bulkSoftDelete,
    bulkRestore,
    clearResults: () => setResults({ successful: [], failed: [] })
  };
}