import React from 'react';
import { differenceInDays, differenceInHours, format } from 'date-fns';

import { Button } from '@/components/ui/button';
import { FileText } from 'lucide-react';

// Define the props for the JobCard component
export interface JobCardProps {
  onViewApplications: (jobId: string) => void;
  job: {
    id: string;
    title: string;
    description: string;
    status: 'open' | 'in_progress' | 'completed' | 'cancelled' | 'active' | 'pending' | 'draft' | string;
    job_length: 'Short-form' | 'Medium-form' | 'Long-form' | string;
    posted_date: string; 
    deadline: string; 
    application_count: { count: number }[];
  };
}

const JobCard: React.FC<JobCardProps> = ({ job, onViewApplications }) => {
  const applicationCount = job.application_count?.[0]?.count || 0;
  const { title, description, status, job_length, posted_date, deadline } = job;

  // --- Style and Logic Helpers ---

  // 1. Deadline Urgency
  const getUrgencyStyles = () => {
    if (!deadline) {
      return { borderColor: 'rgb(51 65 85)', textColor: 'text-slate-500' }; // Neutral slate color
    }
    
    try {
      const now = new Date();
      const deadlineDate = new Date(deadline);
      
      // Check if the date is valid
      if (isNaN(deadlineDate.getTime())) {
        return { borderColor: 'rgb(51 65 85)', textColor: 'text-slate-500' }; // Invalid date
      }
      
      const hoursRemaining = differenceInHours(deadlineDate, now);

      if (hoursRemaining < 0) {
        return { borderColor: '#EA4335', textColor: 'text-red-400' }; // Red for overdue
      }
      if (hoursRemaining <= 72) {
        return { borderColor: '#FBBC05', textColor: 'text-amber-400' }; // Amber for nearing deadline
      }
      return { borderColor: '#34A853', textColor: 'text-green-400' }; // Green for safe
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return { borderColor: 'rgb(51 65 85)', textColor: 'text-slate-500' }; // Fallback for any errors
    }
  };

  // 2. Status Tags
  const getStatusStyles = () => {
    // Normalize status for broader cases like 'in_progress' vs 'In Progress'
    const normalizedStatus = status.toLowerCase().replace(/\s+/g, '_');
    switch (normalizedStatus) {
      case 'open':
      case 'active':
        return 'bg-green-500/10 text-green-400 border border-green-500/30';
      case 'in_progress':
      case 'pending':
        return 'bg-amber-500/10 text-amber-400 border border-amber-500/30';
      case 'completed':
        // Using the pinkish-purple from the image
        return 'bg-fuchsia-500/10 text-fuchsia-400 border border-fuchsia-500/30';
      case 'cancelled':
        return 'bg-red-500/10 text-red-400 border border-red-500/30';
      default:
        return 'bg-neutral-700/20 text-neutral-400 border border-neutral-700/30';
    }
  };

  // 3. Job Length Tags
  const getJobLengthStyles = () => {
    switch (job_length) {
      case 'Short-form':
        return 'bg-purple-600/10 text-purple-300 border border-purple-600/30';
      case 'Medium-form':
        return 'bg-sky-600/10 text-sky-300 border border-sky-600/30';
      case 'Long-form':
        return 'bg-teal-600/10 text-teal-300 border border-teal-600/30';
      default:
        return 'bg-neutral-700/20 text-neutral-400 border border-neutral-700/30';
    }
  };

  // 4. Time Remaining Text
  const renderTimeRemaining = () => {
    if (!deadline) return 'No deadline';
    
    try {
      const now = new Date();
      const deadlineDate = new Date(deadline);
      
      // Check if the date is valid
      if (isNaN(deadlineDate.getTime())) {
        return 'Invalid date';
      }
      
      const hoursRemaining = differenceInHours(deadlineDate, now);
      
      if (isNaN(hoursRemaining)) {
        return 'Invalid date';
      }
      
      if (hoursRemaining < 0) {
        const daysOverdue = differenceInDays(now, deadlineDate);
        return `Overdue by ${daysOverdue} day${daysOverdue !== 1 ? 's' : ''}`;
      }
      
      const days = Math.floor(hoursRemaining / 24);
      const hours = Math.floor(hoursRemaining % 24);

      if (days > 0) {
        return `${days}d ${hours}h left`;
      }
      return `${hours}h left`;
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      return 'Error';
    }
  };

  const urgency = getUrgencyStyles();
  const formattedStatus = status.replace(/_/g, ' ').replace(/\b\w/g, char => char.toUpperCase());

  return (
    <div 
      className="cursor-pointer rounded-lg border-l-4 bg-neutral-900 p-6 shadow-lg transition-all hover:bg-neutral-800/70"
      style={{ borderColor: urgency.borderColor }}
    >
      <div className="flex items-start justify-between gap-4">
        <h3 className="text-lg font-bold text-white">{title}</h3>
        <span className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyles()}`}>
          {formattedStatus}
        </span>
      </div>
      <p className="mt-2 text-sm text-neutral-400 line-clamp-2">{description}</p>
      <div className="mt-6 flex items-center justify-between text-sm">
        <span className="text-neutral-500">
          Posted: {posted_date ? (
            (() => {
              try {
                const date = new Date(posted_date);
                return isNaN(date.getTime()) ? 'Invalid date' : format(date, 'd MMM yyyy');
              } catch (error) {
                /* TODO: S28 — replace with structured logger */
                return 'Invalid date';
              }
            })()
          ) : 'N/A'}
        </span>
        <span className={urgency.textColor}>{renderTimeRemaining()}</span>
      </div>
      <div className="mt-4">
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getJobLengthStyles()}`}>
          {job_length}
        </span>
      </div>
      <div className="border-t border-neutral-800 mt-4 pt-3 px-5 pb-3 flex justify-end">
                <Button 
              variant="outline"
              disabled={applicationCount === 0}
              className="flex items-center gap-2 h-8 px-3 text-xs"
              onClick={() => onViewApplications(job.id)}
            >
              <FileText size={16} />
              View Applications ({applicationCount})
            </Button>
      </div>
    </div>
  );
};

export default JobCard;
