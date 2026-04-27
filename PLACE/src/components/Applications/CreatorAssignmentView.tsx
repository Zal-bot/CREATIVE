"use client";

import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { supabase } from '@/utils/supabase-client';

// Type Definitions
type Status = 'Trending' | 'Accepted' | 'Rejected' | 'Pending';

interface Profile {
  full_name: string;
  avatar_url: string;
  email: string;
}

interface Application {
  id: string;
  status: Status;
  proposed_offer: number;
  cover_letter: string;
  profiles: Profile;
}

interface Job {
  title: string;
  budget_range: string;
  status: string;
  skills_required: string[];
  description: string;
  responsibilities: string[];
}

interface AssignmentData {
  job: Job;
  applications: Application[];
}

const messages = [
    { name: 'Sarah Miller', message: 'Hi there! How can I help you today?', avatar: 'SM' },
    { name: 'David Lee', message: 'Sure, I\'ll be there in 10 minutes.', avatar: 'DL' },
    { name: 'Emily Chen', message: 'Let\'s schedule a meeting for next week.', avatar: 'EC' },
    { name: 'Michael Brown', message: 'Thanks for the update!', avatar: 'MB' },
];

// Sub-Components for the View

const JobDetails = ({ job }: { job: Job }) => (
  <Card className="bg-neutral-900 border-neutral-800 p-6 mb-8">
    <CardContent className="p-0">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h2 className="text-2xl font-bold text-white">{job.title}</h2>
          <p className="text-neutral-400">Budget Range: ${job.budget_range}</p>
        </div>
        <Badge variant="outline" className="text-green-400 border-green-400">{job.status}</Badge>
      </div>
      <div className="mb-4">
        <h3 className="text-neutral-300 mb-2">Skills Required:</h3>
        <div className="flex flex-wrap gap-2">
          {job.skills_required.map(skill => <Badge key={skill} variant="secondary" className="bg-neutral-700 text-neutral-300">{skill}</Badge>)}
        </div>
      </div>
      <div className="mb-4">
        <h3 className="text-neutral-300 mb-2">Description:</h3>
        <p className="text-neutral-400">{job.description}</p>
      </div>
      <div>
        <h3 className="text-neutral-300 mb-2">Key Responsibilities:</h3>
        <ul className="list-disc list-inside text-neutral-400 space-y-1">
          {job.responsibilities.map(resp => <li key={resp}>{resp}</li>)}
        </ul>
      </div>
    </CardContent>
  </Card>
);

const ApplicationCard = ({ app, onUpdateStatus }: { app: Application, onUpdateStatus: (applicationId: string, status: Status) => void }) => {
  const statusStyles: { [key in Status]: string } = {
    Trending: 'text-yellow-400 border-yellow-400',
    Accepted: 'text-green-400 border-green-400',
    Rejected: 'text-red-400 border-red-400',
    Pending: 'text-orange-400 border-orange-400',
  };

  return (
    <Card className="bg-neutral-900 border-neutral-800 p-4 flex flex-col justify-between">
      <div>
        <div className="flex justify-between items-start mb-3">
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarImage src={app.profiles.avatar_url} />
              <AvatarFallback className="bg-neutral-700 text-white">{app.profiles.full_name?.charAt(0) || 'U'}</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-semibold text-white">{app.profiles.full_name}</p>
              <p className="text-sm text-neutral-400">{app.profiles.email}</p>
            </div>
          </div>
          <Badge variant="outline" className={statusStyles[app.status]}>{app.status}</Badge>
        </div>
        <div className="text-neutral-300 space-y-2 mb-4">
          <p><span className="font-semibold">Proposed Offer:</span> ${app.proposed_offer}</p>
          <p className="text-sm text-neutral-400 italic">\"{app.cover_letter}\"</p>
        </div>
      </div>
      <div className="flex gap-2 mt-auto">
        <Button className="flex-1 bg-green-600 hover:bg-green-700 text-white h-9 px-3" onClick={() => onUpdateStatus(app.id, 'Accepted')}>Accept</Button>
        <Button className="flex-1 bg-red-600 hover:bg-red-700 text-white h-9 px-3" onClick={() => onUpdateStatus(app.id, 'Rejected')}>Reject</Button>
        <Button variant="outline" className="flex-1 border-yellow-500 text-yellow-500 hover:bg-yellow-500 hover:text-black h-9 px-3" onClick={() => onUpdateStatus(app.id, 'Pending')}>Set to Pending</Button>
      </div>
    </Card>
  );
};

interface Message {
  name: string;
  avatar: string;
  message: string;
}

const MessagesPanel = ({ messages }: { messages: Message[] }) => (
  <Card className="bg-neutral-900 border-neutral-800 p-4 w-full lg:w-80 xl:w-96">
    <CardContent className="p-0">
      <h3 className="text-lg font-semibold text-white mb-4">Messages</h3>
      <div className="space-y-4">
        {messages.map(msg => (
          <div key={msg.name} className="flex items-center gap-3">
            <Avatar>
              <AvatarFallback className="bg-purple-600 text-white">{msg.avatar}</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-semibold text-white text-sm">{msg.name}</p>
              <p className="text-neutral-400 text-xs">{msg.message}</p>
            </div>
          </div>
        ))}
      </div>
    </CardContent>
  </Card>
);

// Main Component
export function CreatorAssignmentView({ jobId, onBack }: { jobId: string, onBack: () => void }) {

  const [data, setData] = useState<AssignmentData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  
  const maxRetries = 3;
  
  // Debug mount/unmount
  useEffect(() => {

    return () => {

    };
  }, []);

  const handleUpdateStatus = async (applicationId: string, status: Status) => {
    const originalData = data;
    setUpdateError(null); // Clear previous update errors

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
      const { data: responseData, error: invokeError } = await supabase.functions.invoke('update-application-status', {
        body: { application_id: applicationId, status: status.toLowerCase() },
      });

      if (invokeError || (responseData && responseData.error)) {
        throw new Error(invokeError?.message || responseData?.error || 'Failed to update status');
      }
    } catch (e: any) {
      // Revert on error
      setData(originalData);
      setUpdateError(`Failed to update status: ${e.message}`);
      // Hide error message after a few seconds
      setTimeout(() => setUpdateError(null), 5000);
    }
  };
  

  const fetchJobData = useCallback(async () => {
    if (!jobId) {
      const errorMsg = '[CreatorAssignmentView] No jobId provided';
      /* TODO: S28 — replace with structured logger */
      setLoadError('No job ID provided');
      setIsLoading(false);
      return;
    }
    
    // Special handling for known invalid job ID
    if (jobId === 'a5512b8d-c462-4a9b-92c4-50fda678124a') {
      /* TODO: S28 — replace with structured logger */
      setLoadError('The requested job is no longer available or has been deleted.');
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      /* TODO: S28 — replace with structured logger */
      controller.abort();
    }, 15000); // 15 second timeout

    const requestId = Math.random().toString(36).substring(2, 9);

    
    setIsLoading(true);
    setLoadError(null);
    
    try {
      const startTime = Date.now();
      const { data, error: invokeError } = await supabase.functions.invoke('get-job-details', {
        body: { jobId }
      });
      
      const responseTime = Date.now() - startTime;

      
      clearTimeout(timeoutId);
      
      if (invokeError) {
        let errorMessage = invokeError.message || data?.error || 'Failed to load job data';
        
        // Handle specific status codes with custom messages
        if (invokeError.status === 404 || data?.error === 'Job not found') {
          errorMessage = 'The requested job was not found. It may have been deleted or you may not have permission to view it.';
        } else if (invokeError.status === 401 || invokeError.status === 403) {
          errorMessage = 'You are not authorized to view this job. Please sign in again.';
        } else if (invokeError.status >= 500) {
          errorMessage = 'Our servers are experiencing issues. Please try again later.';
        }
        
        /* TODO: S28 — replace with structured logger */
        
        const error = new Error(errorMessage) as Error & { status?: number };
        error.status = invokeError.status;
        throw error;
      }
      
      const responseData = data;
      


      
      // Validate the response data structure
      if (!responseData.job) {
        /* TODO: S28 — replace with structured logger */
        // Don't retry for missing job data as it indicates the job doesn't exist
        setLoadError('The requested job was not found or is no longer available.');
        setIsLoading(false);
        return;
      }
      
      // Ensure applications is an array
      const applications = Array.isArray(responseData.applications) 
        ? responseData.applications 
        : [];
      
      if (isMounted) {

        setData({
          job: responseData.job,
          applications
        });
        setLoadError(null);
      }
    } catch (e: any) {
      if (!isMounted) {

        return;
      }
      
      let errorMessage = 'Failed to load job details. Please try again later.';
      let shouldRetry = true;
      
      // Handle different types of errors
      if (e.name === 'AbortError') {
        errorMessage = 'Request timed out. Please try again.';
      } else if (e.message?.includes('Failed to fetch') || e.message?.includes('NetworkError')) {
        errorMessage = 'Network error. Please check your internet connection.';
      } else if (e.status === 404) {
        errorMessage = 'The requested job was not found. It may have been deleted or moved.';
        shouldRetry = false; // Don't retry for 404 errors
      } else if (e.status === 401 || e.status === 403) {
        errorMessage = 'You need to be logged in to view this job. Redirecting to login...';
        shouldRetry = false;
        // Redirect to login after a short delay
        setTimeout(() => {
          window.location.href = '/login';
        }, 2000);
      } else if (e.message) {
        // Use the error message from the API if available
        errorMessage = e.message;
      }
      
      // Log the error with all available details
      /* TODO: S28 — replace with structured logger */
      
      setLoadError(errorMessage);
      
      // Auto-retry logic for retry-able errors
      if (shouldRetry && retryCount < maxRetries) {
        const baseDelay = 1000; // Start with 1 second
        const maxDelay = 10000; // Max 10 seconds
        const jitter = Math.random() * 1000; // Add up to 1s of jitter
        const delay = Math.min(baseDelay * Math.pow(2, retryCount), maxDelay) + jitter;
        

        
        const retryTimer = setTimeout(() => {
          if (isMounted) {
            setRetryCount(prev => prev + 1);
          }
        }, delay);
        
        return () => clearTimeout(retryTimer);
      }
    } finally {
      if (isMounted) {
        setIsLoading(false);
      }
    }
    
    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [jobId, retryCount]);
  
  // Initial data fetch and retry handler
  useEffect(() => {
    let isMounted = true;
    let cleanup: (() => void) | undefined;
    
    const executeFetch = async () => {
      try {
        cleanup = await fetchJobData();
      } catch (error) {
        /* TODO: S28 — replace with structured logger */
      }
    };
    
    executeFetch();
    
    return () => {
      isMounted = false;
      if (cleanup) {
        cleanup();
      }
    };
  }, [fetchJobData]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-6">
        <div className="w-full max-w-md mx-auto text-center space-y-6">
          <div className="relative">
            <div className="h-24 w-24 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
            </div>
            <div className="absolute -inset-4 border-2 border-dashed border-primary/20 rounded-full animate-pulse"></div>
          </div>
          
          <div className="space-y-2">
            <h2 className="text-2xl font-bold tracking-tight">Loading Job Details</h2>
            <p className="text-muted-foreground">
              {retryCount > 0 
                ? `Attempting to load (${retryCount + 1} of ${maxRetries + 1})`
                : 'Fetching the latest information...'}
            </p>
          </div>
          
          <div className="w-full bg-muted/20 h-2 rounded-full overflow-hidden">
            <div 
              className="h-full bg-primary/50 rounded-full transition-all duration-300"
              style={{
                width: `${Math.min(100, 30 + (retryCount * 20))}%`,
                animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
              }}
            />
          </div>
          
          <div className="pt-4">
            <Button 
              variant="ghost"
              onClick={onBack}
              className="text-muted-foreground hover:text-foreground transition-colors h-9 px-3"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </div>
          
          <style jsx global>{`
            @keyframes pulse {
              0%, 100% { opacity: 1; }
              50% { opacity: 0.5; }
            }
          `}</style>
        </div>
      </div>
    );
  }

  // No data state (should be handled by error state, but just in case)
  if (!data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-background">
        <div className="bg-card p-8 rounded-xl shadow-sm border border-border w-full max-w-md text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-muted mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-8 w-8 text-muted-foreground">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" x2="12" y1="8" y2="12" />
              <line x1="12" x2="12.01" y1="16" y2="16" />
            </svg>
          </div>
          
          <h2 className="text-2xl font-bold tracking-tight mb-2">No Job Data</h2>
          <p className="text-muted-foreground mb-6">
            Unable to load the requested job. It may have been deleted or you may not have permission to view it.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button 
              onClick={onBack} 
              variant="outline"
              className="flex-1 sm:flex-initial"
            >
              <ArrowLeft className="mr-2 h-4 w-4" /> 
              Back to Dashboard
            </Button>
            
            <Button 
              variant="default"
              onClick={() => window.location.reload()}
              className="flex-1 sm:flex-initial"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2 h-4 w-4">
                <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                <path d="M3 3v5h5" />
                <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
                <path d="m16 16 5 5 5-5" />
              </svg>
              Try Again
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (loadError) {
    const isNotFound = loadError.includes('not found') || loadError.includes('no longer available');
    const isAuthError = loadError.includes('logged in') || loadError.includes('authorized');
    
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-6 text-center">
        <div className={`p-8 rounded-xl w-full max-w-lg ${
          isNotFound ? 'bg-yellow-50 dark:bg-yellow-900/20' : 
          isAuthError ? 'bg-orange-50 dark:bg-orange-900/20' : 
          'bg-destructive/5'
        }`}>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-background mb-4">
            {isNotFound ? (
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6 text-yellow-500">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" x2="12" y1="8" y2="12" />
                <line x1="12" x2="12.01" y1="16" y2="16" />
              </svg>
            ) : isAuthError ? (
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6 text-orange-500">
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6 text-destructive">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" x2="12" y1="8" y2="12" />
                <line x1="12" x2="12.01" y1="16" y2="16" />
              </svg>
            )}
          </div>
          
          <h2 className="text-xl font-semibold tracking-tight mb-2">
            {isNotFound ? 'Job Not Found' : isAuthError ? 'Access Denied' : 'Something Went Wrong'}
          </h2>
          
          <p className="text-muted-foreground mb-6">
            {loadError}
          </p>
          
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button 
              variant={isNotFound || isAuthError ? 'outline' : 'default'}
              onClick={onBack}
              className="gap-2 flex-1 sm:flex-initial"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Button>
            
            {!isAuthError && !isNotFound && (
              <Button 
                variant="outline"
                onClick={() => {
                  setLoadError(null);
                  setIsLoading(true);
                  setRetryCount(0);
                }}
                disabled={isLoading}
                className="flex-1 sm:flex-initial"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Retrying...
                  </>
                ) : (
                  'Try Again'
                )}
              </Button>
            )}
            
            {!isAuthError && isNotFound && (
              <Button 
                variant="outline"
                onClick={() => window.location.reload()}
                className="flex-1 sm:flex-initial"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2 h-4 w-4">
                  <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                  <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
                  <path d="m16 16 5 5 5-5" />
                </svg>
                Refresh Page
              </Button>
            )}
          </div>
          
          {!isAuthError && !isNotFound && retryCount > 0 && (
            <p className="text-xs text-muted-foreground mt-4">
              Attempt {retryCount + 1} of {maxRetries + 1}
            </p>
          )}
        </div>
      </div>
    );
  }

  const { job, applications } = data;

  return (
    <div className="bg-black text-white min-h-screen p-4 sm:p-6 lg:p-8">
      {updateError && <p className="text-white text-sm fixed top-5 right-5 bg-red-600 p-4 rounded-md shadow-lg z-50">Error: {updateError}</p>}
      <div className="max-w-screen-2xl mx-auto">
        <Button onClick={onBack} variant="ghost" className="mb-6 text-purple-400 hover:text-purple-300">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to My Jobs
        </Button>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Main Content */}
          <div className="flex-grow">
            <h1 className="text-3xl font-bold mb-4">Manage Applications for: <span className="text-purple-400">{job.title}</span></h1>
            <JobDetails job={job} />
            <h2 className="text-2xl font-bold mt-8 mb-4">Applications Received ({applications.length})</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {applications.map(app => <ApplicationCard key={app.id} app={app} onUpdateStatus={handleUpdateStatus} />)}
            </div>
          </div>

          {/* Right Sidebar */}
          <aside className="lg:w-1/4 lg:max-w-sm flex-shrink-0">
            <MessagesPanel messages={messages} />
          </aside>
        </div>
      </div>
    </div>
  );
}
