"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Clock, 
  User, 
  CheckCircle, 
  XCircle, 
  Eye, 
  AlertTriangle,
  MessageSquare,
  Calendar,
  Filter,
  Download
} from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';

interface ApplicationStatusHistoryEntry {
  id: string;
  application_id: string;
  old_status: string;
  new_status: string;
  changed_by: string;
  changed_by_name: string;
  reason?: string;
  feedback?: string;
  created_at: string;
  metadata?: {
    ip_address?: string;
    user_agent?: string;
    automated?: boolean;
  };
}

interface ApplicationStatusHistoryProps {
  applicationId: string;
  history: ApplicationStatusHistoryEntry[];
  isLoading?: boolean;
  showFilters?: boolean;
  compact?: boolean;
  className?: string;
}

const ApplicationStatusHistory: React.FC<ApplicationStatusHistoryProps> = ({
  applicationId,
  history,
  isLoading = false,
  showFilters = true,
  compact = false,
  className = ""
}) => {
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showDetails, setShowDetails] = useState<Set<string>>(new Set());

  // Filter history entries
  const filteredHistory = React.useMemo(() => {
    if (filterStatus === 'all') return history;
    return history.filter(entry => 
      entry.new_status === filterStatus || entry.old_status === filterStatus
    );
  }, [history, filterStatus]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'under_review':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'accepted':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'rejected':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'withdrawn':
        return 'bg-gray-100 text-gray-800 border-gray-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-3 w-3" />;
      case 'under_review':
        return <Eye className="h-3 w-3" />;
      case 'accepted':
        return <CheckCircle className="h-3 w-3" />;
      case 'rejected':
        return <XCircle className="h-3 w-3" />;
      case 'withdrawn':
        return <AlertTriangle className="h-3 w-3" />;
      default:
        return <Clock className="h-3 w-3" />;
    }
  };

  const getChangeIcon = (oldStatus: string, newStatus: string) => {
    if (newStatus === 'accepted') return <CheckCircle className="h-4 w-4 text-green-600" />;
    if (newStatus === 'rejected') return <XCircle className="h-4 w-4 text-red-600" />;
    if (newStatus === 'under_review') return <Eye className="h-4 w-4 text-blue-600" />;
    if (newStatus === 'withdrawn') return <AlertTriangle className="h-4 w-4 text-gray-600" />;
    return <Clock className="h-4 w-4 text-yellow-600" />;
  };

  const toggleDetails = (entryId: string) => {
    setShowDetails(prev => {
      const newSet = new Set(prev);
      if (newSet.has(entryId)) {
        newSet.delete(entryId);
      } else {
        newSet.add(entryId);
      }
      return newSet;
    });
  };

  const exportHistory = () => {
    const csvContent = [
      ['Date', 'From Status', 'To Status', 'Changed By', 'Reason', 'Feedback'].join(','),
      ...filteredHistory.map(entry => [
        format(new Date(entry.created_at), 'yyyy-MM-dd HH:mm:ss'),
        entry.old_status,
        entry.new_status,
        entry.changed_by_name,
        entry.reason || '',
        entry.feedback || ''
      ].map(field => `"${field}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `application-${applicationId}-history.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (compact) {
    return (
      <div className={`space-y-2 ${className}`}>
        {filteredHistory.slice(0, 3).map((entry) => (
          <div key={entry.id} className="flex items-center gap-2 text-sm">
            {getChangeIcon(entry.old_status, entry.new_status)}
            <span className="text-gray-600">
              {formatDistanceToNow(new Date(entry.created_at), { addSuffix: true })}
            </span>
            <span>→</span>
            <Badge className={getStatusColor(entry.new_status)} variant="outline">
              {entry.new_status.replace('_', ' ')}
            </Badge>
            <span className="text-gray-500">by {entry.changed_by_name}</span>
          </div>
        ))}
        {history.length > 3 && (
          <div className="text-sm text-gray-500">
            +{history.length - 3} more changes
          </div>
        )}
      </div>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Status History
          </CardTitle>
          
          <div className="flex items-center gap-2">
            {showFilters && (
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="text-sm border rounded px-2 py-1"
              >
                <option value="all">All Changes</option>
                <option value="pending">Pending</option>
                <option value="under_review">Under Review</option>
                <option value="accepted">Accepted</option>
                <option value="rejected">Rejected</option>
                <option value="withdrawn">Withdrawn</option>
              </select>
            )}
            
            {filteredHistory.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={exportHistory}
              >
                <Download className="h-4 w-4 mr-1" />
                Export
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Clock className="h-6 w-6 animate-spin mr-2" />
            <span>Loading history...</span>
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No status changes found
          </div>
        ) : (
          <div className="h-96 overflow-auto">
            <div className="space-y-4">
              {filteredHistory.map((entry, index) => {
                const isExpanded = showDetails.has(entry.id);
                const isFirst = index === 0;
                const isLast = index === filteredHistory.length - 1;
                
                return (
                  <div key={entry.id} className="relative">
                    {/* Timeline line */}
                    {!isLast && (
                      <div className="absolute left-6 top-12 bottom-0 w-px bg-gray-200" />
                    )}
                    
                    <div className="flex items-start gap-4">
                      {/* Status change icon */}
                      <div className="flex-shrink-0 w-12 h-12 rounded-full bg-white border-2 border-gray-200 flex items-center justify-center">
                        {getChangeIcon(entry.old_status, entry.new_status)}
                      </div>
                      
                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="bg-white border rounded-lg p-4 shadow-sm">
                          {/* Header */}
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <Badge className={getStatusColor(entry.old_status)} variant="outline">
                                {getStatusIcon(entry.old_status)}
                                <span className="ml-1">{entry.old_status.replace('_', ' ')}</span>
                              </Badge>
                              <span className="text-gray-400">→</span>
                              <Badge className={getStatusColor(entry.new_status)} variant="outline">
                                {getStatusIcon(entry.new_status)}
                                <span className="ml-1">{entry.new_status.replace('_', ' ')}</span>
                              </Badge>
                            </div>
                            
                            <div className="text-sm text-gray-500">
                              {format(new Date(entry.created_at), 'MMM d, yyyy HH:mm')}
                            </div>
                          </div>
                          
                          {/* Changed by */}
                          <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                            <User className="h-3 w-3" />
                            <span>Changed by {entry.changed_by_name}</span>
                            {entry.metadata?.automated && (
                              <Badge variant="outline" className="text-xs">
                                Automated
                              </Badge>
                            )}
                          </div>
                          
                          {/* Reason */}
                          {entry.reason && (
                            <div className="text-sm mb-2">
                              <span className="font-medium text-gray-700">Reason: </span>
                              <span className="text-gray-600">{entry.reason}</span>
                            </div>
                          )}
                          
                          {/* Feedback */}
                          {entry.feedback && (
                            <div className="text-sm mb-2">
                              <div className="flex items-center gap-1 mb-1">
                                <MessageSquare className="h-3 w-3 text-gray-500" />
                                <span className="font-medium text-gray-700">Feedback:</span>
                              </div>
                              <div className="bg-gray-50 p-2 rounded text-gray-600">
                                {isExpanded || entry.feedback.length <= 100
                                  ? entry.feedback
                                  : `${entry.feedback.substring(0, 100)}...`
                                }
                                {entry.feedback.length > 100 && (
                                  <button
                                    onClick={() => toggleDetails(entry.id)}
                                    className="ml-2 text-blue-600 hover:text-blue-800 text-xs"
                                  >
                                    {isExpanded ? 'Show less' : 'Show more'}
                                  </button>
                                )}
                              </div>
                            </div>
                          )}
                          
                          {/* Additional details */}
                          {isExpanded && entry.metadata && (
                            <div className="text-xs text-gray-500 mt-2 pt-2 border-t">
                              <div className="grid grid-cols-2 gap-2">
                                {entry.metadata.ip_address && (
                                  <div>
                                    <span className="font-medium">IP: </span>
                                    {entry.metadata.ip_address}
                                  </div>
                                )}
                                {entry.metadata.user_agent && (
                                  <div>
                                    <span className="font-medium">Browser: </span>
                                    {entry.metadata.user_agent.substring(0, 50)}...
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                          
                          {/* Time ago */}
                          <div className="text-xs text-gray-400 mt-2">
                            {formatDistanceToNow(new Date(entry.created_at), { addSuffix: true })}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

interface ApplicationStatusSummaryProps {
  currentStatus: string;
  statusHistory: ApplicationStatusHistoryEntry[];
  className?: string;
}

export const ApplicationStatusSummary: React.FC<ApplicationStatusSummaryProps> = ({
  currentStatus,
  statusHistory,
  className = ""
}) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'under_review':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'accepted':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'rejected':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'withdrawn':
        return 'bg-gray-100 text-gray-800 border-gray-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-4 w-4" />;
      case 'under_review':
        return <Eye className="h-4 w-4" />;
      case 'accepted':
        return <CheckCircle className="h-4 w-4" />;
      case 'rejected':
        return <XCircle className="h-4 w-4" />;
      case 'withdrawn':
        return <AlertTriangle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const lastChange = statusHistory[0];
  const totalChanges = statusHistory.length;

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Current Status */}
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium text-gray-700">Current Status:</span>
        <Badge className={getStatusColor(currentStatus)} variant="outline">
          {getStatusIcon(currentStatus)}
          <span className="ml-2 capitalize">{currentStatus.replace('_', ' ')}</span>
        </Badge>
      </div>

      {/* Last Change */}
      {lastChange && (
        <div className="text-sm text-gray-600">
          <span className="font-medium">Last updated: </span>
          {formatDistanceToNow(new Date(lastChange.created_at), { addSuffix: true })}
          {lastChange.changed_by_name && (
            <span> by {lastChange.changed_by_name}</span>
          )}
        </div>
      )}

      {/* Total Changes */}
      <div className="text-sm text-gray-500">
        {totalChanges} status change{totalChanges !== 1 ? 's' : ''} total
      </div>
    </div>
  );
};

export default ApplicationStatusHistory;