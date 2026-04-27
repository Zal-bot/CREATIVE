"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    CheckCircle,
    XCircle,
    Clock,
    User,
    MessageSquare,
    MoreVertical,
    Star,
    Eye,
    Send,
    AlertTriangle,
    Loader2,
    Filter,
    SortAsc,
    SortDesc
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface Application {
    id: string;
    user_id: string;
    job_id: string;
    status: 'pending' | 'under_review' | 'accepted' | 'rejected' | 'withdrawn';
    proposal: string;
    proposed_budget: number;
    proposed_timeline: string;
    cover_letter?: string;
    portfolio_links?: string[];
    created_at: string;
    updated_at: string;
    user: {
        id: string;
        display_name: string;
        email: string;
        avatar_url?: string;
        rating?: number;
        completed_jobs?: number;
    };
}

interface ApplicationWorkflowProps {
    jobId: string;
    applications: Application[];
    onApplicationUpdate: (applicationId: string, status: string, feedback?: string) => Promise<void>;
    onBulkUpdate: (applicationIds: string[], status: string, feedback?: string) => Promise<void>;
    isLoading?: boolean;
    canManageApplications?: boolean;
}

type SortField = 'created_at' | 'proposed_budget' | 'rating' | 'name';
type SortDirection = 'asc' | 'desc';
type FilterStatus = 'all' | 'pending' | 'under_review' | 'accepted' | 'rejected';

const ApplicationWorkflow: React.FC<ApplicationWorkflowProps> = ({
    jobId,
    applications,
    onApplicationUpdate,
    onBulkUpdate,
    isLoading = false,
    canManageApplications = true
}) => {
    const [selectedApplications, setSelectedApplications] = useState<string[]>([]);
    const [showActionDialog, setShowActionDialog] = useState(false);
    const [actionType, setActionType] = useState<'accept' | 'reject' | 'review'>('accept');
    const [actionFeedback, setActionFeedback] = useState('');
    const [targetApplicationId, setTargetApplicationId] = useState<string | null>(null);
    const [isUpdating, setIsUpdating] = useState(false);
    const [sortField, setSortField] = useState<SortField>('created_at');
    const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
    const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
    const [expandedApplications, setExpandedApplications] = useState<Set<string>>(new Set());

    // Filter and sort applications
    const filteredAndSortedApplications = React.useMemo(() => {
        let filtered = applications;

        // Apply status filter
        if (filterStatus !== 'all') {
            filtered = filtered.filter(app => app.status === filterStatus);
        }

        // Apply sorting
        filtered.sort((a, b) => {
            let aValue: any, bValue: any;

            switch (sortField) {
                case 'created_at':
                    aValue = new Date(a.created_at).getTime();
                    bValue = new Date(b.created_at).getTime();
                    break;
                case 'proposed_budget':
                    aValue = a.proposed_budget;
                    bValue = b.proposed_budget;
                    break;
                case 'rating':
                    aValue = a.user.rating || 0;
                    bValue = b.user.rating || 0;
                    break;
                case 'name':
                    aValue = a.user.display_name.toLowerCase();
                    bValue = b.user.display_name.toLowerCase();
                    break;
                default:
                    return 0;
            }

            if (sortDirection === 'asc') {
                return aValue > bValue ? 1 : -1;
            } else {
                return aValue < bValue ? 1 : -1;
            }
        });

        return filtered;
    }, [applications, filterStatus, sortField, sortDirection]);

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
            default:
                return <Clock className="h-4 w-4" />;
        }
    };

    const handleSingleAction = (applicationId: string, action: 'accept' | 'reject' | 'review') => {
        setTargetApplicationId(applicationId);
        setActionType(action);
        setActionFeedback('');
        setShowActionDialog(true);
    };

    const handleBulkAction = (action: 'accept' | 'reject' | 'review') => {
        if (selectedApplications.length === 0) return;

        setTargetApplicationId(null);
        setActionType(action);
        setActionFeedback('');
        setShowActionDialog(true);
    };

    const executeAction = async () => {
        if (!actionType) return;

        setIsUpdating(true);
        try {
            if (targetApplicationId) {
                // Single application action
                await onApplicationUpdate(targetApplicationId, actionType, actionFeedback || undefined);
            } else {
                // Bulk action
                await onBulkUpdate(selectedApplications, actionType, actionFeedback || undefined);
                setSelectedApplications([]);
            }

            setShowActionDialog(false);
            setActionFeedback('');
        } catch (error) {
            /* TODO: S28 — replace with structured logger */
        } finally {
            setIsUpdating(false);
        }
    };

    const toggleApplicationSelection = (applicationId: string) => {
        setSelectedApplications(prev =>
            prev.includes(applicationId)
                ? prev.filter(id => id !== applicationId)
                : [...prev, applicationId]
        );
    };

    const toggleSelectAll = () => {
        const selectableApplications = filteredAndSortedApplications
            .filter(app => app.status === 'pending' || app.status === 'under_review')
            .map(app => app.id);

        if (selectedApplications.length === selectableApplications.length) {
            setSelectedApplications([]);
        } else {
            setSelectedApplications(selectableApplications);
        }
    };

    const toggleApplicationExpanded = (applicationId: string) => {
        setExpandedApplications(prev => {
            const newSet = new Set(prev);
            if (newSet.has(applicationId)) {
                newSet.delete(applicationId);
            } else {
                newSet.add(applicationId);
            }
            return newSet;
        });
    };

    const getActionDialogTitle = () => {
        const count = targetApplicationId ? 1 : selectedApplications.length;
        const plural = count > 1 ? 's' : '';

        switch (actionType) {
            case 'accept':
                return `Accept Application${plural}`;
            case 'reject':
                return `Reject Application${plural}`;
            case 'review':
                return `Move to Review${plural}`;
            default:
                return 'Update Application';
        }
    };

    const getActionDialogDescription = () => {
        const count = targetApplicationId ? 1 : selectedApplications.length;

        switch (actionType) {
            case 'accept':
                return `Are you sure you want to accept ${count} application${count > 1 ? 's' : ''}? This will assign the job and notify the applicant${count > 1 ? 's' : ''}.`;
            case 'reject':
                return `Are you sure you want to reject ${count} application${count > 1 ? 's' : ''}? You can provide feedback to help applicant${count > 1 ? 's' : ''} improve.`;
            case 'review':
                return `Move ${count} application${count > 1 ? 's' : ''} to under review status for further evaluation.`;
            default:
                return '';
        }
    };

    const pendingCount = applications.filter(app => app.status === 'pending').length;
    const reviewCount = applications.filter(app => app.status === 'under_review').length;
    const acceptedCount = applications.filter(app => app.status === 'accepted').length;
    const rejectedCount = applications.filter(app => app.status === 'rejected').length;

    return (
        <>
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle>Application Management</CardTitle>
                        <div className="flex items-center gap-2">
                            {selectedApplications.length > 0 && (
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="outline" size="sm">
                                            Bulk Actions ({selectedApplications.length})
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent>
                                        <DropdownMenuItem onClick={() => handleBulkAction('accept')}>
                                            <CheckCircle className="h-4 w-4 mr-2" />
                                            Accept Selected
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleBulkAction('reject')}>
                                            <XCircle className="h-4 w-4 mr-2" />
                                            Reject Selected
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleBulkAction('review')}>
                                            <Eye className="h-4 w-4 mr-2" />
                                            Move to Review
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            )}
                        </div>
                    </div>

                    {/* Status Summary */}
                    <div className="flex items-center gap-4 text-sm">
                        <Badge variant="outline" className="bg-yellow-50 border-yellow-300 text-yellow-800">
                            {pendingCount} Pending
                        </Badge>
                        <Badge variant="outline" className="bg-blue-50 border-blue-300 text-blue-800">
                            {reviewCount} Under Review
                        </Badge>
                        <Badge variant="outline" className="bg-green-50 border-green-300 text-green-800">
                            {acceptedCount} Accepted
                        </Badge>
                        <Badge variant="outline" className="bg-red-50 border-red-300 text-red-800">
                            {rejectedCount} Rejected
                        </Badge>
                    </div>
                </CardHeader>

                <CardContent>
                    {/* Filters and Sorting */}
                    <div className="flex items-center gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-2">
                            <Filter className="h-4 w-4 text-gray-500" />
                            <Select value={filterStatus} onValueChange={(value: FilterStatus) => setFilterStatus(value)}>
                                <SelectTrigger className="w-40">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Status</SelectItem>
                                    <SelectItem value="pending">Pending</SelectItem>
                                    <SelectItem value="under_review">Under Review</SelectItem>
                                    <SelectItem value="accepted">Accepted</SelectItem>
                                    <SelectItem value="rejected">Rejected</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-500">Sort by:</span>
                            <Select value={sortField} onValueChange={(value: SortField) => setSortField(value)}>
                                <SelectTrigger className="w-40">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="created_at">Date Applied</SelectItem>
                                    <SelectItem value="proposed_budget">Budget</SelectItem>
                                    <SelectItem value="rating">Rating</SelectItem>
                                    <SelectItem value="name">Name</SelectItem>
                                </SelectContent>
                            </Select>

                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc')}
                            >
                                {sortDirection === 'asc' ? <SortAsc className="h-4 w-4" /> : <SortDesc className="h-4 w-4" />}
                            </Button>
                        </div>

                        {filteredAndSortedApplications.length > 0 && (
                            <div className="flex items-center gap-2 ml-auto">
                                <Checkbox
                                    checked={selectedApplications.length === filteredAndSortedApplications.filter(app =>
                                        app.status === 'pending' || app.status === 'under_review'
                                    ).length}
                                    onCheckedChange={toggleSelectAll}
                                />
                                <span className="text-sm text-gray-500">Select All</span>
                            </div>
                        )}
                    </div>

                    {/* Applications List */}
                    {isLoading ? (
                        <div className="flex items-center justify-center py-8">
                            <Loader2 className="h-6 w-6 animate-spin mr-2" />
                            <span>Loading applications...</span>
                        </div>
                    ) : filteredAndSortedApplications.length === 0 ? (
                        <div className="text-center py-8 text-gray-500">
                            {filterStatus === 'all'
                                ? 'No applications yet'
                                : `No ${filterStatus.replace('_', ' ')} applications`
                            }
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {filteredAndSortedApplications.map((application) => {
                                const isExpanded = expandedApplications.has(application.id);
                                const canSelect = application.status === 'pending' || application.status === 'under_review';

                                return (
                                    <Card key={application.id} className="border-l-4 border-l-blue-500">
                                        <CardContent className="p-4">
                                            <div className="flex items-start gap-4">
                                                {canSelect && canManageApplications && (
                                                    <Checkbox
                                                        checked={selectedApplications.includes(application.id)}
                                                        onCheckedChange={() => toggleApplicationSelection(application.id)}
                                                        className="mt-1"
                                                    />
                                                )}

                                                <div className="flex-1 space-y-3">
                                                    {/* Header */}
                                                    <div className="flex items-center justify-between">
                                                        <div className="flex items-center gap-3">
                                                            <div className="flex items-center gap-2">
                                                                <User className="h-4 w-4 text-gray-500" />
                                                                <span className="font-medium">{application.user.display_name}</span>
                                                            </div>

                                                            {application.user.rating && (
                                                                <div className="flex items-center gap-1">
                                                                    <Star className="h-3 w-3 text-yellow-500 fill-current" />
                                                                    <span className="text-sm text-gray-600">
                                                                        {application.user.rating.toFixed(1)}
                                                                    </span>
                                                                </div>
                                                            )}

                                                            {application.user.completed_jobs && (
                                                                <Badge variant="outline" className="text-xs">
                                                                    {application.user.completed_jobs} jobs completed
                                                                </Badge>
                                                            )}
                                                        </div>

                                                        <div className="flex items-center gap-2">
                                                            <Badge className={getStatusColor(application.status)}>
                                                                {getStatusIcon(application.status)}
                                                                <span className="ml-1 capitalize">
                                                                    {application.status.replace('_', ' ')}
                                                                </span>
                                                            </Badge>

                                                            {canManageApplications && (
                                                                <DropdownMenu>
                                                                    <DropdownMenuTrigger asChild>
                                                                        <Button variant="ghost" size="sm">
                                                                            <MoreVertical className="h-4 w-4" />
                                                                        </Button>
                                                                    </DropdownMenuTrigger>
                                                                    <DropdownMenuContent>
                                                                        {application.status === 'pending' && (
                                                                            <>
                                                                                <DropdownMenuItem onClick={() => handleSingleAction(application.id, 'review')}>
                                                                                    <Eye className="h-4 w-4 mr-2" />
                                                                                    Move to Review
                                                                                </DropdownMenuItem>
                                                                                <DropdownMenuItem onClick={() => handleSingleAction(application.id, 'accept')}>
                                                                                    <CheckCircle className="h-4 w-4 mr-2" />
                                                                                    Accept
                                                                                </DropdownMenuItem>
                                                                                <DropdownMenuItem onClick={() => handleSingleAction(application.id, 'reject')}>
                                                                                    <XCircle className="h-4 w-4 mr-2" />
                                                                                    Reject
                                                                                </DropdownMenuItem>
                                                                            </>
                                                                        )}

                                                                        {application.status === 'under_review' && (
                                                                            <>
                                                                                <DropdownMenuItem onClick={() => handleSingleAction(application.id, 'accept')}>
                                                                                    <CheckCircle className="h-4 w-4 mr-2" />
                                                                                    Accept
                                                                                </DropdownMenuItem>
                                                                                <DropdownMenuItem onClick={() => handleSingleAction(application.id, 'reject')}>
                                                                                    <XCircle className="h-4 w-4 mr-2" />
                                                                                    Reject
                                                                                </DropdownMenuItem>
                                                                            </>
                                                                        )}
                                                                    </DropdownMenuContent>
                                                                </DropdownMenu>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {/* Application Details */}
                                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                                                        <div>
                                                            <span className="text-gray-500">Proposed Budget:</span>
                                                            <div className="font-medium">${application.proposed_budget.toLocaleString()}</div>
                                                        </div>
                                                        <div>
                                                            <span className="text-gray-500">Timeline:</span>
                                                            <div className="font-medium">{application.proposed_timeline}</div>
                                                        </div>
                                                        <div>
                                                            <span className="text-gray-500">Applied:</span>
                                                            <div className="font-medium">
                                                                {formatDistanceToNow(new Date(application.created_at), { addSuffix: true })}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Proposal Preview */}
                                                    <div>
                                                        <div className="text-sm text-gray-500 mb-1">Proposal:</div>
                                                        <div className="text-sm">
                                                            {isExpanded
                                                                ? application.proposal
                                                                : `${application.proposal.substring(0, 150)}${application.proposal.length > 150 ? '...' : ''}`
                                                            }
                                                            {application.proposal.length > 150 && (
                                                                <button
                                                                    onClick={() => toggleApplicationExpanded(application.id)}
                                                                    className="ml-2 text-blue-600 hover:text-blue-800"
                                                                >
                                                                    {isExpanded ? 'Show less' : 'Show more'}
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {/* Cover Letter (if expanded) */}
                                                    {isExpanded && application.cover_letter && (
                                                        <div>
                                                            <div className="text-sm text-gray-500 mb-1">Cover Letter:</div>
                                                            <div className="text-sm bg-gray-50 p-3 rounded">
                                                                {application.cover_letter}
                                                            </div>
                                                        </div>
                                                    )}

                                                    {/* Portfolio Links (if expanded) */}
                                                    {isExpanded && application.portfolio_links && application.portfolio_links.length > 0 && (
                                                        <div>
                                                            <div className="text-sm text-gray-500 mb-1">Portfolio:</div>
                                                            <div className="space-y-1">
                                                                {application.portfolio_links.map((link, index) => (
                                                                    <a
                                                                        key={index}
                                                                        href={link}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="text-sm text-blue-600 hover:text-blue-800 block"
                                                                    >
                                                                        {link}
                                                                    </a>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                );
                            })}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Action Dialog */}
            <Dialog open={showActionDialog} onOpenChange={setShowActionDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            {actionType === 'accept' && <CheckCircle className="h-5 w-5 text-green-500" />}
                            {actionType === 'reject' && <XCircle className="h-5 w-5 text-red-500" />}
                            {actionType === 'review' && <Eye className="h-5 w-5 text-blue-500" />}
                            {getActionDialogTitle()}
                        </DialogTitle>
                        <DialogDescription>
                            {getActionDialogDescription()}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4">
                        <div>
                            <Label htmlFor="feedback">
                                {actionType === 'reject' ? 'Feedback (Optional)' : 'Notes (Optional)'}
                            </Label>
                            <Textarea
                                id="feedback"
                                placeholder={
                                    actionType === 'reject'
                                        ? 'Provide constructive feedback to help the applicant improve...'
                                        : 'Add any notes or comments...'
                                }
                                value={actionFeedback}
                                onChange={(e) => setActionFeedback(e.target.value)}
                                rows={3}
                            />
                        </div>

                        {actionType === 'accept' && (
                            <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                                <div className="flex items-center gap-2 text-green-800">
                                    <AlertTriangle className="h-4 w-4" />
                                    <span className="font-medium">Important</span>
                                </div>
                                <p className="text-sm text-green-700 mt-1">
                                    Accepting this application will assign the job to the applicant and automatically
                                    reject all other pending applications. The applicant will be notified immediately.
                                </p>
                            </div>
                        )}
                    </div>

                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setShowActionDialog(false)}
                            disabled={isUpdating}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={executeAction}
                            disabled={isUpdating}
                            variant="default"
                            className={actionType === 'reject' ? 'bg-red-600 hover:bg-red-700 text-white' : ''}
                        >
                            {isUpdating && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                            {actionType === 'accept' && 'Accept Application'}
                            {actionType === 'reject' && 'Reject Application'}
                            {actionType === 'review' && 'Move to Review'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
};

export default ApplicationWorkflow;