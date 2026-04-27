"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileEdit, Clock, CheckCircle, ArrowRight, AlertCircle, CheckCheck, Clock3, Zap, XCircle, DollarSign, Briefcase, MessageSquare } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ARIA_LABELS, ARIA_DESCRIPTIONS, COLOR_CONTRAST, generateId, getStatusAnnouncement } from './accessibility';

// Import existing dashboard components
import { StatCard } from '../dashboard/cards/StatCard';
import { JobStatusTrendChart } from '../dashboard/charts/JobStatusTrendChart';
import { RecentJobsList } from '../dashboard/shared/RecentJobsList';

// Import types
import {
  CreatorDashboardProps,
  RecentJob,
  DashboardDataValidator
} from './types';

const CreatorDashboard: React.FC<CreatorDashboardProps> = ({
  username,
  stats,
  recentJobs = [],
  onViewApplications,
}) => {
  // Validate and process recent jobs
  const processedRecentJobs = React.useMemo(() => {
    const validatedJobs = DashboardDataValidator.validateRecentJobs(recentJobs);
    return validatedJobs.map(job => ({
      ...job,
      application_count: Array.isArray(job.application_count)
        ? job.application_count
        : [{ count: Number(job.application_count) || 0 }]
    }));
  }, [recentJobs]);

  // Validate stats with defaults
  const validatedStats = React.useMemo(() => {
    return DashboardDataValidator.validateStats(stats, 'creator');
  }, [stats]);

  // Error boundary for individual sections
  const ErrorFallback: React.FC<{ error?: string; children: React.ReactNode }> = ({
    error,
    children
  }) => {
    if (error) {
      return (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <p className="text-red-700 dark:text-red-300 text-sm">
            {error}
          </p>
        </div>
      );
    }
    return <>{children}</>;
  };

  const dashboardId = React.useMemo(() => generateId('creator-dashboard'), []);

  return (
    <div className="space-y-6" role="main" aria-labelledby={`${dashboardId}-title`}>
      {/* Welcome Banner */}
      <ErrorFallback>
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 p-4 sm:p-6 rounded-lg">
          <h1
            id={`${dashboardId}-title`}
            className={cn("text-xl sm:text-2xl font-bold", COLOR_CONTRAST.TEXT_PRIMARY)}
          >
            Welcome back, {username || 'Creator'}!
          </h1>
          <p className={cn("mt-1 text-sm sm:text-base", COLOR_CONTRAST.TEXT_SECONDARY)}>
            Here's what's happening with your jobs today.
          </p>
        </div>
      </ErrorFallback>

      {/* Stats Grid */}
      <ErrorFallback error={!validatedStats ? "Unable to load statistics" : undefined}>
        <section
          aria-labelledby={`${dashboardId}-stats-title`}
          aria-describedby={`${dashboardId}-stats-desc`}
        >
          <h2 id={`${dashboardId}-stats-title`} className="sr-only">
            Job Statistics
          </h2>
          <p id={`${dashboardId}-stats-desc`} className="sr-only">
            {ARIA_DESCRIPTIONS.JOB_STATISTICS}
          </p>
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Active Jobs"
              value={validatedStats.active_jobs?.total_count || 0}
              description="Currently open positions"
              icon={Zap}
              color="text-blue-500"
              subMetrics={[
                {
                  label: 'New Applications',
                  value: validatedStats.active_jobs?.new_applications_count || 0
                },
                {
                  label: 'Nearing Deadline',
                  value: validatedStats.active_jobs?.nearing_deadline_count || 0
                },
              ]}
            />

            <StatCard
              title="Pending Approval"
              value={validatedStats.pending_jobs?.total_count || 0}
              description="Awaiting your review"
              icon={Clock}
              color="text-amber-500"
              subMetrics={[
                {
                  label: 'In Review',
                  value: validatedStats.pending_jobs?.awaiting_approval_count || 0
                },
                {
                  label: 'In Revision',
                  value: validatedStats.pending_jobs?.in_revision_count || 0
                },
              ]}
            />

            <StatCard
              title="Completed"
              value={validatedStats.completed_jobs?.total_count || 0}
              description="Successfully delivered"
              icon={CheckCircle}
              color="text-green-500"
              subMetrics={[
                {
                  label: 'On Time',
                  value: validatedStats.completed_jobs?.completed_on_time_count || 0
                },
                {
                  label: 'Avg. Time',
                  value: `${validatedStats.completed_jobs?.avg_completion_time_days?.toFixed(1) || 0}d`
                },
              ]}
            />

            <StatCard
              title="Performance"
              value={`${((validatedStats.completed_jobs?.completed_on_time_count || 0) / Math.max(validatedStats.completed_jobs?.total_count || 1, 1) * 100).toFixed(0)}%`}
              description="On-time delivery rate"
              icon={DollarSign}
              color="text-purple-500"
              subMetrics={[
                {
                  label: 'Avg. Hours',
                  value: `${validatedStats.active_jobs?.avg_time_unassigned_hours?.toFixed(1) || 0}h`
                },
              ]}
            />
          </div>
        </section>
      </ErrorFallback>

      {/* Charts Section */}
      <section aria-labelledby={`${dashboardId}-charts-title`}>
        <h2 id={`${dashboardId}-charts-title`} className="sr-only">
          Dashboard Charts and Recent Activity
        </h2>
        <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Job Status Trend</CardTitle>
            </CardHeader>
            <CardContent>
              <ErrorFallback error={!validatedStats?.trendAnalysisData_JobStatus ? "No trend data available" : undefined}>
                <div className="h-[300px]">
                  <JobStatusTrendChart
                    data={validatedStats?.trendAnalysisData_JobStatus || []}
                  />
                </div>
              </ErrorFallback>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <ErrorFallback error={!processedRecentJobs.length ? "No recent jobs found" : undefined}>
                <RecentJobsList
                  jobs={processedRecentJobs}
                  onViewJob={onViewApplications}
                />
              </ErrorFallback>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Quick Actions */}
      <section aria-labelledby={`${dashboardId}-actions-title`}>
        <Card>
          <CardHeader>
            <CardTitle id={`${dashboardId}-actions-title`}>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
              <Button
                variant="outline"
                className="flex items-center space-x-2 min-h-[44px]"
                onClick={() => window.location.href = '/jobs/create'}
                aria-label="Post a new job"
              >
                <FileEdit className="h-4 w-4" aria-hidden="true" />
                <span>Post New Job</span>
              </Button>

              <Button
                variant="outline"
                className="flex items-center space-x-2 min-h-[44px]"
                onClick={() => window.location.href = '/creator/my-jobs'}
                aria-label="Manage your existing jobs"
              >
                <Briefcase className="h-4 w-4" aria-hidden="true" />
                <span>Manage Jobs</span>
              </Button>

              <Button
                variant="outline"
                className="flex items-center space-x-2 min-h-[44px]"
                onClick={() => window.location.href = '/messages'}
                aria-label="View your messages"
              >
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
                <span>Messages</span>
              </Button>

              <Button
                variant="outline"
                className="flex items-center space-x-2 min-h-[44px]"
                onClick={() => window.location.href = '/creator/my-earnings'}
                aria-label="View your earnings and payment history"
              >
                <DollarSign className="h-4 w-4" aria-hidden="true" />
                <span>View Earnings</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
};

export default CreatorDashboard;