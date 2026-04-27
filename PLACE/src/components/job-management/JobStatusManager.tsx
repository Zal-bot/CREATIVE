"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  Pause, 
  Play, 
  XCircle,
  Trash2,
  UserCheck,
  Loader2
} from 'lucide-react';
import { 
  JobStatus, 
  StatusTransitionRule, 
  getValidTransitions, 
  getStatusColor,
  JOB_STATUS_LABELS 
} from '@/types/job-management';

interface JobStatusManagerProps {
  jobId: string;
  currentStatus: JobStatus;
  availableTransitions?: StatusTransitionRule[];
  onStatusChange: (newStatus: JobStatus, reason?: string) => Promise<void>;
  applicationCount: number;
  isLoading?: boolean;
  disabled?: boolean;
}

const JobStatusManager: React.FC<JobStatusManagerProps> = ({
  jobId,
  currentStatus,
  availableTransitions,
  onStatusChange,
  applicationCount,
  isLoading = false,
  disabled = false
}) => {
  const [selectedTransition, setSelectedTransition] = useState<StatusTransitionRule | null>(null);
  const [reason, setReason] = useState('');
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  // Get valid transitions for current status
  const validTransitions = availableTransitions || getValidTransitions(currentStatus);

  // Filter transitions based on conditions
  const availableTransitionsFiltered = validTransitions.filter(transition => {
    if (!transition.conditions) return true;
    
    return transition.conditions.every(condition => {
      switch (condition.type) {
        case 'application_count':
          switch (condition.operator) {
            case 'equals':
              return applicationCount === condition.value;
            case 'greater_than':
              return applicationCount > condition.value;
            case 'less_than':
              return applicationCount < condition.value;
            case 'exists':
              return applicationCount > 0;
            case 'not_exists':
              return applicationCount === 0;
            default:
              return true;
          }
        default:
          return true;
      }
    });
  });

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

  const handleTransitionSelect = (transitionTo: string) => {
    const transition = availableTransitionsFiltered.find(t => t.to === transitionTo);
    if (!transition) return;

    setSelectedTransition(transition);
    setReason('');
    
    if (transition.confirmationMessage || transition.warningMessage || transition.requiresReason) {
      setShowConfirmDialog(true);
    } else {
      handleStatusChange(transition);
    }
  };

  const handleStatusChange = async (transition: StatusTransitionRule) => {
    if (!transition) return;

    setIsUpdating(true);
    try {
      await onStatusChange(transition.to, reason || undefined);
      setShowConfirmDialog(false);
      setSelectedTransition(null);
      setReason('');
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      // Error handling would be done by parent component
    } finally {
      setIsUpdating(false);
    }
  };

  const handleConfirm = () => {
    if (selectedTransition) {
      handleStatusChange(selectedTransition);
    }
  };

  const handleCancel = () => {
    setShowConfirmDialog(false);
    setSelectedTransition(null);
    setReason('');
  };

  const getConditionErrors = (transition: StatusTransitionRule): string[] => {
    if (!transition.conditions) return [];
    
    return transition.conditions
      .filter(condition => {
        switch (condition.type) {
          case 'application_count':
            switch (condition.operator) {
              case 'equals':
                return applicationCount !== condition.value;
              case 'greater_than':
                return applicationCount <= condition.value;
              case 'less_than':
                return applicationCount >= condition.value;
              case 'exists':
                return applicationCount === 0;
              case 'not_exists':
                return applicationCount > 0;
              default:
                return false;
            }
          default:
            return false;
        }
      })
      .map(condition => condition.message || 'Condition not met');
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Job Status Management
            {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Current Status Display */}
          <div className="flex items-center gap-3">
            <Label>Current Status:</Label>
            <Badge 
              variant="outline" 
              className={`flex items-center gap-2 px-3 py-1 border-${getStatusColor(currentStatus)}-200 text-${getStatusColor(currentStatus)}-700 bg-${getStatusColor(currentStatus)}-50`}
            >
              {getStatusIcon(currentStatus)}
              {JOB_STATUS_LABELS[currentStatus]}
            </Badge>
          </div>

          {/* Status Transition Selector */}
          {availableTransitionsFiltered.length > 0 && (
            <div className="space-y-2">
              <Label>Change Status:</Label>
              <Select 
                onValueChange={handleTransitionSelect}
                disabled={disabled || isLoading || isUpdating}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select new status..." />
                </SelectTrigger>
                <SelectContent>
                  {availableTransitionsFiltered.map((transition) => {
                    const errors = getConditionErrors(transition);
                    const hasErrors = errors.length > 0;
                    
                    return (
                      <SelectItem 
                        key={transition.to} 
                        value={transition.to}
                        disabled={hasErrors}
                        className={hasErrors ? 'opacity-50' : ''}
                      >
                        <div className="flex items-center gap-2">
                          {getStatusIcon(transition.to)}
                          <span>{transition.label}</span>
                          {hasErrors && (
                            <AlertTriangle className="h-3 w-3 text-red-500" />
                          )}
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Application Count Info */}
          <div className="text-sm text-muted-foreground">
            <span className="font-medium">Applications:</span> {applicationCount}
          </div>

          {/* Status Transition Rules Info */}
          {availableTransitionsFiltered.length === 0 && (
            <div className="text-sm text-muted-foreground p-3 bg-gray-50 rounded-lg">
              No status changes available for {JOB_STATUS_LABELS[currentStatus]} jobs.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Confirmation Dialog */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedTransition?.warningMessage && (
                <AlertTriangle className="h-5 w-5 text-amber-500" />
              )}
              Confirm Status Change
            </DialogTitle>
            <DialogDescription>
              {selectedTransition?.confirmationMessage && (
                <div className="mb-3">
                  {selectedTransition.confirmationMessage}
                </div>
              )}
              {selectedTransition?.warningMessage && (
                <div className="mb-3 p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-800">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4" />
                    <span className="font-medium">Warning:</span>
                  </div>
                  <div className="mt-1">{selectedTransition.warningMessage}</div>
                </div>
              )}
              You are about to change the job status from{' '}
              <Badge variant="outline" className="mx-1">
                {JOB_STATUS_LABELS[currentStatus]}
              </Badge>
              to{' '}
              <Badge variant="outline" className="mx-1">
                {selectedTransition && JOB_STATUS_LABELS[selectedTransition.to]}
              </Badge>
            </DialogDescription>
          </DialogHeader>

          {selectedTransition?.requiresReason && (
            <div className="space-y-2">
              <Label htmlFor="reason">
                Reason for status change <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="reason"
                placeholder="Please provide a reason for this status change..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
              />
            </div>
          )}

          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={handleCancel}
              disabled={isUpdating}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleConfirm}
              disabled={
                isUpdating || 
                (selectedTransition?.requiresReason && !reason.trim())
              }
            >
              {isUpdating && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Confirm Change
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default JobStatusManager;