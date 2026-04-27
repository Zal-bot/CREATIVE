import React, { useState } from "react";
import { Button } from "../ui/button";
import { supabase } from "@/utils/supabase-client";

interface Skill {
  id: string;
  name: string;
}

interface JobFormProps {
  skills: Skill[];
  user: any;
}

const initialState = {
  title: "",
  description: "",
  min_budget: "",
  max_budget: "",
  deadline: "",
  skills: [] as Skill[],
  category: "",
};

// JobForm.tsx
// Modular job creation form for marketplace MVP.
// Usage: Used in job creation page. Handles all field validation, auto-suggest for skills, and submission to backend.
// Props:
//   skills: Array<{ id: string, name: string }> - list of available skills for auto-suggestion
//   user: User object (must have id and role)
//
// Only users with role 'creator' can submit. On submit, calls /api/create-job and provides real-time feedback.

export default function JobForm({ skills: availableSkills, user }: JobFormProps) {
  const [form, setForm] = useState(initialState);
  const [errors, setErrors] = useState<any>({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [fail, setFail] = useState("");
  const [skillInput, setSkillInput] = useState("");
  const [suggestedSkills, setSuggestedSkills] = useState<Skill[]>([]);

  // Auto-suggest logic
  const handleSkillInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSkillInput(value);
    if (value.length > 0) {
      setSuggestedSkills(
        availableSkills.filter((s) =>
          s.name.toLowerCase().includes(value.toLowerCase()) &&
          !form.skills.some((sk) => sk.id === s.id)
        )
      );
    } else {
      setSuggestedSkills([]);
    }
  };

  const addSkill = (skill: Skill) => {
    setForm(prevForm => ({
      ...prevForm,
      skills: [...prevForm.skills, skill]
    }));
    setSkillInput("");
    setSuggestedSkills([]);
  };

  const removeSkill = (id: string) => {
    setForm({ ...form, skills: form.skills.filter((s) => s.id !== id) });
  };

  // Validation
  const validate = () => {
    const errs: any = {};
    if (!form.title.trim()) errs.title = "Title is required.";
    if (!form.description.trim()) errs.description = "Description is required.";
    if (!form.min_budget || isNaN(Number(form.min_budget)) || Number(form.min_budget) < 0)
      errs.min_budget = "Enter a valid minimum budget.";
    if (!form.max_budget || isNaN(Number(form.max_budget)) || Number(form.max_budget) < Number(form.min_budget))
      errs.max_budget = "Max budget must be greater than or equal to min budget.";
    if (!form.deadline) errs.deadline = "Deadline is required.";
    if (form.skills.length === 0) errs.skills = "At least one skill is required.";
    if (!form.category) errs.category = "Category is required.";
    return errs;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // --- Skill Input Logic Enhancements ---
  // Add skill on Enter or blur, allow free-text, auto-select if only one match
  const handleInputConfirm = () => {
    const value = skillInput.trim();
    if (!value) return;
    // Prevent duplicates
    if (form.skills.some(sk => sk.name.toLowerCase() === value.toLowerCase())) {
      setSkillInput("");
      setSuggestedSkills([]);
      return;
    }
    // Add skill to state
    setForm(prevForm => {
      const updatedSkills = [
        ...prevForm.skills,
        { id: `free-${Date.now()}`, name: value },
      ];
      /* TODO: S28 — replace with structured logger */ // Debugging log
      return { ...prevForm, skills: updatedSkills };
    });
    setSkillInput("");
    setSuggestedSkills([]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccess("");
    setFail("");
    const errs = validate();
    /* TODO: S28 — replace with structured logger */
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setSubmitting(true);
    try {
      // Get access token
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session?.access_token) {
        setFail("Authentication error. Please log in again.");
        setSubmitting(false);
        return;
      }
      // Prepare payload
      const payload = {
        title: form.title,
        description: form.description,
        min_budget: Number(form.min_budget),
        max_budget: Number(form.max_budget),
        deadline: form.deadline,
        skills: form.skills.map((s) => s.id.startsWith('free-') ? s.name : s.id),
        category: form.category,
      };
      // Call the create-job Edge Function using the Supabase client
      const { data: result, error: invokeError } = await supabase.functions.invoke('create-job', {
        body: payload
      });

      if (invokeError || !result || result.error) {
        setFail(invokeError?.message || result?.error || "Failed to create job.");
        setSubmitting(false);
        return;
      }
      setSuccess("Job created successfully!");
      setForm(initialState);
    } catch (err: any) {
      setFail(err.message || "Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (user.role !== "creator") {
    return <div className="text-red-400 p-4 bg-neutral-800 rounded-lg">Only creators can post jobs.</div>;
  }

  return (
    <form className="space-y-8" onSubmit={handleSubmit}>
      <div>
        <label htmlFor="title" className="block text-sm font-medium text-gray-300 mb-1">Title</label>
        <input
          type="text"
          name="title"
          id="title"
          className="w-full bg-neutral-800 text-white placeholder-neutral-500 border border-neutral-600 rounded-lg px-3 py-2 focus:ring-1 focus:ring-purple-500 focus:border-purple-500 disabled:opacity-70 disabled:cursor-not-allowed"
          value={form.title}
          onChange={handleChange}
          disabled={submitting}
          placeholder="e.g., Video Editor for YouTube Channel"
        />
        {errors.title && <div className="text-red-400 text-xs mt-1">{errors.title}</div>}
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-gray-300 mb-1">Description</label>
        <textarea
          name="description"
          id="description"
          rows={4}
          className="w-full bg-neutral-800 text-white placeholder-neutral-500 border border-neutral-600 rounded-lg px-3 py-2 focus:ring-1 focus:ring-purple-500 focus:border-purple-500 disabled:opacity-70 disabled:cursor-not-allowed"
          value={form.description}
          onChange={handleChange}
          disabled={submitting}
          placeholder="Provide a detailed description of the job, responsibilities, and expected outcomes..."
        />
        {errors.description && <div className="text-red-400 text-xs mt-1">{errors.description}</div>}
      </div>

      <div>
        <label htmlFor="category" className="block text-sm font-medium text-gray-300 mb-1">Category</label>
        <select
          name="category"
          id="category"
          className="w-full bg-neutral-800 text-white border-neutral-600 rounded-lg px-3 py-2 focus:ring-1 focus:ring-purple-500 focus:border-purple-500 disabled:opacity-70 disabled:cursor-not-allowed appearance-none"
          value={form.category}
          onChange={handleChange}
          disabled={submitting}
        >
          <option value="" disabled className="text-neutral-500 bg-neutral-800">Select video length</option>
          <option value="shortform" className="bg-neutral-800 text-white">Shortform (less than 10 minutes)</option>
          <option value="mediumform" className="bg-neutral-800 text-white">Mediumform (10-30 minutes)</option>
          <option value="longform" className="bg-neutral-800 text-white">Longform (more than 30 minutes)</option>
        </select>
        {errors.category && <div className="text-red-400 text-xs mt-1">{errors.category}</div>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label htmlFor="min_budget" className="block text-sm font-medium text-gray-300 mb-1">Minimum Budget ($)</label>
          <input
            type="number"
            name="min_budget"
            id="min_budget"
            className="w-full bg-neutral-800 text-white placeholder-neutral-500 border border-neutral-600 rounded-lg px-3 py-2 focus:ring-1 focus:ring-purple-500 focus:border-purple-500 disabled:opacity-70 disabled:cursor-not-allowed"
            value={form.min_budget}
            onChange={handleChange}
            disabled={submitting}
            placeholder="e.g., 500"
            min="0"
          />
          {errors.min_budget && <div className="text-red-400 text-xs mt-1">{errors.min_budget}</div>}
        </div>
        <div>
          <label htmlFor="max_budget" className="block text-sm font-medium text-gray-300 mb-1">Maximum Budget ($)</label>
          <input
            type="number"
            name="max_budget"
            id="max_budget"
            className="w-full bg-neutral-800 text-white placeholder-neutral-500 border border-neutral-600 rounded-lg px-3 py-2 focus:ring-1 focus:ring-purple-500 focus:border-purple-500 disabled:opacity-70 disabled:cursor-not-allowed"
            value={form.max_budget}
            onChange={handleChange}
            disabled={submitting}
            placeholder="e.g., 2000"
            min="0"
          />
          {errors.max_budget && <div className="text-red-400 text-xs mt-1">{errors.max_budget}</div>}
        </div>
      </div>

      <div>
        <label htmlFor="deadline" className="block text-sm font-medium text-gray-300 mb-1">Deadline</label>
        <input
          type="date"
          name="deadline"
          id="deadline"
          className="w-full bg-neutral-800 text-white placeholder-neutral-500 border border-neutral-600 rounded-lg px-3 py-2 focus:ring-1 focus:ring-purple-500 focus:border-purple-500 disabled:opacity-70 disabled:cursor-not-allowed appearance-none"
          value={form.deadline}
          onChange={handleChange}
          disabled={submitting}
          min={new Date().toISOString().split("T")[0]} // Prevent past dates
        />
        {errors.deadline && <div className="text-red-400 text-xs mt-1">{errors.deadline}</div>}
      </div>

      <div>
        <label htmlFor="skills-input" className="block text-sm font-medium text-gray-300 mb-1">Required Skills</label>
        <div className="relative">
          <input
            type="text"
            id="skills-input"
            className="w-full bg-neutral-800 text-white placeholder-neutral-500 border border-neutral-600 rounded-lg px-3 py-2 focus:ring-1 focus:ring-purple-500 focus:border-purple-500 disabled:opacity-70 disabled:cursor-not-allowed"
            placeholder="Type a skill and press Enter or select from list"
            value={skillInput}
            onChange={handleSkillInput}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleInputConfirm())}
            onBlur={() => setTimeout(handleInputConfirm, 200)} // Increased timeout slightly
            disabled={submitting}
          />
          {suggestedSkills.length > 0 && (
            <ul className="absolute z-10 w-full bg-neutral-700 border border-neutral-600 rounded-md shadow-lg mt-1 max-h-60 overflow-auto">
              {suggestedSkills.map((skill) => (
                <li
                  key={skill.id}
                  className="px-3 py-2 cursor-pointer hover:bg-purple-600 text-gray-200 hover:text-white"
                  onClick={() => addSkill(skill)}
                >
                  {skill.name}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {form.skills.map((skill) => (
            <span key={skill.id} className="inline-flex items-center px-3 py-1 bg-purple-600 text-white text-xs font-semibold rounded-full">
              {skill.name}
              <button
                type="button"
                className="ml-1.5 text-purple-200 hover:text-white focus:outline-none text-lg leading-none disabled:opacity-70 disabled:cursor-not-allowed"
                onClick={() => removeSkill(skill.id)}
                disabled={submitting}
                aria-label={`Remove ${skill.name}`}
              >
                &times;
              </button>
            </span>
          ))}
        </div>
        {errors.skills && <div className="text-red-400 text-xs mt-1">{errors.skills}</div>}
      </div>

      {fail && <div className="my-4 text-red-400 p-3 bg-red-900/30 rounded-lg text-sm">Error: {fail}</div>}
      {success && <div className="my-4 text-green-400 p-3 bg-green-900/30 rounded-lg text-sm">{success}</div>}

      <Button 
        type="submit" 
        disabled={submitting || !user || user.role !== 'creator'} // Also disable if user conditions not met
        className="w-full bg-gradient-to-r from-purple-600 to-pink-500 text-white font-semibold py-3 rounded-lg shadow hover:scale-105 transition-transform duration-150 disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {submitting ? "Submitting..." : "Post Job"}
      </Button>
    </form>
  );
} 