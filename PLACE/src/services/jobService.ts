import { createClient } from "@/utils/supabase/server";
import { AssignJobApiPayload, AssignJobResult } from "@/types";
import { Database } from "@/types/supabase";

export type JobWithDetails = Database["public"]["Tables"]["jobs"]["Row"] & {
  job_skills: {
    skill_id: string;
    skills: {
      name: string;
    };
  }[];
  creator: {
    display_name: string;
    profile_image_url: string | null;
  } | null;
};

export const jobService = {
  assignJob: async (payload: AssignJobApiPayload): Promise<AssignJobResult> => {
    const supabase = createClient();
    const {
      applicationId,
      jobId,
      assignedUserId,
      creatorUserId,
      assignmentNotes,
      deadline,
    } = payload;

    const { data, error } = await supabase.rpc("assign_job_to_connector", {
      p_application_id: applicationId,
      p_job_id: jobId,
      p_assigned_user_id: assignedUserId,
      p_creator_user_id: creatorUserId,
      p_assignment_notes: assignmentNotes,
      p_deadline: new Date(deadline).toISOString(),
    });

    if (error) {
      /* TODO: S28 — replace with structured logger */
      throw new Error(
        error.message || "Failed to assign job due to a database error.",
      );
    }

    return data;
  },

  /**
   * Fetches jobs with optional filtering and joined data (skills, creator)
   * Ref: S16
   */
  getJobs: async (filters: {
    minBudget?: number;
    maxBudget?: number;
    deadline?: string;
    status?: Database["public"]["Enums"]["job_status"];
  }): Promise<JobWithDetails[]> => {
    const supabase = createClient();

    let query = supabase
      .from("jobs")
      .select(`
        *,
        job_skills (
          skill_id,
          skills (
            name
          )
        ),
        creator:users (
          display_name,
          profile_image_url
        )
      `)
      .is("deleted_at", null); // Soft delete filter

    // Apply filters
    if (filters.minBudget) {
      query = query.gte("min_budget", filters.minBudget);
    }
    if (filters.maxBudget) {
      query = query.lte("max_budget", filters.maxBudget);
    }
    if (filters.deadline) {
      query = query.lte("deadline", filters.deadline);
    }
    if (filters.status) {
      query = query.eq("status", filters.status);
    } else {
      // Default to active jobs if no status provided
      query = query.eq("status", "active");
    }

    const { data, error } = await query.order("created_at", { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch jobs: ${error.message}`);
    }

    return (data as any) as JobWithDetails[];
  },

  /**
   * Creates a new job and its associated skill mappings
   * Ref: S16
   */
  createJob: async (
    jobData: Database["public"]["Tables"]["jobs"]["Insert"],
    skills?: string[]
  ): Promise<Database["public"]["Tables"]["jobs"]["Row"]> => {
    const supabase = createClient();

    // 1. Insert the job
    const { data: job, error: jobError } = await supabase
      .from("jobs")
      .insert(jobData)
      .select()
      .single();

    if (jobError) {
      throw new Error(`Failed to create job: ${jobError.message}`);
    }

    // 2. If skills are provided, insert into job_skills junction table
    if (skills && skills.length > 0 && job) {
      const skillMappings = skills.map((skillId) => ({
        job_id: job.id,
        skill_id: skillId,
      }));

      const { error: skillError } = await supabase
        .from("job_skills")
        .insert(skillMappings);

      if (skillError) {
        // Note: In a production environment with transactions, this would rollback.
        // Supabase JS client doesn't support transactions easily without RPC.
        console.error(`Warning: Failed to associate skills: ${skillError.message}`);
      }
    }

    return job;
  },
};
