"use client";

import React, { useState, useEffect, useMemo, useCallback, Component, ReactNode, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import dynamic from 'next/dynamic';
import { User } from '@supabase/supabase-js';
import Sidebar from '@/components/dashboard/Sidebar';
import DashboardErrorBoundary from '@/components/dashboard/DashboardErrorBoundary';
import { supabase } from '@/utils/supabase-client';

// --- TYPE DEFINITIONS ---
type DashboardView = 'overview' | 'jobs' | 'messages' | 'settings' | 'job-details';

interface DashboardData {
  user: { 
    full_name: string; 
    username: string; 
    email: string; 
    id: string;
    user_metadata?: {
      role?: string;
      full_name?: string;
    };
  };
  stats: {
    active_jobs?: {
      total_count?: number;
      new_applications_count?: number;
      nearing_deadline_count?: number;
      avg_time_unassigned_hours?: number;
    };
    pending_jobs?: {
      total_count?: number;
      waiting_approval_count?: number;
      in_revision_count?: number;
      avg_pending_days?: number;
    };
    completed_jobs?: {
      total_count?: number;
      completed_this_month?: number;
      avg_completion_days?: number;
      client_rating_avg?: number;
    };
    // Connector specific stats
    appliedJobs?: number;
    assignedJobs?: number;
    completedJobs?: number;
    totalEarnings?: number;
    available_jobs_summary?: { total: number; green: number; amber: number; red: number };
    active_applications_summary?: { under_review: number; rejected: number; [key: string]: number };
    active_assignments_summary?: { total: number; green: number; amber: number; red: number };
    performance_summary?: {
      avg_rating_completed: number | null;
      avg_completion_time_hours: number | null;
      performance_trend_indicator: string | null;
      [key: string]: any;
    };
    monthlyData?: Array<{ month: string; value: number }>;
    jobTypeData?: Array<{ name: string; value: number }>;
    available_jobs_chart_data?: { by_category?: Array<{ name: string; value: number }> };
    application_conversion_funnel_data?: { [key: string]: number };
    avg_deliverable_time_trend_data?: Array<{ date: string; avg_time_hours: number }>;
  };
  recent_jobs?: any[];
  created_jobs?: any[];
  charts?: any;
  monthlyData?: any[];
  jobTypeData?: any[];
  available_jobs_chart_data?: any;
  application_conversion_funnel_data?: any;
  avg_deliverable_time_trend_data?: any;
}

interface DashboardComponentProps {
  data: DashboardData | null;
  onViewJob: (jobId: string) => void;
}

// --- DYNAMIC IMPORTS ---
const CreatorDashboard = dynamic(() => import('@/components/dashboard/CreatorDashboard').catch(() => {
  return () => (
    <div className="p-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
      <div className="flex items-center space-x-2 mb-2">
        <div className="h-4 w-4 bg-red-500 rounded-full"></div>
        <span className="font-medium text-red-700 dark:text-red-300">Creator Dashboard failed to load</span>
      </div>
      <p className="text-sm text-red-600 dark:text-red-400">Please refresh the page or contact support if the issue persists.</p>
    </div>
  );
}), { 
  ssr: false, 
  loading: () => <div className="animate-pulse h-48 bg-gray-200 dark:bg-gray-700 rounded-lg"></div> 
});

const ConnectorDashboard = dynamic(() => import('@/components/dashboard/ConnectorDashboard').catch(() => {
  return () => (
    <div className="p-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
      <div className="flex items-center space-x-2 mb-2">
        <div className="h-4 w-4 bg-red-500 rounded-full"></div>
        <span className="font-medium text-red-700 dark:text-red-300">Connector Dashboard failed to load</span>
      </div>
      <p className="text-sm text-red-600 dark:text-red-400">Please refresh the page or contact support if the issue persists.</p>
    </div>
  );
}), { 
  ssr: false, 
  loading: () => <div className="animate-pulse h-48 bg-gray-200 dark:bg-gray-700 rounded-lg"></div> 
});

const CreatorAssignmentView = dynamic(() => import('@/components/dashboard/CreatorAssignmentView').catch(() => {
  return () => (
    <div className="p-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
      <div className="flex items-center space-x-2 mb-2">
        <div className="h-4 w-4 bg-red-500 rounded-full"></div>
        <span className="font-medium text-red-700 dark:text-red-300">Assignment View failed to load</span>
      </div>
      <p className="text-sm text-red-600 dark:text-red-400">Please refresh the page or contact support if the issue persists.</p>
    </div>
  );
}), { 
  ssr: false, 
  loading: () => <div className="animate-pulse h-48 bg-gray-200 dark:bg-gray-700 rounded-lg"></div> 
});

// --- UI COMPONENTS ---

const EnhancedWelcomeBanner: React.FC<{ username: string }> = ({ username }) => (
  <div className="mb-6">
    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
      Welcome back, {username}!
    </h1>
  </div>
);

const LoadingSkeleton: React.FC = () => (
  <div className="animate-pulse space-y-6">
    <div className="h-12 bg-gray-200 rounded w-1/3"></div>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {[...Array(3)].map((_, i) => (
        <div key={i} className="h-32 bg-white rounded-lg shadow p-6">
          <div className="h-4 bg-gray-200 rounded w-1/2 mb-4"></div>
          <div className="h-8 bg-gray-200 rounded w-3/4"></div>
        </div>
      ))}
    </div>
    <div className="h-96 bg-white rounded-lg shadow p-6"></div>
  </div>
);

const ErrorDisplay: React.FC<{ error: string; onRetry: () => void; onSignIn: () => void; }> = ({ error, onRetry, onSignIn }) => {
  const isAuthError = /auth|session|token|sign in/i.test(error);
  return (
    <div className="bg-red-50 border-l-4 border-red-400 p-4">
      <div className="flex">
        <div className="flex-shrink-0">
          <svg className="h-5 w-5 text-red-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
        </div>
        <div className="ml-3">
          <p className="text-sm text-red-700">{error}</p>
          <div className="mt-4">
            <button
              onClick={isAuthError ? onSignIn : onRetry}
              className="px-4 py-2 bg-red-100 text-red-700 rounded hover:bg-red-200 text-sm font-medium"
            >
              {isAuthError ? 'Sign In' : 'Try Again'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- ERROR BOUNDARY ---
class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError = () => ({ hasError: true });
  componentDidCatch = (error: Error, errorInfo: React.ErrorInfo) => { /* TODO: S28 — replace with structured logger */ }
  render = () => this.state.hasError ? <div>Something went wrong. Please refresh.</div> : this.props.children;
}

// --- MAIN DASHBOARD LOGIC ---
function DashboardContent() {
  // Hooks
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, session } = useAuth();

  // State
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  // Memoized URL Params
  const viewParam = useMemo(() => {
    return (searchParams?.get('view') as DashboardView) || 'overview';
  }, [searchParams]);
  
  const jobIdParam = useMemo(() => {
    return searchParams?.get('jobId') || null;
  }, [searchParams]);
  
  const [currentView, setCurrentView] = useState<DashboardView>(viewParam);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(jobIdParam);

  // Memoized Derived State
  const userRole = useMemo(() => (user as any)?.role || 'connector', [user]);
  const username = useMemo(() => (user as User)?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User', [user]);

  // Callbacks
  const handleViewChange = useCallback((view: DashboardView) => {
    const params = new URLSearchParams(searchParams?.toString() || '');
    params.set('view', view);
    if (view !== 'job-details') params.delete('jobId');
    router.replace(`?${params.toString()}`, { scroll: false });
  }, [router, searchParams]);

  const handleJobSelect = useCallback((jobId: string) => {
    const params = new URLSearchParams(searchParams?.toString() || '');
    params.set('view', 'job-details');
    params.set('jobId', jobId);
    router.replace(`?${params.toString()}`, { scroll: false });
  }, [router, searchParams]);

  const handleBackToDashboard = useCallback(() => handleViewChange('overview'), [handleViewChange]);
  const handleRetry = useCallback(() => setRetryCount(c => c + 1), []);
  const handleSignIn = useCallback(() => router.push('/auth/signin'), [router]);

  // Effects
  useEffect(() => {
    setCurrentView(viewParam);
    setSelectedJobId(jobIdParam);
  }, [viewParam, jobIdParam]);

  useEffect(() => {
    let isMounted = true;
    const fetchDashboardData = async () => {
      if (!user || !session) {
        if (isMounted) {
          setError('Authentication error. Please sign in.');
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const { data, error: invokeError } = await supabase.functions.invoke('get-user-dashboard', {
          body: { userId: user.id, userRole },
        });

        if (invokeError) {
          throw new Error(invokeError.message || data?.error || 'Failed to fetch dashboard data');
        }

        if (isMounted) setDashboardData(data);

      } catch (err) {
        if (isMounted) setError(err instanceof Error ? err.message : 'Failed to fetch data');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchDashboardData();
    return () => { isMounted = false; };
  }, [user, session, userRole, retryCount]);

  const renderContent = () => {
    if (loading) return <LoadingSkeleton />;
    if (error) return <ErrorDisplay error={error} onRetry={handleRetry} onSignIn={handleSignIn} />;
    if (!dashboardData) return <div>No data available.</div>;

    switch (currentView) {
      case 'overview':
        return (
          <div className="space-y-8">
            {userRole === 'creator' 
              ? <DashboardErrorBoundary componentName="Creator Dashboard">
                  <CreatorDashboard 
                  username={username} 
                  stats={{
                    active_jobs: {
                      total_count: dashboardData?.stats?.active_jobs?.total_count || 0,
                      new_applications_count: dashboardData?.stats?.active_jobs?.new_applications_count || 0,
                      nearing_deadline_count: dashboardData?.stats?.active_jobs?.nearing_deadline_count || 0,
                      avg_time_unassigned_hours: dashboardData?.stats?.active_jobs?.avg_time_unassigned_hours || 0
                    },
                    pending_jobs: {
                      total_count: dashboardData?.stats?.pending_jobs?.total_count || 0,
                      waiting_approval_count: dashboardData?.stats?.pending_jobs?.waiting_approval_count || 0,
                      in_revision_count: dashboardData?.stats?.pending_jobs?.in_revision_count || 0,
                      avg_pending_days: dashboardData?.stats?.pending_jobs?.avg_pending_days || 0
                    },
                    completed_jobs: {
                      total_count: dashboardData?.stats?.completed_jobs?.total_count || 0,
                      completed_this_month: dashboardData?.stats?.completed_jobs?.completed_this_month || 0,
                      avg_completion_days: dashboardData?.stats?.completed_jobs?.avg_completion_days || 0,
                      client_rating_avg: dashboardData?.stats?.completed_jobs?.client_rating_avg || 0
                    },
                    appliedJobs: dashboardData?.stats?.appliedJobs || 0,
                    assignedJobs: dashboardData?.stats?.assignedJobs || 0,
                    completedJobs: dashboardData?.stats?.completedJobs || 0,
                    totalEarnings: dashboardData?.stats?.totalEarnings || 0,
                    monthlyData: dashboardData?.stats?.monthlyData || [],
                    jobTypeData: dashboardData?.stats?.jobTypeData || []
                  } as any}
                  recentJobs={(dashboardData?.recent_jobs || []).map(job => ({
                    id: job.id || '',
                    title: job.title || 'Untitled Job',
                    status: job.status || 'draft',
                    job_length: job.job_length || 'N/A',
                    posted_date: job.posted_date || new Date().toISOString(),
                    application_count: Array.isArray(job.application_count) 
                      ? job.application_count 
                      : [{ count: 0 }],
                    budget: job.budget,
                    deadline: job.deadline,
                    ...job
                  }))} 
                  onViewApplications={handleJobSelect}
                />
                </DashboardErrorBoundary>
              : <DashboardErrorBoundary componentName="Connector Dashboard">
                  <ConnectorDashboard 
                  data={{
                    user: {
                      display_name: dashboardData?.user?.full_name || dashboardData?.user?.username || 'User',
                      email: dashboardData?.user?.email || ''
                    },
                    stats: {
                      appliedJobs: 0,
                      assignedJobs: 0,
                      completedJobs: 0,
                      totalEarnings: 0,
                      ...dashboardData?.stats
                    },
                    recent_activity: dashboardData?.recent_jobs || []
                  }}
                />
                </DashboardErrorBoundary>}
          </div>
        );
      case 'job-details':
        return selectedJobId 
          ? <DashboardErrorBoundary componentName="Creator Assignment View" onBack={handleBackToDashboard}>
              <CreatorAssignmentView jobId={selectedJobId} onBack={handleBackToDashboard} />
            </DashboardErrorBoundary>
          : <div>No job selected. <button onClick={handleBackToDashboard}>Go Back</button></div>;
      default:
        return <div>View not found. <button onClick={handleBackToDashboard}>Go Back</button></div>;
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white">
      <DashboardErrorBoundary componentName="Navigation Sidebar">
        <Sidebar userRole={userRole as 'creator' | 'connector'} currentView={currentView} />
      </DashboardErrorBoundary>
      <main className="flex-1 p-8 overflow-y-auto ml-64">
        <div className="max-w-7xl mx-auto">
          <DashboardErrorBoundary componentName="Dashboard Content">
            {renderContent()}
          </DashboardErrorBoundary>
        </div>
      </main>
    </div>
  );
}

// --- PAGE EXPORT ---
export default function DashboardPage() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<div className="flex items-center justify-center min-h-screen">Loading...</div>}>
        <DashboardContent />
      </Suspense>
    </ErrorBoundary>
  );
}