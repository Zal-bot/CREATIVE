"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import {
    Trash2,
    AlertTriangle,
    Clock,
    Users,
    FileText,
    Shield,
    Archive,
    RotateCcw,
    Loader2,
    CheckCircle,
    XCircle
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface DeletionValidation {
    canDelete: boolean;
    warnings: string[];
    blockers: string[];
    affectedData: {
        applications: number;
        activeApplications: number;
        assignedUser?: string;
        completedWork?: boolean;
    };
}

interface JobDeletionHandlerProps {
    jobId: string;
    jobTitle: string;
    jobStatus: string;
    onDelete: (permanent: boolean, reason?: string) => Promise<void>;
    onRestore?: () => Promise<void>;
    isDeleted?: boolean;
    deletedAt?: string;
    canRestore?: boolean;
    isLoading?: boolean;
    disabled?: boolean;
}

const JobDeletionHandler: React.FC<JobDeletionHandlerProps> = ({
    jobId,
    jobTitle,
    jobStatus,
    onDelete,
    onRestore,
    isDeleted = false,
    deletedAt,
    canRestore = false,
    isLoading = false,
    disabled = false
}) => {
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const [showRestoreDialog, setShowRestoreDialog] = useState(false);
    const [deletionType, setDeletionType] = useState<'soft' | 'permanent'>('soft');
    const [deleteReason, setDeleteReason] = useState('');
    const [validation, setValidation] = useState<DeletionValidation>({
        canDelete: false,
        warnings: [],
        blockers: [],
        affectedData: {
            applications: 0,
            activeApplications: 0
        }
    });
    const [isValidating, setIsValidating] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [confirmationChecks, setConfirmationChecks] = useState({
        understandConsequences: false,
        backupData: false,
        notifyUsers: false,
        permanentAction: false
    });

    // Validate deletion when dialog opens
    useEffect(() => {
        if (showDeleteDialog) {
            validateDeletion();
        }
    }, [showDeleteDialog, jobId]);

    const validateDeletion = async () => {
        setIsValidating(true);

        try {
            // This would call your validation service
            // For now, we'll simulate the validation
            const mockValidation: DeletionValidation = {
                canDelete: true,
                warnings: [],
                blockers: [],
                affectedData: {
                    applications: 5,
                    activeApplications: 2,
                    assignedUser: jobStatus === 'assigned' ? 'John Doe' : undefined,
                    completedWork: jobStatus === 'completed'
                }
            };

            // Add warnings based on job status and data
            if (mockValidation.affectedData.activeApplications > 0) {
                mockValidation.warnings.push(
                    `${mockValidation.affectedData.activeApplications} active applications will be automatically rejected`
                );
            }

            if (mockValidation.affectedData.assignedUser) {
                mockValidation.warnings.push(
                    `Job is currently assigned to ${mockValidation.affectedData.assignedUser} - they will be notified`
                );
            }

            if (jobStatus === 'in_progress') {
                mockValidation.warnings.push(
                    'Job is currently in progress - this may disrupt ongoing work'
                );
            }

            if (mockValidation.affectedData.completedWork) {
                mockValidation.warnings.push(
                    'Job has been completed - consider archiving instead of deleting'
                );
            }

            // Add blockers for certain conditions
            if (jobStatus === 'completed' && deletionType === 'permanent') {
                mockValidation.blockers.push(
                    'Completed jobs cannot be permanently deleted for audit purposes'
                );
                mockValidation.canDelete = false;
            }

            setValidation(mockValidation);
        } catch (error) {
            /* TODO: S28 — replace with structured logger */
            setValidation({
                canDelete: false,
                warnings: [],
                blockers: ['Failed to validate deletion - please try again'],
                affectedData: { applications: 0, activeApplications: 0 }
            });
        } finally {
            setIsValidating(false);
        }
    };

    const handleDeleteClick = (type: 'soft' | 'permanent') => {
        setDeletionType(type);
        setDeleteReason('');
        setConfirmationChecks({
            understandConsequences: false,
            backupData: false,
            notifyUsers: false,
            permanentAction: false
        });
        setShowDeleteDialog(true);
    };

    const handleConfirmDelete = async () => {
        if (!validation.canDelete) return;

        // Check required confirmations
        const requiredChecks = ['understandConsequences', 'notifyUsers'];
        if (deletionType === 'permanent') {
            requiredChecks.push('backupData', 'permanentAction');
        }

        const allChecked = requiredChecks.every(check =>
            confirmationChecks[check as keyof typeof confirmationChecks]
        );

        if (!allChecked) return;

        setIsDeleting(true);
        try {
            await onDelete(deletionType === 'permanent', deleteReason || undefined);
            setShowDeleteDialog(false);
        } catch (error) {
            /* TODO: S28 — replace with structured logger */
        } finally {
            setIsDeleting(false);
        }
    };

    const handleRestore = async () => {
        if (!onRestore) return;

        setIsDeleting(true);
        try {
            await onRestore();
            setShowRestoreDialog(false);
        } catch (error) {
            /* TODO: S28 — replace with structured logger */
        } finally {
            setIsDeleting(false);
        }
    };

    const updateConfirmationCheck = (check: keyof typeof confirmationChecks, value: boolean) => {
        setConfirmationChecks(prev => ({
            ...prev,
            [check]: value
        }));
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'active':
                return 'bg-green-100 text-green-800 border-green-300';
            case 'completed':
                return 'bg-blue-100 text-blue-800 border-blue-300';
            case 'cancelled':
                return 'bg-red-100 text-red-800 border-red-300';
            case 'deleted':
                return 'bg-gray-100 text-gray-800 border-gray-300';
            default:
                return 'bg-yellow-100 text-yellow-800 border-yellow-300';
        }
    };

    if (isDeleted) {
        return (
            <>
                <Card className="border-red-200 bg-red-50">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-red-800">
                            <Trash2 className="h-5 w-5" />
                            Deleted Job
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            <div className="bg-yellow-50 text-yellow-900 border border-yellow-200 rounded-lg p-4 flex items-start gap-3">
                                <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                                <div className="text-sm">
                                    This job was deleted {deletedAt && formatDistanceToNow(new Date(deletedAt), { addSuffix: true })}.
                                    {canRestore && ' You can restore it if needed.'}
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <Badge className={getStatusColor('deleted')} variant="outline">
                                    <Trash2 className="h-3 w-3 mr-1" />
                                    Deleted
                                </Badge>
                                <span className="text-sm text-gray-600">{jobTitle}</span>
                            </div>

                            {canRestore && (
                                <div className="flex gap-2">
                                    <Button
                                        variant="outline"
                                        onClick={() => setShowRestoreDialog(true)}
                                        disabled={disabled || isLoading}
                                    >
                                        <RotateCcw className="h-4 w-4 mr-2" />
                                        Restore Job
                                    </Button>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Restore Dialog */}
                <Dialog open={showRestoreDialog} onOpenChange={setShowRestoreDialog}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                                <RotateCcw className="h-5 w-5 text-green-500" />
                                Restore Job
                            </DialogTitle>
                            <DialogDescription>
                                Are you sure you want to restore "{jobTitle}"? This will make the job active again
                                and restore all associated data.
                            </DialogDescription>
                        </DialogHeader>

                        <DialogFooter>
                            <Button
                                variant="outline"
                                onClick={() => setShowRestoreDialog(false)}
                                disabled={isDeleting}
                            >
                                Cancel
                            </Button>
                            <Button
                                onClick={handleRestore}
                                disabled={isDeleting}
                            >
                                {isDeleting && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                                Restore Job
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </>
        );
    }

    return (
        <>
            <Card className="border-red-200">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-red-700">
                        <Trash2 className="h-5 w-5" />
                        Job Deletion
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        <div className="bg-yellow-50 text-yellow-900 border border-yellow-200 rounded-lg p-4 flex items-start gap-3">
                            <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                            <div className="text-sm">
                                Deleting a job is a serious action that affects all associated data and users.
                                Please consider the implications carefully.
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            <Badge className={getStatusColor(jobStatus)} variant="outline">
                                {jobStatus}
                            </Badge>
                            <span className="text-sm text-gray-600">{jobTitle}</span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <Button
                                variant="outline"
                                onClick={() => handleDeleteClick('soft')}
                                disabled={disabled || isLoading}
                                className="border-orange-300 text-orange-700 hover:bg-orange-50"
                            >
                                <Archive className="h-4 w-4 mr-2" />
                                Soft Delete
                            </Button>

                            <Button
                                variant="default"
                                onClick={() => handleDeleteClick('permanent')}
                                disabled={disabled || isLoading}
                                className="bg-red-600 hover:bg-red-700 text-white"
                            >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Permanent Delete
                            </Button>
                        </div>

                        <div className="text-sm text-gray-600 space-y-1">
                            <div className="flex items-center gap-2">
                                <Archive className="h-3 w-3" />
                                <span><strong>Soft Delete:</strong> Hides the job but preserves all data for recovery</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Trash2 className="h-3 w-3" />
                                <span><strong>Permanent Delete:</strong> Completely removes the job and all associated data</span>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Deletion Dialog */}
            <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            {deletionType === 'soft' ? (
                                <Archive className="h-5 w-5 text-orange-500" />
                            ) : (
                                <Trash2 className="h-5 w-5 text-red-500" />
                            )}
                            {deletionType === 'soft' ? 'Soft Delete Job' : 'Permanently Delete Job'}
                        </DialogTitle>
                        <DialogDescription>
                            You are about to {deletionType === 'soft' ? 'soft delete' : 'permanently delete'} "{jobTitle}".
                            {deletionType === 'permanent' && ' This action cannot be undone.'}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 max-h-96 overflow-y-auto">
                        {/* Validation Status */}
                        {isValidating ? (
                            <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                <span>Validating deletion...</span>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {/* Blockers */}
                                {validation.blockers.length > 0 && (
                                    <div className="bg-red-50 text-red-900 border border-red-200 rounded-lg p-4 flex items-start gap-3">
                                        <XCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                                        <div className="text-sm">
                                            <div className="font-medium mb-2">Cannot delete job:</div>
                                            <ul className="list-disc list-inside space-y-1">
                                                {validation.blockers.map((blocker, index) => (
                                                    <li key={index} className="text-sm">{blocker}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>
                                )}

                                {/* Warnings */}
                                {validation.warnings.length > 0 && (
                                    <div className="bg-yellow-50 text-yellow-900 border border-yellow-200 rounded-lg p-4 flex items-start gap-3">
                                        <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                                        <div className="text-sm">
                                            <div className="font-medium mb-2">Please be aware:</div>
                                            <ul className="list-disc list-inside space-y-1">
                                                {validation.warnings.map((warning, index) => (
                                                    <li key={index} className="text-sm">{warning}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>
                                )}

                                {/* Affected Data Summary */}
                                <div className="p-3 bg-gray-50 rounded-lg">
                                    <div className="font-medium mb-2 flex items-center gap-2">
                                        <FileText className="h-4 w-4" />
                                        Affected Data
                                    </div>
                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                        <div className="flex items-center gap-2">
                                            <Users className="h-3 w-3" />
                                            <span>{validation.affectedData.applications} total applications</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Clock className="h-3 w-3" />
                                            <span>{validation.affectedData.activeApplications} active applications</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Deletion Reason */}
                        <div className="space-y-2">
                            <Label htmlFor="deleteReason">
                                Reason for deletion {deletionType === 'permanent' && <span className="text-red-500">*</span>}
                            </Label>
                            <Textarea
                                id="deleteReason"
                                placeholder="Please provide a reason for deleting this job..."
                                value={deleteReason}
                                onChange={(e) => setDeleteReason(e.target.value)}
                                rows={3}
                            />
                        </div>

                        {/* Confirmation Checkboxes */}
                        {validation.canDelete && (
                            <div className="space-y-3 p-3 bg-gray-50 rounded-lg">
                                <div className="font-medium flex items-center gap-2">
                                    <Shield className="h-4 w-4" />
                                    Required Confirmations
                                </div>

                                <div className="space-y-2">
                                    <div className="flex items-center space-x-2">
                                        <Checkbox
                                            id="understand"
                                            checked={confirmationChecks.understandConsequences}
                                            onCheckedChange={(checked) =>
                                                updateConfirmationCheck('understandConsequences', checked as boolean)
                                            }
                                        />
                                        <Label htmlFor="understand" className="text-sm">
                                            I understand the consequences of this action
                                        </Label>
                                    </div>

                                    <div className="flex items-center space-x-2">
                                        <Checkbox
                                            id="notify"
                                            checked={confirmationChecks.notifyUsers}
                                            onCheckedChange={(checked) =>
                                                updateConfirmationCheck('notifyUsers', checked as boolean)
                                            }
                                        />
                                        <Label htmlFor="notify" className="text-sm">
                                            I confirm that affected users will be notified
                                        </Label>
                                    </div>

                                    {deletionType === 'permanent' && (
                                        <>
                                            <div className="flex items-center space-x-2">
                                                <Checkbox
                                                    id="backup"
                                                    checked={confirmationChecks.backupData}
                                                    onCheckedChange={(checked) =>
                                                        updateConfirmationCheck('backupData', checked as boolean)
                                                    }
                                                />
                                                <Label htmlFor="backup" className="text-sm">
                                                    I have backed up any important data
                                                </Label>
                                            </div>

                                            <div className="flex items-center space-x-2">
                                                <Checkbox
                                                    id="permanent"
                                                    checked={confirmationChecks.permanentAction}
                                                    onCheckedChange={(checked) =>
                                                        updateConfirmationCheck('permanentAction', checked as boolean)
                                                    }
                                                />
                                                <Label htmlFor="permanent" className="text-sm text-red-600">
                                                    I understand this action is permanent and cannot be undone
                                                </Label>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setShowDeleteDialog(false)}
                            disabled={isDeleting}
                        >
                            Cancel
                        </Button>

                        <Button
                            variant="default"
                            onClick={handleConfirmDelete}
                            disabled={
                                !validation.canDelete ||
                                isDeleting ||
                                (deletionType === 'permanent' && !deleteReason.trim()) ||
                                !confirmationChecks.understandConsequences ||
                                !confirmationChecks.notifyUsers ||
                                (deletionType === 'permanent' && (!confirmationChecks.backupData || !confirmationChecks.permanentAction))
                            }
                            className={deletionType === 'permanent' ? 'bg-red-600 hover:bg-red-700 text-white' : ''}
                        >
                            {isDeleting && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                            {deletionType === 'soft' ? 'Soft Delete Job' : 'Permanently Delete Job'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
};

export default JobDeletionHandler;