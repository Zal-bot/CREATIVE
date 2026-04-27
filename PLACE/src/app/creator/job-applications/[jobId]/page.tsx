'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { CreatorAssignmentView } from '@/components/Applications/CreatorAssignmentView';

// Known invalid job IDs that should be handled specially
const INVALID_JOB_IDS = [
  'a5512b8d-c462-4a9b-92c4-50fda678124a',
  // Add any other known invalid IDs here
];

const JobApplicationsPage = () => {
  const params = useParams();
  const router = useRouter();
  const [isValidating, setIsValidating] = useState(true);
  const [isValidJob, setIsValidJob] = useState<boolean | null>(null);
  const jobId = params?.jobId as string;

  const handleBack = () => {
    router.push('/dashboard');
  };

  useEffect(() => {
    if (!jobId) {
      setIsValidJob(false);
      setIsValidating(false);
      return;
    }

    // Check against known invalid job IDs
    if (INVALID_JOB_IDS.includes(jobId)) {
      /* TODO: S28 — replace with structured logger */
      setIsValidJob(false);
      setIsValidating(false);
      return;
    }

    // Additional validation can be added here if needed
    setIsValidJob(true);
    setIsValidating(false);
  }, [jobId]);

  if (isValidating) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-black text-white p-8">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
        <p className="mt-4">Loading job details...</p>
      </div>
    );
  }

  if (!jobId || !isValidJob) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-black text-white p-8 text-center">
        <h1 className="text-2xl font-bold mb-4">Job Not Found</h1>
        <p className="mb-6">The job you're looking for doesn't exist or has been removed.</p>
        <button
          onClick={handleBack}
          className="px-6 py-2 bg-purple-600 hover:bg-purple-700 rounded-md transition-colors"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  return <CreatorAssignmentView jobId={jobId} onBack={handleBack} />;
};

export default JobApplicationsPage;
 