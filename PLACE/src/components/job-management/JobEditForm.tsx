"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
  AlertTriangle, 
  Save, 
  X, 
  Plus,
  Loader2,
  Calendar,
  DollarSign,
  MapPin,
  FileText,
  Tag
} from 'lucide-react';
import { format } from 'date-fns';
import { 
  JobFormData, 
  Job, 
  EditImpactAssessment 
} from '@/types/job-management';

// Validation schema
const jobEditSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters').max(100, 'Title must be less than 100 characters'),
  description: z.string().min(50, 'Description must be at least 50 characters').max(2000, 'Description must be less than 2000 characters'),
  min_budget: z.number().min(1, 'Minimum budget must be at least $1'),
  max_budget: z.number().min(1, 'Maximum budget must be at least $1'),
  deadline: z.string().min(1, 'Deadline is required'),
  job_length: z.string().optional(),
  requirements: z.string().optional(),
  location: z.string().optional(),
  skills: z.array(z.string()).min(1, 'At least one skill is required').max(10, 'Maximum 10 skills allowed')
}).refine((data) => data.max_budget >= data.min_budget, {
  message: "Maximum budget must be greater than or equal to minimum budget",
  path: ["max_budget"],
});

type JobEditFormData = z.infer<typeof jobEditSchema>;

interface JobEditFormProps {
  jobId: string;
  initialData: Job;
  onSave: (updatedJob: JobFormData) => Promise<void>;
  onCancel: () => void;
  hasActiveApplications: boolean;
  isLoading?: boolean;
  disabled?: boolean;
}

const JobEditForm: React.FC<JobEditFormProps> = ({
  jobId,
  initialData,
  onSave,
  onCancel,
  hasActiveApplications,
  isLoading = false,
  disabled = false
}) => {
  const [showImpactDialog, setShowImpactDialog] = useState(false);
  const [impactAssessment, setImpactAssessment] = useState<EditImpactAssessment[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [newSkill, setNewSkill] = useState('');

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isDirty },
    reset
  } = useForm<JobEditFormData>({
    resolver: zodResolver(jobEditSchema),
    defaultValues: {
      title: initialData.title,
      description: initialData.description,
      min_budget: initialData.min_budget,
      max_budget: initialData.max_budget,
      deadline: initialData.deadline ? format(new Date(initialData.deadline), 'yyyy-MM-dd\'T\'HH:mm') : '',
      job_length: initialData.job_length || '',
      requirements: initialData.requirements || '',
      location: initialData.location || '',
      skills: initialData.skills || []
    }
  });

  const watchedValues = watch();
  const watchedSkills = watch('skills');

  // Track unsaved changes
  useEffect(() => {
    setHasUnsavedChanges(isDirty);
  }, [isDirty]);

  // Assess impact of changes
  const assessEditImpact = useCallback((formData: JobEditFormData): EditImpactAssessment[] => {
    const impacts: EditImpactAssessment[] = [];

    // Check for critical changes
    if (formData.min_budget !== initialData.min_budget || formData.max_budget !== initialData.max_budget) {
      impacts.push({
        field: 'budget',
        impact: 'major',
        affectedUsers: ['applicants'],
        notificationRequired: true,
        message: 'Budget changes may affect applicant interest and proposals'
      });
    }

    if (formData.deadline !== format(new Date(initialData.deadline), 'yyyy-MM-dd\'T\'HH:mm')) {
      const newDeadline = new Date(formData.deadline);
      const oldDeadline = new Date(initialData.deadline);
      const isEarlier = newDeadline < oldDeadline;
      
      impacts.push({
        field: 'deadline',
        impact: isEarlier ? 'critical' : 'major',
        affectedUsers: ['applicants', 'assigned_user'],
        notificationRequired: true,
        message: isEarlier 
          ? 'Moving deadline earlier may not give applicants enough time'
          : 'Extended deadline gives more time for completion'
      });
    }

    if (JSON.stringify(formData.skills.sort()) !== JSON.stringify(initialData.skills.sort())) {
      impacts.push({
        field: 'skills',
        impact: 'major',
        affectedUsers: ['applicants'],
        notificationRequired: true,
        message: 'Skill requirements changes may affect applicant eligibility'
      });
    }

    if (formData.requirements !== (initialData.requirements || '')) {
      impacts.push({
        field: 'requirements',
        impact: 'major',
        affectedUsers: ['applicants', 'assigned_user'],
        notificationRequired: true,
        message: 'Requirement changes may affect project scope and expectations'
      });
    }

    // Minor changes
    if (formData.title !== initialData.title) {
      impacts.push({
        field: 'title',
        impact: 'minor',
        affectedUsers: ['applicants'],
        notificationRequired: false,
        message: 'Title change for clarity'
      });
    }

    if (formData.description !== initialData.description) {
      impacts.push({
        field: 'description',
        impact: 'minor',
        affectedUsers: ['applicants'],
        notificationRequired: false,
        message: 'Description updated for better clarity'
      });
    }

    if (formData.location !== (initialData.location || '')) {
      impacts.push({
        field: 'location',
        impact: 'minor',
        affectedUsers: ['applicants'],
        notificationRequired: false,
        message: 'Location information updated'
      });
    }

    return impacts;
  }, [initialData]);

  const handleFormSubmit = async (formData: JobEditFormData) => {
    if (hasActiveApplications) {
      const impacts = assessEditImpact(formData);
      const hasMajorImpacts = impacts.some(impact => impact.impact === 'major' || impact.impact === 'critical');
      
      if (hasMajorImpacts) {
        setImpactAssessment(impacts);
        setShowImpactDialog(true);
        return;
      }
    }

    await saveChanges(formData);
  };

  const saveChanges = async (formData: JobEditFormData) => {
    try {
      setIsSaving(true);
      await onSave(formData);
      reset(formData); // Reset form with new values to clear dirty state
      setHasUnsavedChanges(false);
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmSave = async () => {
    const formData = watchedValues;
    setShowImpactDialog(false);
    await saveChanges(formData);
  };

  const handleAddSkill = () => {
    if (newSkill.trim() && !watchedSkills.includes(newSkill.trim())) {
      const updatedSkills = [...watchedSkills, newSkill.trim()];
      setValue('skills', updatedSkills, { shouldDirty: true });
      setNewSkill('');
    }
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    const updatedSkills = watchedSkills.filter(skill => skill !== skillToRemove);
    setValue('skills', updatedSkills, { shouldDirty: true });
  };

  const handleCancel = () => {
    if (hasUnsavedChanges) {
      if (window.confirm('You have unsaved changes. Are you sure you want to cancel?')) {
        onCancel();
      }
    } else {
      onCancel();
    }
  };

  // Prevent accidental navigation with unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const jobLengthOptions = [
    { value: 'short', label: 'Short (1-3 days)' },
    { value: 'medium', label: 'Medium (1-2 weeks)' },
    { value: 'long', label: 'Long (2+ weeks)' },
    { value: 'ongoing', label: 'Ongoing' }
  ];

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Edit Job</span>
            {hasUnsavedChanges && (
              <Badge variant="outline" className="text-amber-600 border-amber-300">
                Unsaved Changes
              </Badge>
            )}
          </CardTitle>
          {hasActiveApplications && (
            <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <span className="text-sm text-amber-800">
                This job has active applications. Major changes will notify applicants.
              </span>
            </div>
          )}
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
            {/* Title */}
            <div className="space-y-2">
              <Label htmlFor="title" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Job Title <span className="text-red-500">*</span>
              </Label>
              <Controller
                name="title"
                control={control}
                render={({ field }) => (
                  <Input
                    {...field}
                    id="title"
                    placeholder="Enter job title..."
                    disabled={disabled || isLoading}
                  />
                )}
              />
              {errors.title && (
                <p className="text-sm text-red-600">{errors.title.message}</p>
              )}
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">
                Job Description <span className="text-red-500">*</span>
              </Label>
              <Controller
                name="description"
                control={control}
                render={({ field }) => (
                  <Textarea
                    {...field}
                    id="description"
                    placeholder="Describe the job requirements, deliverables, and expectations..."
                    rows={6}
                    disabled={disabled || isLoading}
                  />
                )}
              />
              {errors.description && (
                <p className="text-sm text-red-600">{errors.description.message}</p>
              )}
            </div>

            {/* Budget */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="min_budget" className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4" />
                  Minimum Budget <span className="text-red-500">*</span>
                </Label>
                <Controller
                  name="min_budget"
                  control={control}
                  render={({ field }) => (
                    <Input
                      {...field}
                      id="min_budget"
                      type="number"
                      min="1"
                      step="0.01"
                      placeholder="0.00"
                      disabled={disabled || isLoading}
                      onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                    />
                  )}
                />
                {errors.min_budget && (
                  <p className="text-sm text-red-600">{errors.min_budget.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="max_budget">
                  Maximum Budget <span className="text-red-500">*</span>
                </Label>
                <Controller
                  name="max_budget"
                  control={control}
                  render={({ field }) => (
                    <Input
                      {...field}
                      id="max_budget"
                      type="number"
                      min="1"
                      step="0.01"
                      placeholder="0.00"
                      disabled={disabled || isLoading}
                      onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                    />
                  )}
                />
                {errors.max_budget && (
                  <p className="text-sm text-red-600">{errors.max_budget.message}</p>
                )}
              </div>
            </div>

            {/* Deadline and Job Length */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="deadline" className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Deadline <span className="text-red-500">*</span>
                </Label>
                <Controller
                  name="deadline"
                  control={control}
                  render={({ field }) => (
                    <Input
                      {...field}
                      id="deadline"
                      type="datetime-local"
                      disabled={disabled || isLoading}
                    />
                  )}
                />
                {errors.deadline && (
                  <p className="text-sm text-red-600">{errors.deadline.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="job_length">Expected Duration</Label>
                <Controller
                  name="job_length"
                  control={control}
                  render={({ field }) => (
                    <Select onValueChange={field.onChange} value={field.value} disabled={disabled || isLoading}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select duration..." />
                      </SelectTrigger>
                      <SelectContent>
                        {jobLengthOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>

            {/* Location */}
            <div className="space-y-2">
              <Label htmlFor="location" className="flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Location
              </Label>
              <Controller
                name="location"
                control={control}
                render={({ field }) => (
                  <Input
                    {...field}
                    id="location"
                    placeholder="Remote, City, or specific location requirements..."
                    disabled={disabled || isLoading}
                  />
                )}
              />
            </div>

            {/* Skills */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Tag className="h-4 w-4" />
                Required Skills <span className="text-red-500">*</span>
              </Label>
              
              {/* Add skill input */}
              <div className="flex gap-2">
                <Input
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  placeholder="Add a skill..."
                  disabled={disabled || isLoading}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSkill();
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleAddSkill}
                  disabled={!newSkill.trim() || disabled || isLoading}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>

              {/* Skills display */}
              <div className="flex flex-wrap gap-2">
                {watchedSkills.map((skill, index) => (
                  <Badge
                    key={index}
                    variant="secondary"
                    className="flex items-center gap-1 px-3 py-1"
                  >
                    {skill}
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      className="ml-1 hover:text-red-600"
                      disabled={disabled || isLoading}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
              
              {errors.skills && (
                <p className="text-sm text-red-600">{errors.skills.message}</p>
              )}
            </div>

            {/* Requirements */}
            <div className="space-y-2">
              <Label htmlFor="requirements">Additional Requirements</Label>
              <Controller
                name="requirements"
                control={control}
                render={({ field }) => (
                  <Textarea
                    {...field}
                    id="requirements"
                    placeholder="Any specific requirements, tools, or qualifications needed..."
                    rows={4}
                    disabled={disabled || isLoading}
                  />
                )}
              />
            </div>

            {/* Form Actions */}
            <div className="flex items-center justify-between pt-6 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={handleCancel}
                disabled={isSaving}
              >
                Cancel
              </Button>
              
              <div className="flex items-center gap-2">
                {hasUnsavedChanges && (
                  <span className="text-sm text-muted-foreground">
                    You have unsaved changes
                  </span>
                )}
                <Button
                  type="submit"
                  disabled={!isDirty || isSaving || disabled || isLoading}
                >
                  {isSaving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                  <Save className="h-4 w-4 mr-2" />
                  Save Changes
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Impact Assessment Dialog */}
      <Dialog open={showImpactDialog} onOpenChange={setShowImpactDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Review Changes Impact
            </DialogTitle>
            <DialogDescription>
              Your changes may affect applicants and the job requirements. Please review the impact assessment below.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 max-h-96 overflow-y-auto">
            {impactAssessment.map((impact, index) => (
              <div
                key={index}
                className={`p-4 rounded-lg border ${
                  impact.impact === 'critical'
                    ? 'bg-red-50 border-red-200'
                    : impact.impact === 'major'
                    ? 'bg-amber-50 border-amber-200'
                    : 'bg-blue-50 border-blue-200'
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Badge
                    variant="outline"
                    className={
                      impact.impact === 'critical'
                        ? 'border-red-300 text-red-700'
                        : impact.impact === 'major'
                        ? 'border-amber-300 text-amber-700'
                        : 'border-blue-300 text-blue-700'
                    }
                  >
                    {impact.impact.toUpperCase()} IMPACT
                  </Badge>
                  <span className="font-medium capitalize">{impact.field}</span>
                </div>
                <p className="text-sm text-muted-foreground mb-2">
                  {impact.message}
                </p>
                <div className="text-xs text-muted-foreground">
                  Affects: {impact.affectedUsers.join(', ')}
                  {impact.notificationRequired && ' • Notifications will be sent'}
                </div>
              </div>
            ))}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowImpactDialog(false)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmSave}
              disabled={isSaving}
            >
              {isSaving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Save Changes Anyway
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default JobEditForm;