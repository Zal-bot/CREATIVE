"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Briefcase,
  Clock,
  CheckCircle,
  DollarSign,
  Star,
  TrendingUp,
  Search,
  FileText,
  AlertCircle,
  ArrowRight,
  Calendar
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ARIA_LABELS, ARIA_DESCRIPTIONS, COLOR_CONTRAST, generateId } from './accessibility';

// Import existing dashboard components
import { StatCard } from '../dashboard/cards/StatCard';

// Import types
import {
  ConnectorDashboardProps,
  DashboardDataValidator
} from './types';

const ConnectorDashboard: React.FC<ConnectorDashboardProps> = ({ data }) => {
  const { user, stats, recent_activity } = data;

  // Validate stats with defaults
  const validatedStats = React.useMemo(() => {
    return DashboardDataValidator.validateStats(stats, 'connector');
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

  // Format currency
  const formatCurrency = (amount?: number) => {
    if (amount === undefined || amount === null) return '$0';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Calculate completion rate
  const completionRate = React.useMemo(() => {
    const completed = validatedStats.completedJobs || 0;
    const assigned = validatedStats.assignedJobs || 0;
    const total = completed + assigned;
    return total > 0 ? Math.round((completed / total) * 100) : 0;
  }, [validatedStats.completedJobs, validatedStats.assignedJobs]);

  const dashboardId = React.useMemo(() => generateId('connector-dashboard'), []);

  return (
    <div className="space-y-6" role="main" aria-labelledby={`${dashboardId}-title`}>
      {/* Welcome Banner */}
      <ErrorFallback>
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 p-4 sm:p-6 rounded-lg">
          <h1
            id={`${dashboardId}-title`}
            className={cn("text-xl sm:text-2xl font-bold", COLOR_CONTRAST.TEXT_PRIMARY)}
          >
            Welcome back, {user?.display_name || 'Connector'}!
          </h1>
          <p className={cn("mt-1 text-sm sm:text-base", COLOR_CONTRAST.TEXT_SECONDARY)}>
            Ready to find your next opportunity? Here's your current status.
          </p>
        </div>
      </ErrorFallback>

      {/* Stats Grid */}
      <ErrorFallback error={!stats ? "Unable to load statistics" : undefined}>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Applied Jobs"
            value={validatedStats.appliedJobs || 0}
            description="Applications submitted"
            icon={FileText}
            color="text-blue-500"
            subMetrics={[
              {
                label: 'Under Review',
                value: validatedStats.active_applications_summary?.under_review || 0
              },
              {
                label: 'Rejected',
                value: validatedStats.active_applications_summary?.rejected || 0
              },
            ]}
          />

          <StatCard
            title="Active Assignments"
            value={validatedStats.assignedJobs || 0}
            description="Currently working on"
            icon={Briefcase}
            color="text-amber-500"
            subMetrics={[
              {
                label: 'On Track',
                value: validatedStats.active_assignments_summary?.green || 0
              },
              {
                label: 'At Risk',
                value: validatedStats.active_assignments_summary?.amber || 0
              },
            ]}
          />

          <StatCard
            title="Completed Jobs"
            value={validatedStats.completedJobs || 0}
            description="Successfully delivered"
            icon={CheckCircle}
            color="text-green-500"
            subMetrics={[
              {
                label: 'Completion Rate',
                value: `${completionRate}%`
              },
              {
                label: 'Avg Rating',
                value: validatedStats.performance_summary?.avg_rating_completed?.toFixed(1) || 'N/A'
              },
            ]}
          />

          <StatCard
            title="Total Earnings"
            value={formatCurrency(validatedStats.totalEarnings)}
            description="Lifetime earnings"
            icon={DollarSign}
            color="text-purple-500"
            subMetrics={[
              {
                label: 'Avg Time',
                value: `${validatedStats.performance_summary?.avg_completion_time_hours?.toFixed(1) || 0}h`
              },
            ]}
          />
        </div>
      </ErrorFallback>

      {/* Available Jobs and Recent Activity */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Available Opportunities</CardTitle>
            <Button variant="outline" size="sm" onClick={() => window.location.href = '/jobs'}>
              <Search className="h-4 w-4 mr-2" />
              Browse All
            </Button>
          </CardHeader>
          <CardContent>
            <ErrorFallback error={!validatedStats?.available_jobs_summary ? "No job data available" : undefined}>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    <span className="font-medium">High Match Jobs</span>
                  </div>
                  <span className="text-green-700 dark:text-green-300 font-bold">
                    {validatedStats?.available_jobs_summary?.green || 0}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-3 h-3 bg-amber-500 rounded-full"></div>
                    <span className="font-medium">Partial Match Jobs</span>
                  </div>
                  <span className="text-amber-700 dark:text-amber-300 font-bold">
                    {validatedStats?.available_jobs_summary?.amber || 0}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                    <span className="font-medium">Low Match Jobs</span>
                  </div>
                  <span className="text-red-700 dark:text-red-300 font-bold">
                    {validatedStats?.available_jobs_summary?.red || 0}
                  </span>
                </div>

                <div className="pt-4 border-t">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {validatedStats?.available_jobs_summary?.total || 0}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Total Available Jobs</p>
                  </div>
                </div>
              </div>
            </ErrorFallback>
          </CardContent>
        </Card>

        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <ErrorFallback error={!recent_activity?.length ? "No recent activity" : undefined}>
              <div className="space-y-4">
                {recent_activity?.length > 0 ? (
                  recent_activity.slice(0, 3).map((activity, index) => (
                    <div key={index} className="flex items-center">
                      <div className="mr-4 rounded-full bg-primary/10 p-2">
                        <CheckCircle className="h-5 w-5 text-green-500" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">
                          {activity.title || 'Job Activity'}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {activity.status || 'Recently updated'}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <AlertCircle className="h-8 w-8 mx-auto mb-2" />
                    <p>No recent activity</p>
                    <p className="text-xs">Start applying to jobs to see activity here</p>
                  </div>
                )}
              </div>
            </ErrorFallback>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            <Button
              variant="outline"
              className="flex items-center space-x-2"
              onClick={() => window.location.href = '/jobs'}
            >
              <Search className="h-4 w-4" />
              <span>Find Jobs</span>
            </Button>

            <Button
              variant="outline"
              className="flex items-center space-x-2"
              onClick={() => window.location.href = '/connector/applications'}
            >
              <FileText className="h-4 w-4" />
              <span>My Applications</span>
            </Button>

            <Button
              variant="outline"
              className="flex items-center space-x-2"
              onClick={() => window.location.href = '/messages'}
            >
              <Clock className="h-4 w-4" />
              <span>Messages</span>
            </Button>

            <Button
              variant="outline"
              className="flex items-center space-x-2"
              onClick={() => window.location.href = '/profile'}
            >
              <Star className="h-4 w-4" />
              <span>Update Profile</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ConnectorDashboard;