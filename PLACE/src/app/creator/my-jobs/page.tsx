'use client';

import { useRouter } from 'next/navigation';

import React, { useState, useMemo, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import JobCard, { type JobCardProps } from '@/components/JobCard';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { ChevronUp, ChevronDown } from 'lucide-react';
import type { JobDetails as Job, DashboardData } from '@/types';

type JobLength = 'Shortform' | 'Mediumform' | 'Longform' | null;
type JobStatus = 'open' | 'in_progress' | 'completed' | 'cancelled' | null;
type SortBy = 'Posted Date' | 'Deadline';
type SortDirection = 'asc' | 'desc';

const CreatorMyJobsPage = () => {
  const { user, session } = useAuth();
  const router = useRouter();
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [jobLengthFilter, setJobLengthFilter] = useState<JobLength>(null);
  const [jobStatusFilter, setJobStatusFilter] = useState<JobStatus>('open');
  const [sortBy, setSortBy] = useState<SortBy>('Posted Date');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [showUrgentOnly, setShowUrgentOnly] = useState(false);

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!session || !user) {
        // Don't set an error immediately, as user/session might be loading.
        // The loading state should cover this.
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const token = session.access_token;
        const functionsUrl = process.env.NEXT_PUBLIC_SUPABASE_FUNCTIONS_URL;
        if (!functionsUrl) {
          throw new Error('Supabase functions URL is not configured.');
        }

        const response = await fetch(`${functionsUrl}/get-user-dashboard`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ userId: user.id, userRole: user.role }),
        });

        if (!response.ok) {
          const errData = await response.json();
          throw new Error(errData.details || errData.error || 'Failed to fetch dashboard data.');
        }

        const data: DashboardData = await response.json();
        setDashboardData(data);
      } catch (err: any) {
        /* TODO: S28 — replace with structured logger */
        setError(err.message || 'An unexpected error occurred.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboardData();
  }, [session, user]);

  const filteredAndSortedJobs = useMemo(() => {
    if (!dashboardData?.created_jobs) return [];
    let jobs: Job[] = dashboardData.created_jobs;

    if (jobLengthFilter) {
      jobs = jobs.filter(job => job.job_length === jobLengthFilter);
    }
    if (jobStatusFilter) {
      jobs = jobs.filter(job => job.status === jobStatusFilter);
    }
    if (showUrgentOnly) {
      jobs = jobs.filter((job: Job) => {
        if (!job.deadline) return false;
        const deadline = new Date(job.deadline);
        const now = new Date();
        const daysLeft = (deadline.getTime() - now.getTime()) / (1000 * 3600 * 24);
        return daysLeft < 3 && daysLeft >= 0;
      });
    }

    jobs.sort((a: Job, b: Job) => {
      const aDate = sortBy === 'Posted Date' ? a.posted_date : a.deadline;
      const bDate = sortBy === 'Posted Date' ? b.posted_date : b.deadline;
      
      if (!aDate || !bDate) return 0; // Handle undefined dates
      
      const aTime = new Date(aDate).getTime();
      const bTime = new Date(bDate).getTime();
      
      return sortDirection === 'asc' ? aTime - bTime : bTime - aTime;
      return 0;
    });

    return jobs;
  }, [dashboardData, jobLengthFilter, jobStatusFilter, sortBy, sortDirection, showUrgentOnly]);

  const handleSort = (label: SortBy) => {
    if (label === sortBy) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(label);
      setSortDirection('asc');
    }
  };

  const FilterButton = ({ label, filterState, setFilterState, value }: { label: string; filterState: JobLength | JobStatus; setFilterState: (value: any) => void; value: JobLength | JobStatus }) => (
    <Button
      variant={filterState === value ? 'default' : 'outline'}
      onClick={() => setFilterState(filterState === value ? null : value)}
      className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors
        ${filterState === value
          ? 'bg-purple-600 text-white hover:bg-purple-700'
          : 'border-neutral-700 bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
        }`}
    >
      {label}
    </Button>
  );

    const SortButton = ({ label, activeSort, activeDirection, setSort }: { label: SortBy; activeSort: SortBy; activeDirection: SortDirection; setSort: (label: SortBy) => void }) => (
    <Button
      variant={activeSort === label ? 'default' : 'outline'}
      onClick={() => setSort(label)}
      className="flex items-center gap-2 transition-colors duration-200 ease-in-out"
    >
      {label}
      {activeSort === label && (
        activeDirection === 'asc' ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />
      )}
    </Button>
  );

  return (
    <>
      {/* Filters and Sorting Section */}
      <div className="mb-8 rounded-lg bg-neutral-900 p-4">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* Job Length Filter */}
          <div>
            <Label className="mb-2 block text-sm font-medium text-neutral-400">Job Length</Label>
            <div className="flex flex-wrap gap-2">
              <FilterButton label="Shortform" filterState={jobLengthFilter} setFilterState={setJobLengthFilter} value="Shortform" />
              <FilterButton label="Mediumform" filterState={jobLengthFilter} setFilterState={setJobLengthFilter} value="Mediumform" />
              <FilterButton label="Longform" filterState={jobLengthFilter} setFilterState={setJobLengthFilter} value="Longform" />
            </div>
          </div>

          {/* Job Status Filter */}
          <div>
            <Label className="mb-2 block text-sm font-medium text-neutral-400">Job Status</Label>
            <div className="flex flex-wrap gap-2">
              <FilterButton label="Open" filterState={jobStatusFilter} setFilterState={setJobStatusFilter} value="open" />
              <FilterButton label="In Progress" filterState={jobStatusFilter} setFilterState={setJobStatusFilter} value="in_progress" />
              <FilterButton label="Completed" filterState={jobStatusFilter} setFilterState={setJobStatusFilter} value="completed" />
              <FilterButton label="Cancelled" filterState={jobStatusFilter} setFilterState={setJobStatusFilter} value="cancelled" />
            </div>
          </div>

          {/* Sort By and Urgent Toggle */}
          <div className="flex flex-col justify-between">
            <div>
              <Label className="mb-2 block text-sm font-medium text-neutral-400">Sort by</Label>
              <div className="flex flex-wrap gap-2">
                <SortButton label="Posted Date" activeSort={sortBy} activeDirection={sortDirection} setSort={handleSort} />
                <SortButton label="Deadline" activeSort={sortBy} activeDirection={sortDirection} setSort={handleSort} />
              </div>
            </div>
            <div className="flex items-center gap-2 mt-4">
              <Switch id="urgent-only" checked={showUrgentOnly} onCheckedChange={setShowUrgentOnly} />
              <Label htmlFor="urgent-only" className="text-sm font-medium text-neutral-300">Show Urgent Jobs Only</Label>
            </div>
          </div>
        </div>
      </div>

      {/* Job Listings */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
        {isLoading ? (
          <p className="text-neutral-400">Loading jobs...</p>
        ) : error ? (
          <p className="text-red-500">{error}</p>
        ) : (
          filteredAndSortedJobs.map((job: Job) => {
            // Ensure all required properties for JobCard are provided with defaults
            const jobForCard = {
              ...job,
              skills: job.skills || [],
              application_count: job.application_count || [{ count: 0 }],
              status: job.status || 'draft',
              job_length: job.job_length || 'Mediumform',
              posted_date: job.posted_date || new Date().toISOString(),
              deadline: job.deadline || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // Default to 1 week from now
            };
            return <JobCard key={job.id} job={jobForCard} onViewApplications={(jobId: string) => router.push(`/creator/job-applications/${jobId}`)} />;
          })
        )}
      </div>
    </>
  );
};

export default CreatorMyJobsPage;