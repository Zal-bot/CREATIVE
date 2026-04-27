"use client";
import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/utils/supabase-client";
import { useAuth } from "@/hooks/useAuth";
import { JobApplicationForm } from "@/components/Job/JobApplicationForm";
import { ApplicationsDashboard } from "@/components/Job/ApplicationsDashboard";
import type { Database } from "@/types/database/database";
import Link from 'next/link';

// Type for a job row from Supabase
// (You may extend this if you want to include related fields)
type Job = Database["public"]["Tables"]["jobs"]["Row"] & {
  // Add any joined fields here if needed
  job_skills?: { skill_id: string }[];
  category?: string;
};

type Skill = { id: string; name: string };

export default function JobDetailsPage() {
  // Extract job id from route params
  const { id } = useParams<{ id: string }>() || {};
  // State for job details
  const [job, setJob] = useState<Job | null>(null);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Get user and loading state from auth
  const { user, loading: authLoading } = useAuth();

  // Fetch job details when id changes
  useEffect(() => {
    const fetchJob = async () => {
      setLoading(true);
      setError(null);
      // Fetch job and its skills from Supabase
      const { data, error } = await supabase
        .from("jobs")
        .select("*, job_skills(skill_id), category")
        .eq("id", id)
        .single();
      if (error || !data) {
        setError(error?.message || "Job not found");
        setLoading(false);
        return;
      }
      setJob(data as Job);
      // Fetch skill names if job_skills exist
      if (data.job_skills && data.job_skills.length > 0) {
        const skillIds = data.job_skills.map((js: any) => js.skill_id);
        const { data: skillData } = await supabase
          .from("skills")
          .select("id, name")
          .in("id", skillIds);
        setSkills(skillData || []);
      } else {
        setSkills([]);
      }
      setLoading(false);
    };
    if (id) fetchJob();
  }, [id]);

  // Show loading indicator if job or auth is loading
  if (loading || authLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-black text-white p-8">
        <p className="text-xl text-neutral-400">Loading job details...</p>
      </div>
    );
  }

  // Show error if job fetch failed
  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-black p-8 text-center">
        <div className="bg-neutral-900 p-8 rounded-xl shadow-xl border border-neutral-700 w-full max-w-md">
          <h2 className="text-2xl font-semibold mb-4 text-red-400">Error Loading Job</h2>
          <p className="text-neutral-300 mb-6">{error}</p>
          <Link 
            href="/jobs"
            className="inline-block bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors duration-150"
          >
            &larr; Back to Jobs
          </Link>
        </div>
      </div>
    );
  }

  // Show not found if no job
  if (!job) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-black p-8 text-center">
        <div className="bg-neutral-900 p-8 rounded-xl shadow-xl border border-neutral-700 w-full max-w-md">
          <h2 className="text-xl font-semibold text-neutral-300 mb-2">Job Not Found</h2>
          <p className="text-neutral-400 mb-6">The job you are looking for does not exist or may have been removed.</p>
          <Link 
            href="/jobs"
            className="inline-block bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors duration-150"
          >
            &larr; Back to Jobs
          </Link>
        </div>
      </div>
    );
  }

  const jobDeadline = job.deadline ? new Date(job.deadline).toLocaleDateString() : 'Not specified';

  return (
    <div className="min-h-screen bg-black text-white py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
            <Link href="/jobs" className="text-purple-400 hover:text-purple-300 hover:underline text-sm">
                &larr; Back to All Jobs
            </Link>
        </div>

        <div className="bg-neutral-900 p-8 rounded-xl shadow-xl border border-neutral-700">
          {/* Job details section */}
          <h1 className="text-3xl font-bold mb-3 text-purple-400">{job.title}</h1>
          <p className="text-neutral-300 whitespace-pre-wrap mb-6">{job.description || 'No description provided.'}</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3 mb-6 text-sm">
            <div>
                <span className="font-semibold text-neutral-400">Budget: </span>
                <span className="text-neutral-200">₹{job.min_budget} - ₹{job.max_budget}</span>
            </div>
            <div>
                <span className="font-semibold text-neutral-400">Deadline: </span>
                <span className="text-neutral-200">{jobDeadline}</span>
            </div>
            {job.category && (
              <div>
                <span className="font-semibold text-neutral-400">Category: </span>
                <span className="text-neutral-200">{job.category}</span>
              </div>
            )}
            {job.status && (
                <div>
                    <span className="font-semibold text-neutral-400">Status: </span>
                    <span className={`font-medium ${job.status === 'open' ? 'text-green-400' : 'text-yellow-400'}`}>{job.status}</span>
                </div>
            )}
          </div>

          {skills.length > 0 && (
            <div className="mb-6">
              <h4 className="text-md font-semibold text-neutral-400 mb-2">Skills Required:</h4>
              <div className="flex flex-wrap gap-2">
                {skills.map((skill) => (
                  <span
                    key={skill.id}
                    className="px-3 py-1 bg-purple-600 text-white text-xs font-semibold rounded-full"
                  >
                    {skill.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Conditional rendering based on user role */}
          <div className="mt-8 pt-6 border-t border-neutral-700">
            {/* If user is a connector, show the job application form */}
            {user?.role === "connector" && job.status === 'open' && (
              <JobApplicationForm job_id={job.id} />
            )}
            {user?.role === "connector" && job.status !== 'open' && (
                <div className="text-center p-4 bg-neutral-800 rounded-lg">
                    <p className="text-yellow-400 font-semibold">This job is no longer accepting applications.</p>
                </div>
            )}
            {/* If user is a creator, show the applications dashboard */}
            {user?.role === "creator" && job.creator_id && job.creator_id === user.id && (
              <ApplicationsDashboard jobId={job.id} /> 
            )}
            {/* If user is not authenticated or has another role, show nothing or a message */}
            {!user && job.status === 'open' && (
              <div className="text-center p-6 bg-neutral-800 rounded-lg">
                <p className="text-neutral-300 mb-4">Please sign in to apply for this job.</p>
                <Link href={`/login?redirect=/jobs/${job.id}`} className="bg-gradient-to-r from-purple-600 to-pink-500 text-white px-6 py-2.5 rounded-lg font-semibold hover:scale-105 transform transition-transform duration-150 ease-in-out shadow-md">
                    Sign In to Apply
                </Link>
              </div>
            )}
             {!user && job.status !== 'open' && (
                 <div className="text-center p-4 bg-neutral-800 rounded-lg">
                    <p className="text-neutral-400">This job is not currently open for applications.</p>
                </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
} 