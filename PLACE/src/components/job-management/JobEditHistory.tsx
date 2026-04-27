"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
    FileEdit,
    Clock,
    User,
    DollarSign,
    Calendar,
    MapPin,
    Tag,
    FileText,
    Loader2
} from 'lucide-react';
import { format } from 'date-fns';
import type { JobEditHistory } from '@/types/job-management';

interface JobEditHistoryProps {
    editHistory: JobEditHistory[];
    isLoading?: boolean;
    className?: string;
}

const JobEditHistory: React.FC<JobEditHistoryProps> = ({
    editHistory,
    isLoading = false,
    className = ""
}) => {
    const getFieldIcon = (fieldName: string) => {
        const iconMap: Record<string, React.ReactNode> = {
            title: <FileText className="h-4 w-4" />,
            description: <FileEdit className="h-4 w-4" />,
            min_budget: <DollarSign className="h-4 w-4" />,
            max_budget: <DollarSign className="h-4 w-4" />,
            deadline: <Calendar className="h-4 w-4" />,
            location: <MapPin className="h-4 w-4" />,
            skills: <Tag className="h-4 w-4" />,
            requirements: <FileText className="h-4 w-4" />,
            job_length: <Clock className="h-4 w-4" />
        };

        return iconMap[fieldName] || <FileEdit className="h-4 w-4" />;
    };

    const getFieldLabel = (fieldName: string) => {
        const labelMap: Record<string, string> = {
            title: 'Title',
            description: 'Description',
            min_budget: 'Minimum Budget',
            max_budget: 'Maximum Budget',
            deadline: 'Deadline',
            location: 'Location',
            skills: 'Skills',
            requirements: 'Requirements',
            job_length: 'Job Length'
        };

        return labelMap[fieldName] || fieldName.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
    };

    const formatValue = (fieldName: string, value: string | null) => {
        if (!value) return 'Not set';

        switch (fieldName) {
            case 'min_budget':
            case 'max_budget':
                return `$${parseFloat(value).toFixed(2)}`;

            case 'deadline':
                try {
                    return format(new Date(value), 'MMM d, yyyy h:mm a');
                } catch {
                    return value;
                }

            case 'skills':
                return value.split(',').join(', ');

            case 'description':
            case 'requirements':
                return value.length > 100 ? `${value.substring(0, 100)}...` : value;

            default:
                return value;
        }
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

    const getChangeType = (oldValue: string | null | undefined, newValue: string | null | undefined) => {
        if (!oldValue && newValue) return 'added';
        if (oldValue && !newValue) return 'removed';
        return 'modified';
    };

    const getChangeTypeColor = (changeType: string) => {
        switch (changeType) {
            case 'added':
                return 'border-green-200 text-green-700 bg-green-50';
            case 'removed':
                return 'border-red-200 text-red-700 bg-red-50';
            case 'modified':
                return 'border-blue-200 text-blue-700 bg-blue-50';
            default:
                return 'border-gray-200 text-gray-700 bg-gray-50';
        }
    };

    if (isLoading) {
        return (
            <Card className={className}>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Edit History
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="flex items-start gap-4 animate-pulse">
                                <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                                <div className="flex-1 space-y-2">
                                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                                    <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                                </div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        );
    }

    if (editHistory.length === 0) {
        return (
            <Card className={className}>
                <CardHeader>
                    <CardTitle>Edit History</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-8 text-muted-foreground">
                        <FileEdit className="h-8 w-8 mx-auto mb-2 opacity-50" />
                        <p>No edits recorded yet</p>
                        <p className="text-sm">Changes to this job will appear here</p>
                    </div>
                </CardContent>
            </Card>
        );
    }

    // Group edits by date for better organization
    const groupedEdits = editHistory.reduce((groups, edit) => {
        const date = format(new Date(edit.created_at), 'yyyy-MM-dd');
        if (!groups[date]) {
            groups[date] = [];
        }
        groups[date].push(edit);
        return groups;
    }, {} as Record<string, JobEditHistory[]>);

    return (
        <Card className={className}>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <FileEdit className="h-5 w-5" />
                    Edit History
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="space-y-6">
                    {Object.entries(groupedEdits).map(([date, edits]) => (
                        <div key={date}>
                            {/* Date header */}
                            <div className="flex items-center gap-2 mb-4">
                                <div className="h-px bg-gray-200 flex-1"></div>
                                <span className="text-sm font-medium text-muted-foreground px-3">
                                    {format(new Date(date), 'MMMM d, yyyy')}
                                </span>
                                <div className="h-px bg-gray-200 flex-1"></div>
                            </div>

                            {/* Edits for this date */}
                            <div className="space-y-4">
                                {edits.map((edit, index) => {
                                    const changeType = getChangeType(edit.old_value, edit.new_value);

                                    return (
                                        <div key={edit.id} className="relative">
                                            {/* Timeline line */}
                                            {index < edits.length - 1 && (
                                                <div className="absolute left-4 top-8 w-0.5 h-16 bg-gray-200"></div>
                                            )}

                                            <div className="flex items-start gap-4">
                                                {/* Field icon */}
                                                <div className="flex items-center justify-center w-8 h-8 rounded-full border-2 border-gray-200 bg-white">
                                                    {getFieldIcon(edit.field_name || 'unknown')}
                                                </div>

                                                {/* Content */}
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <span className="font-medium text-sm">
                                                            {getFieldLabel(edit.field_name || 'unknown')}
                                                        </span>
                                                        <Badge
                                                            variant="outline"
                                                            className={`text-xs ${getChangeTypeColor(changeType)}`}
                                                        >
                                                            {changeType}
                                                        </Badge>
                                                    </div>

                                                    {/* Change details */}
                                                    <div className="space-y-2 text-sm">
                                                        {edit.old_value && (
                                                            <div className="p-2 bg-red-50 border border-red-200 rounded">
                                                                <span className="text-red-600 font-medium">Before: </span>
                                                                <span className="text-red-800">
                                                                    {formatValue(edit.field_name || 'unknown', edit.old_value)}
                                                                </span>
                                                            </div>
                                                        )}

                                                        {edit.new_value && (
                                                            <div className="p-2 bg-green-50 border border-green-200 rounded">
                                                                <span className="text-green-600 font-medium">After: </span>
                                                                <span className="text-green-800">
                                                                    {formatValue(edit.field_name || 'unknown', edit.new_value)}
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Editor and timestamp */}
                                                    <div className="flex items-center gap-2 mt-3 text-xs text-muted-foreground">
                                                        {edit.edited_by_name && (
                                                            <>
                                                                <Avatar className="h-4 w-4">
                                                                    <AvatarFallback className="text-xs">
                                                                        {edit.edited_by_name.charAt(0).toUpperCase()}
                                                                    </AvatarFallback>
                                                                </Avatar>
                                                                <span>Edited by {edit.edited_by_name}</span>
                                                                <span>•</span>
                                                            </>
                                                        )}
                                                        <span>{formatTimeAgo(edit.created_at)}</span>
                                                        <span>•</span>
                                                        <span>{format(new Date(edit.created_at), 'h:mm a')}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
};

export default JobEditHistory;