"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/utils/supabase-client";
import JobForm from "@/components/Job/JobForm";
import Sidebar from "@/components/dashboard/Sidebar";
import { Loader2 } from "lucide-react";

interface Skill {
  id: string;
  name: string;
}

export default function CreateJobPage() {
  const { user, loading: authLoading } = useAuth();
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const router = useRouter();

  useEffect(() => {

    if (authLoading) return;
    if (!user) {
      setError("You must be logged in to post a job. Please log in and try again.");
      setLoading(false);
      // Consider redirecting or showing a login prompt
      // router.push('/login'); 
      return;
    }
    if (!user.role) {
      setError("User role not loaded. Please refresh or try again.");
      setLoading(false);
      return;
    }
    if (user.role !== "creator") {
      setError("Only creators can post jobs.");
      setLoading(false);
      return;
    }
    const fetchSkills = async () => {
      try {
        setLoading(true);
        const { data, error: skillsError } = await supabase
          .from("skills")
          .select("id, name")
          .order("name", { ascending: true });
        if (skillsError) {
          throw skillsError;
        }
        setSkills(data || []);
      } catch (e: any) {
        /* TODO: S28 — replace with structured logger */
        setError("Failed to fetch skills. Please try again later.");
      } finally {
        setLoading(false);
      }
    };
    fetchSkills();
  }, [user, authLoading, router]);

  // Loading state
  if (authLoading || loading) {
    return (
      <div className="flex min-h-screen bg-black text-white">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-purple-500" />
            <p>Loading job creation form...</p>
          </div>
        </div>
      </div>
    );
  }
  
  // Error state
  if (error) {
    return (
      <div className="flex min-h-screen bg-black text-white">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="bg-neutral-900 p-8 rounded-xl shadow-xl border border-neutral-700 max-w-2xl w-full">
            <h2 className="text-2xl font-semibold mb-4 text-red-400">Error</h2>
            <p className="mb-6">{error}</p>
            <button 
              onClick={() => router.push('/')} 
              className="bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2 px-6 rounded-lg transition-colors duration-150"
            >
              Go to Homepage
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Main content
  return (
    <div className="flex min-h-screen bg-black text-white">
      <Sidebar />
      <main className="flex-1 overflow-y-auto p-6 lg:p-10">
        <div className="max-w-4xl mx-auto">
          <div className="bg-neutral-900 rounded-xl shadow-xl border border-neutral-700 p-8">
            <h1 className="text-3xl font-bold mb-8 text-white">Post a New Job</h1>
            <JobForm skills={skills} user={user} />
          </div>
        </div>
      </main>
    </div>
  );
} 