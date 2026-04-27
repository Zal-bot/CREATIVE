"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  CheckCircle, 
  Clock, 
  Pause, 
  Play, 
  XCircle,
  Trash2,
  UserCheck,
  Loader2,
  ArrowRight
} from 'lucide-react';
import { format } from 'date-fns';
import { 
  JobStatusHistory, 
  JobStatus,
  JOB_STATUS_LABELS,
  getStatusColor 
} from '@/types/job-management';

interface JobStatusTimelineProps {
  statusHistory: JobStatusHistory[];
  isLoading?: boolean;
  className?: string;
}

const JobStatusTimeline: React.FC<JobStatusTimelineProps> = ({
  statusHistory,
  isLoading = false,
  className = ""
}) => {
  const getStatusIcon = (status: JobStatus) => {
    const iconMap: Record<JobStatus, React.ReactNode> = {
      draft: <Clock className="h-4 w-4" />,
      active: <Play className="h-4 w-4" />,
      paused: <Pause className="h-4 w-4" />,
      assigned: <UserCheck className="h-4 w-4" />,
      in_progress: <Loader2 className="h-4 w-4" />,
      completed: <CheckCircle className="h-4 w-4" />,
      cancelled: <XCircle className="h-4 w-4" />,
      deleted: <Trash2 className="h-4 w-4" />
    };
    
    return iconMap[status] || <Clock className="h-4 w-4" />;
  };

  const getStatusBadgeColor = (status: JobStatus) => {
    const color = getStatusColor(status);
    return `border-${color}-200 text-${color}-700 bg-${color}-50`;
  };

  const formatTimeAgo = (dateString: string) => {
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
      
      if (diffInHours < 1) {
        const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
        return `${diffInMinutes} minute${diffInMinutes !== 1 ? 's' : ''} ago`;
      } else if (diffInHours < 24) {
        return `${diffInHours} hour${diffInHours !== 1 ? 's' : ''} ago`;
      } else {
        const diffInDays = Math.floor(diffInHours / 24);
        return `${diffInDays} day${diffInDays !== 1 ? 's' : ''} ago`;
      }
    } catch (error) {
      return 'Unknown time';
    }
  };

  if (isLoading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            Status History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-4 animate-pulse">
                <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (statusHistory.length === 0) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle>Status History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No status changes recorded yet</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Status History</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {statusHistory.map((entry, index) => (
            <div key={entry.id} className="relative">
              {/* Timeline line */}
              {index < statusHistory.length - 1 && (
                <div className="absolute left-4 top-8 w-0.5 h-16 bg-gray-200"></div>
              )}
              
              <div className="flex items-start gap-4">
                {/* Status icon */}
                <div className={`
                  flex items-center justify-center w-8 h-8 rounded-full border-2 bg-white
                  border-${getStatusColor(entry.new_status)}-200
                `}>
                  {getStatusIcon(entry.new_status)}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    {/* Status transition */}
                    <div className="flex items-center gap-2">
                      {entry.old_status && (
                        <>
                          <Badge 
                            variant="outline" 
                            className={`text-xs ${getStatusBadgeColor(entry.old_status)}`}
                          >
                            {JOB_STATUS_LABELS[entry.old_status]}
                          </Badge>
                          <ArrowRight className="h-3 w-3 text-muted-foreground" />
                        </>
                      )}
                      <Badge 
                        variant="outline" 
                        className={`text-xs ${getStatusBadgeColor(entry.new_status)}`}
                      >
                        {JOB_STATUS_LABELS[entry.new_status]}
                      </Badge>
                    </div>
                  </div>

                  {/* Changed by user */}
                  {entry.changed_by_name && (
                    <div className="flex items-center gap-2 mb-1">
                      <Avatar className="h-5 w-5">
                        <AvatarFallback className="text-xs">
                          {entry.changed_by_name.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm text-muted-foreground">
                        Changed by {entry.changed_by_name}
                      </span>
                    </div>
                  )}

                  {/* Reason */}
                  {entry.reason && (
                    <p className="text-sm text-muted-foreground mb-1">
                      "{entry.reason}"
                    </p>
                  )}

                  {/* Timestamp */}
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{formatTimeAgo(entry.created_at)}</span>
                    <span>•</span>
                    <span>{format(new Date(entry.created_at), 'MMM d, yyyy h:mm a')}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default JobStatusTimeline;