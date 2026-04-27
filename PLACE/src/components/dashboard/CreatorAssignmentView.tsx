"use client";

import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Loader2, AlertCircle, CheckCircle, Clock, XCircle } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

// Import types
import {
  CreatorAssignmentViewProps,
  AssignmentData,
  JobApplication,
  JobDetails,
  ApplicationStatus,
  DashboardDataValidator,
  isValidApplicationStatus
} from './types';
import { supabase } from '@/utils/supabase-client';

const CreatorAssignmentView: React.FC<CreatorAssignmentViewProps> = ({ jobId, onBack }) => {
  const [data, setData] = useState<AssignmentData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);

  // Status styling for applications
  const getStatusStyle = (status: ApplicationStatus) => {
    switch (status) {
      case 'accepted':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
      case 'rejected':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
      case 'under_review':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
      default:
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300';
    }
  };

  // Status styling for jobs
  const getJobStatusStyle = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
      case 'completed':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
      case 'cancelled':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
      case 'paused':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300';
      case 'draft':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300';
      default:
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300';
    }
  };

  const getStatusIcon = (status: ApplicationStatus) => {
    switch (status) {
      case 'accepted':
        return <CheckCircle className="h-4 w-4" />;
      case 'rejected':
        return <XCircle className="h-4 w-4" />;
      case 'under_review':
        return <Clock className="h-4 w-4" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  // Fetch job data
  const fetchJobData = useCallback(async () => {
    if (!jobId) {
      setError('No job ID provided');
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const { data, error: invokeError } = await supabase.functions.invoke('get-job-details', {
        body: { jobId }
      });

      if (invokeError) {
        if (invokeError.status === 404 || data?.error === 'Job not found') {
          throw new Error('Job not found or you do not have permission to view it');
        }
        throw new Error(`Failed to load job data: ${invokeError.message || data?.error}`);
      }
      
      const responseData = data;

      if (!responseData.job) {
        throw new Error('Invalid response: missing job data');
      }

      // Validate and set data
      const validatedApplications = Array.isArray(responseData.applications)
        ? responseData.applications.map((app: any) => ({
            ...app,
            status: DashboardDataValidator.validateApplicationStatus(app.status)
          }))
        : [];

      setData({
        job: responseData.job,
        applications: validatedApplications,
      });
    } catch (err) {
      /* TODO: S28 — replace with structured logger */
      setError(err instanceof Error ? err.message : 'Failed to load job data');
    } finally {
      setIsLoading(false);
    }
  }, [jobId]);

  // Update application status
  const handleUpdateStatus = async (applicationId: string, status: ApplicationStatus) => {
    const originalData = data;
    setUpdateError(null);

    // Optimistic update
    setData(currentData => {
      if (!currentData) return null;
      return {
        ...currentData,
        applications: currentData.applications.map(app =>
          app.id === applicationId ? { ...app, status } : app
        ),
      };
    });

    try {
      // Validate status before sending
      if (!isValidApplicationStatus(status)) {
        throw new Error(`Invalid application status: ${status}`);
      }

      const { data: responseData, error: invokeError } = await supabase.functions.invoke('update-application-status', {
        body: { application_id: applicationId, status },
      });

      if (invokeError || (responseData && responseData.error)) {
        throw new Error(invokeError?.message || responseData?.error || 'Failed to update status');
      }
    } catch (err) {
      // Revert on error
      setData(originalData);
      setUpdateError(err instanceof Error ? err.message : 'Failed to update status');
      setTimeout(() => setUpdateError(null), 5000);
    }
  };

  useEffect(() => {
    fetchJobData();
  }, [fetchJobData]);

  // Loading state
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] p-6">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <h2 className="text-xl font-semibold">Loading Job Details</h2>
          <p className="text-muted-foreground">Fetching applications and job information...</p>
          <Button variant="ghost" onClick={onBack} className="mt-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] p-6">
        <div className="text-center space-y-4 max-w-md">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
            <AlertCircle className="h-6 w-6 text-red-600 dark:text-red-400" />
          </div>
          <h2 className="text-xl font-semibold">Unable to Load Job</h2>
          <p className="text-muted-foreground">{error}</p>
          <div className="flex gap-3 justify-center">
            <Button variant="outline" onClick={onBack}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
            <Button onClick={fetchJobData}>
              Try Again
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] p-6">
        <div className="text-center space-y-4">
          <AlertCircle className="h-8 w-8 mx-auto text-muted-foreground" />
          <h2 className="text-xl font-semibold">No Data Available</h2>
          <Button variant="outline" onClick={onBack}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  const { job, applications } = data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={onBack} className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Button>
        {updateError && (
          <div className="bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 px-3 py-2 rounded-md text-sm">
            {updateError}
          </div>
        )}
      </div>

      {/* Job Details */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-2xl">{job.title}</CardTitle>
              <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                {job.min_budget && job.max_budget && (
                  <span>Budget: ${job.min_budget} - ${job.max_budget}</span>
                )}
                {job.job_length && <span>Duration: {job.job_length}</span>}
                {job.deadline && <span>Deadline: {new Date(job.deadline).toLocaleDateString()}</span>}
              </div>
            </div>
            <Badge variant="outline" className={getJobStatusStyle(job.status)}>
              {job.status}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold mb-2">Description</h3>
              <p className="text-muted-foreground">{job.description}</p>
            </div>
            {job.skills && job.skills.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2">Required Skills</h3>
                <div className="flex flex-wrap gap-2">
                  {job.skills.map((skill, index) => (
                    <Badge key={index} variant="secondary">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Applications */}
      <Card>
        <CardHeader>
          <CardTitle>Applications ({applications.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {applications.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <AlertCircle className="h-8 w-8 mx-auto mb-2" />
              <p>No applications received yet</p>
              <p className="text-sm">Applications will appear here when connectors apply to your job</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {applications.map((application) => (
                <Card key={application.id} className="p-4">
                  <div className="space-y-4">
                    {/* Applicant Info */}
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarImage src={application.profiles?.avatar_url} />
                          <AvatarFallback>
                            {application.profiles?.full_name?.charAt(0) || 'U'}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-semibold">
                            {application.profiles?.full_name || 'Unknown User'}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {application.profiles?.email}
                          </p>
                        </div>
                      </div>
                      <Badge className={cn("gap-1", getStatusStyle(application.status))}>
                        {getStatusIcon(application.status)}
                        {application.status.replace('_', ' ')}
                      </Badge>
                    </div>

                    {/* Application Details */}
                    <div className="space-y-2">
                      {application.proposed_rate && (
                        <p className="text-sm">
                          <span className="font-medium">Proposed Rate:</span> ${application.proposed_rate}
                        </p>
                      )}
                      {application.cover_letter && (
                        <div>
                          <p className="text-sm font-medium mb-1">Cover Letter:</p>
                          <p className="text-sm text-muted-foreground italic">
                            "{application.cover_letter.substring(0, 100)}
                            {application.cover_letter.length > 100 ? '...' : ''}"
                          </p>
                        </div>
                      )}
                      <p className="text-xs text-muted-foreground">
                        Applied: {new Date(application.created_at).toLocaleDateString()}
                      </p>
                    </div>

                    {/* Action Buttons */}
                    {application.status === 'pending' && (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          className="flex-1"
                          onClick={() => handleUpdateStatus(application.id, 'accepted')}
                        >
                          Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1"
                          onClick={() => handleUpdateStatus(application.id, 'under_review')}
                        >
                          Review
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1 border-red-300 text-red-700 hover:bg-red-50 dark:border-red-700 dark:text-red-400 dark:hover:bg-red-900/20"
                          onClick={() => handleUpdateStatus(application.id, 'rejected')}
                        >
                          Reject
                        </Button>
                      </div>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default CreatorAssignmentView;