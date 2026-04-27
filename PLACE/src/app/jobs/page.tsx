"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/utils/supabase-client";
import { Button } from "@/components/ui/button";
import { Search, Filter, Clock, DollarSign, MapPin, Briefcase, Award, CheckCircle } from "lucide-react";
import Sidebar from "@/components/Sidebar/Sidebar";

interface Job {
  id: string;
  title: string;
  description: string;
  min_budget: number;
  max_budget: number;
  deadline: string;
  created_at: string;
  job_skills: { skill_id: string }[];
  category: string;
  location?: string;
  experience_level?: string;
}

export default function JobsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [jobSkills, setJobSkills] = useState<{id: string, name: string}[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [minBudget, setMinBudget] = useState("");
  const [maxBudget, setMaxBudget] = useState("");
  const [deadline, setDeadline] = useState("");
  const [selectedSkill, setSelectedSkill] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [experienceLevel, setExperienceLevel] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  // Redirect if not authenticated or wrong role
  useEffect(() => {
    if (!authLoading && (!user || user.role !== 'connector')) {
      router.push('/dashboard');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    const fetchFilters = async () => {
      try {
        // Fetch all skills
        const { data: skillData, error: skillError } = await supabase
          .from("skills")
          .select("id, name");
          
        if (skillError) throw skillError;
        setJobSkills(skillData || []);
        
        // Fetch all categories (if jobs have category field)
        const { data: categoryData, error: categoryError } = await supabase
          .from("jobs")
          .select("category");
          
        if (categoryError) throw categoryError;
        
        const uniqueCategories = Array.from(
          new Set(
            (categoryData || [])
              .map((j: any) => j.category)
              .filter(Boolean)
          )
        ) as string[];
        
        setCategories(uniqueCategories);
      } catch (err) {
        /* TODO: S28 — replace with structured logger */
        setError("Failed to load filters. Please try again later.");
      }
    };
    
    fetchFilters();
  }, []);

  useEffect(() => {
    const fetchJobs = async () => {
      setLoading(true);
      setError(null);
      let query = supabase
        .from("jobs")
        .select("*, job_skills(skill_id), category")
        .eq("status", "open")
        .order("created_at", { ascending: false });
      // Filtering
      if (minBudget) query = query.gte("min_budget", Number(minBudget));
      if (maxBudget) query = query.lte("max_budget", Number(maxBudget));
      if (deadline) query = query.lte("deadline", deadline);
      if (selectedCategory) query = query.eq("category", selectedCategory);
      const { data, error } = await query;
      if (error) setError(error.message);
      else setJobs(data || []);
      setLoading(false);
    };
    fetchJobs();
  }, [minBudget, maxBudget, deadline, selectedCategory]);

  // Filter jobs based on search and filters
  const filteredJobs = useMemo(() => {
    return jobs.filter(job => {
      const matchesSearch = search === '' || 
        job.title.toLowerCase().includes(search.toLowerCase()) ||
        job.description?.toLowerCase().includes(search.toLowerCase());
      
      const matchesCategory = !selectedCategory || job.category === selectedCategory;
      const matchesBudget = (!minBudget || job.min_budget >= Number(minBudget)) && 
                          (!maxBudget || job.max_budget <= Number(maxBudget));
      const matchesDeadline = !deadline || new Date(job.deadline) <= new Date(deadline);
      const matchesExperience = !experienceLevel || job.experience_level === experienceLevel;
      
      const matchesSkill = !selectedSkill || 
        (job.job_skills && job.job_skills.some((js: { skill_id: string }) => 
          js.skill_id === selectedSkill
        ));
      
      return matchesSearch && matchesCategory && matchesBudget && 
             matchesDeadline && matchesExperience && matchesSkill;
    });
  }, [jobs, search, selectedCategory, minBudget, maxBudget, deadline, experienceLevel, selectedSkill]);

  // Helper to get skill names for a job
  const getJobSkillNames = (job: Job) => {
    if (!job.job_skills || jobSkills.length === 0) return [];
    return job.job_skills
      .map(js => jobSkills.find(s => s.id === js.skill_id)?.name)
      .filter(Boolean) as string[];
  };

  return (
    <div className="flex h-screen bg-gray-900 text-white">
      <Sidebar />
      <main className="flex-1 flex-col overflow-y-auto p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold mb-8 text-white">Browse Available Jobs</h1>
          
          <div className="bg-neutral-900 p-6 rounded-xl shadow-lg border border-neutral-700 mb-8">
            <h2 className="text-xl font-semibold mb-4 text-gray-200">Filter Jobs</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <input
                type="text"
                placeholder="Search by title or description..."
                className="bg-neutral-800 text-white placeholder-neutral-500 border border-neutral-600 rounded-lg px-3 py-2 focus:ring-1 focus:ring-purple-500 focus:border-purple-500 w-full"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              <input
                type="number"
                placeholder="Min Budget (₹)"
                className="bg-neutral-800 text-white placeholder-neutral-500 border border-neutral-600 rounded-lg px-3 py-2 focus:ring-1 focus:ring-purple-500 focus:border-purple-500 w-full"
                value={minBudget}
                onChange={e => setMinBudget(e.target.value)}
              />
              <input
                type="number"
                placeholder="Max Budget (₹)"
                className="bg-neutral-800 text-white placeholder-neutral-500 border border-neutral-600 rounded-lg px-3 py-2 focus:ring-1 focus:ring-purple-500 focus:border-purple-500 w-full"
                value={maxBudget}
                onChange={e => setMaxBudget(e.target.value)}
              />
              <input
                type="date"
                placeholder="Deadline"
                className="bg-neutral-800 text-white placeholder-neutral-500 border border-neutral-600 rounded-lg px-3 py-2 focus:ring-1 focus:ring-purple-500 focus:border-purple-500 w-full"
                value={deadline}
                onChange={e => setDeadline(e.target.value)}
              />
              <select
                className="bg-neutral-800 text-white border border-neutral-600 rounded-lg px-3 py-2 focus:ring-1 focus:ring-purple-500 focus:border-purple-500 w-full"
                value={selectedCategory}
                onChange={e => setSelectedCategory(e.target.value)}
                title="Filter by Category"
              >
                <option value="" className="bg-neutral-800 text-gray-400">All Categories</option>
                {categories.map(cat => (
                  <option key={cat} value={cat} className="bg-neutral-800 text-white">{cat}</option>
                ))}
              </select>
              <select
                className="bg-neutral-800 text-white border border-neutral-600 rounded-lg px-3 py-2 focus:ring-1 focus:ring-purple-500 focus:border-purple-500 w-full"
                value={selectedSkill}
                onChange={e => setSelectedSkill(e.target.value)}
                title="Filter by Skill"
              >
                <option value="" className="bg-neutral-800 text-gray-400">All Skills</option>
                {jobSkills.map(skill => (
                  <option key={skill.id} value={skill.id} className="bg-neutral-800 text-white">{skill.name}</option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center h-64">
              <p className="text-xl text-neutral-400">Loading jobs...</p>
            </div>
          ) : error ? (
            <div className="bg-neutral-900 p-8 rounded-xl shadow-lg border border-neutral-700 text-center">
              <h2 className="text-2xl font-semibold mb-4 text-red-400">Error Loading Jobs</h2>
              <p className="text-neutral-300 mb-6">{error}</p>
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className="bg-neutral-900 p-8 rounded-xl shadow-lg border border-neutral-700 text-center">
              <h2 className="text-xl font-semibold text-neutral-300 mb-2">No Jobs Found</h2>
              <p className="text-neutral-400">No jobs match your current filters. Try adjusting your search.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {filteredJobs.map(job => (
                <div key={job.id} className="bg-neutral-900 p-6 rounded-xl shadow-lg border border-neutral-700 transition-shadow hover:shadow-purple-500/20 flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                  <div className="flex-grow">
                    <Link href={`/jobs/${job.id}`} className="text-2xl font-semibold text-purple-400 hover:text-purple-300 hover:underline block mb-2">{job.title}</Link>
                    <p className="text-neutral-300 mb-3 line-clamp-3 whitespace-pre-wrap">{job.description}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-sm mb-3">
                      <div className="text-neutral-400">Budget: <span className="text-neutral-200 font-medium">₹{job.min_budget} - ₹{job.max_budget}</span></div>
                      {job.deadline && <div className="text-neutral-400">Deadline: <span className="text-neutral-200 font-medium">{new Date(job.deadline).toLocaleDateString()}</span></div>}
                      {job.category && <div className="text-neutral-400">Category: <span className="text-neutral-200 font-medium">{job.category}</span></div>}
                    </div>
                    {getJobSkillNames(job).length > 0 && (
                      <div className="mb-4">
                          <h4 className="text-sm font-semibold text-gray-400 mb-1.5">Skills:</h4>
                          <div className="flex flex-wrap gap-2">
                          {getJobSkillNames(job).map((name: string) => (
                              <span key={name} className="px-3 py-1 bg-purple-600 text-white text-xs font-semibold rounded-full">{name}</span>
                          ))}
                          </div>
                      </div>
                    )}
                  </div>
                  <Link 
                    href={`/jobs/${job.id}`} 
                    className="mt-4 md:mt-0 self-start md:self-center flex-shrink-0 bg-gradient-to-r from-purple-600 to-pink-500 text-white px-6 py-2.5 rounded-lg font-semibold hover:scale-105 transform transition-transform duration-150 ease-in-out shadow-lg text-center"
                  >
                    View Details
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
} 