import React from 'react';
import { Button } from '@/components/ui/button';
import { ArrowRight, Clock, CheckCircle, AlertCircle, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

type RecentJob = {
  id: string;
  title: string;
  status: string;
  job_length?: string;
  posted_date?: string;
  deadline?: string;
  application_count: { count: number }[] | number;
  budget?: number;
  [key: string]: any;
};

interface RecentJobsListProps {
  jobs: RecentJob[];
  onViewJob: (jobId: string) => void;
  maxItems?: number;
  className?: string;
}

export const RecentJobsList = ({
  jobs,
  onViewJob,
  maxItems = 5,
  className,
}: RecentJobsListProps) => {
  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active':
        return <Clock className="h-4 w-4 text-blue-500" />;
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'pending':
        return <AlertCircle className="h-4 w-4 text-amber-500" />;
      case 'cancelled':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
      case 'completed':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
      case 'pending':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300';
      case 'cancelled':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatCurrency = (amount?: number) => {
    if (amount === undefined || amount === null) return '$0';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const displayedJobs = jobs.slice(0, maxItems);

  if (displayedJobs.length === 0) {
    return (
      <div className={cn("text-center py-8 text-muted-foreground", className)}>
        No recent jobs found
      </div>
    );
  }

  return (
    <div className={cn("space-y-4", className)}>
      {displayedJobs.map((job) => {
        const applicationCount = Array.isArray(job.application_count)
          ? job.application_count[0]?.count || 0
          : job.application_count || 0;

        return (
          <div 
            key={job.id}
            className="flex items-center justify-between p-3 border rounded-lg hover:bg-accent/50 transition-colors"
          >
            <div className="flex items-center space-x-3 flex-1 min-w-0">
              <div className="p-2 rounded-lg bg-primary/10">
                {getStatusIcon(job.status)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium truncate">{job.title}</h4>
                  {job.budget !== undefined && (
                    <span className="text-sm font-medium text-primary ml-2 whitespace-nowrap">
                      {formatCurrency(job.budget)}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-muted-foreground">
                  <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", getStatusColor(job.status))}>
                    {job.status}
                  </span>
                  {job.posted_date && (
                    <span>Posted: {formatDate(job.posted_date)}</span>
                  )}
                  {job.deadline && (
                    <span>Deadline: {formatDate(job.deadline)}</span>
                  )}
                  <span>{applicationCount} application{applicationCount !== 1 ? 's' : ''}</span>
                </div>
              </div>
            </div>
            <Button 
              variant="ghost" 
              size="sm" 
              className="ml-2"
              onClick={() => onViewJob(job.id)}
            >
              <span className="sr-only">View details</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        );
      })}
    </div>
  );
};

export default RecentJobsList;
