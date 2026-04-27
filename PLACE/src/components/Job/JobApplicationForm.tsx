"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Loader2, Send } from "lucide-react"
import { toast } from "sonner"

import { useAuth } from "@/hooks/useAuth"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"

// 1. Define your form schema.
const jobApplicationSchema = z.object({
  job_id: z.string().min(1, { message: "Job ID is required." }),
  details: z.string().optional(),
})

// Define the type for our form data
type JobApplicationFormData = z.infer<typeof jobApplicationSchema>

// Define the component props
interface JobApplicationFormProps {
  job_id: string
  onSuccess?: (data: any) => void
  onError?: (error: Error) => void
}

export function JobApplicationForm({ job_id, onSuccess, onError }: JobApplicationFormProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const { session } = useAuth()

  // 2. Define your form.
  const form = useForm<JobApplicationFormData>({
    resolver: zodResolver(jobApplicationSchema),
    defaultValues: {
      job_id: job_id,
      details: "",
    },
  })

  // 3. Define a submit handler.
  async function onSubmit(values: JobApplicationFormData) {
    if (!session) {
      toast.error("Authentication Error", {
        description: "You must be logged in to submit an application.",
      })
      return
    }
    setIsSubmitting(true)

    const functionsUrl = process.env.NEXT_PUBLIC_SUPABASE_FUNCTIONS_URL
    if (!functionsUrl) {
      /* TODO: S28 — replace with structured logger */
      toast.error("Configuration Error", { description: "Unable to submit application. Please contact support." })
      setIsSubmitting(false)
      return
    }

    try {
      const response = await fetch(`${functionsUrl}/submit-application`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          job_id: values.job_id,
          details: values.details,
        }),
      })

      const responseData = await response.json()

      if (!response.ok) {
        throw new Error(responseData.error || responseData.details || "Failed to submit application")
      }
      
      toast.success("Application Submitted!", {
        description: `Your application for job ID ${values.job_id} has been sent.`,
      })
      
      if (onSuccess) {
        onSuccess(responseData)
      }
      
      form.reset({ job_id: values.job_id, details: "" }) // Reset form with current job_id

    } catch (error: any) {
      /* TODO: S28 — replace with structured logger */
      toast.error("Submission Failed", {
        description: error.message || "An unexpected error occurred. Please try again.",
      })
      
      if (onError) {
        onError(error instanceof Error ? error : new Error(String(error)))
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Card className="w-full max-w-lg mx-auto bg-neutral-800 border-neutral-700 shadow-xl">
      <CardHeader>
        <CardTitle className="text-white">Apply for this Job</CardTitle>
        <CardDescription className="text-neutral-400">
          Please provide any additional details for your application below.
        </CardDescription>
      </CardHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="details"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-neutral-300">Your Message / Cover Letter (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Explain why you are a good fit for this role, or include a brief cover letter."
                      className="min-h-[150px] resize-y bg-neutral-700 text-white placeholder-neutral-500 border-neutral-600 focus:ring-1 focus:ring-purple-500 focus:border-purple-500 rounded-md"
                      disabled={isSubmitting}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription className="text-neutral-500 text-xs mt-1">
                    This information will be shared with the job creator.
                  </FormDescription>
                  <FormMessage className="text-red-400 text-xs"/>
                </FormItem>
              )}
            />
          </CardContent>
          <CardFooter className="flex justify-end pt-2 pb-6 px-6">
            <Button 
              type="submit" 
              disabled={isSubmitting || !session}
              className="w-full sm:w-auto bg-gradient-to-r from-purple-600 to-pink-500 text-white font-semibold px-6 py-2.5 rounded-lg hover:opacity-90 transition-opacity shadow-md disabled:from-neutral-600 disabled:to-neutral-600 disabled:text-neutral-400 disabled:cursor-not-allowed disabled:shadow-none disabled:hover:opacity-100"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  Submit Application
                </>
              )}
            </Button>
          </CardFooter>
        </form>
      </Form>
    </Card>
  )
}

// It's good practice for components not to have default exports unless they are pages.
// If you need an example of how to use this component on a page,
// you would import it and use it like so:
//
// import { JobApplicationForm } from "@/components/Job/JobApplicationForm";
//
// export default function SomePage() {
//   const jobIdFromSomewhere = "your-job-id";
//   return (
//     <div>
//       <JobApplicationForm 
//         job_id={jobIdFromSomewhere} 
//         onSuccess={() => /* TODO: S28 — replace with structured logger */}
//         onError={(e) => /* TODO: S28 — replace with structured logger */}
//       />
//     </div>
//   );
// } 