import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2, Send } from 'lucide-react';

// Define the form schema using Zod
const assignJobFormSchema = z.object({
  assignmentNotes: z.string().max(500, 'Notes must be 500 characters or less.').optional(),
  deadline: z.string().refine((date) => !isNaN(new Date(date).getTime()), {
    message: 'Invalid date format.',
  }).refine((date) => new Date(date) > new Date(), {
    message: 'Deadline must be in the future.',
  }),
  termsAccepted: z.boolean().refine((val) => val === true, {
    message: 'You must accept the terms and conditions.',
  }),
});

export type AssignJobFormValues = z.infer<typeof assignJobFormSchema>;

interface AssignJobDialogProps {
  applicationId: string; // Keep for context if needed, but not passed back in onAssignConfirm
  applicantName: string;
  jobTitle: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAssignConfirm: (values: AssignJobFormValues) => Promise<void>; 
}

const AssignJobDialog: React.FC<AssignJobDialogProps> = ({
  applicationId,
  applicantName,
  jobTitle,
  open,
  onOpenChange,
  onAssignConfirm,
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<AssignJobFormValues>({
    resolver: zodResolver(assignJobFormSchema),
    defaultValues: {
      assignmentNotes: '',
      deadline: '',
      termsAccepted: false,
    },
  });

  const onSubmit = async (values: AssignJobFormValues) => {
    setIsSubmitting(true);
    try {
      await onAssignConfirm(values);
      // onOpenChange(false); // Close dialog on success, handled by parent or onAssignConfirm
      // form.reset(); // Reset form on success
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      // Handle error display to user, e.g., a toast notification
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle className="text-xl">Assign Job</DialogTitle>
          <DialogDescription>
            You are about to assign the job "<strong>{jobTitle}</strong>" to <strong>{applicantName}</strong>.
            Please provide assignment details and confirm.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 py-2">
            <FormField
              control={form.control}
              name="assignmentNotes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Assignment Notes (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Include any specific instructions or details for the assignment..."
                      className="resize-none"
                      rows={4}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="deadline"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Project Deadline</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormDescription>
                    Set a clear deadline for project completion.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="termsAccepted"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4 shadow-sm">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>
                      I confirm that I have reviewed the applicant's profile and agree to the platform's terms for job assignment.
                    </FormLabel>
                    <FormDescription>
                      This action will notify the applicant and update the job status.
                    </FormDescription>
                     <FormMessage />
                  </div>
                </FormItem>
              )}
            />
            
            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting} className="min-w-[120px]">
                {isSubmitting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Send className="mr-2 h-4 w-4" />
                )}
                Assign Job
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default AssignJobDialog;
