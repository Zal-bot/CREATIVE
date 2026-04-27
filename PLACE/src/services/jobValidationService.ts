// Job Validation Service
// Provides real-time validation for job editing with detailed feedback

import { SupabaseClient } from '@supabase/supabase-js';
import { Database } from '@/types/supabase';
import { JobFormData } from '@/types/job-management';

export interface ValidationResult {
  isValid: boolean;
  field: string;
  message: string;
  severity: 'error' | 'warning' | 'info';
}

export interface ValidationSummary {
  isValid: boolean;
  errors: ValidationResult[];
  warnings: ValidationResult[];
  suggestions: ValidationResult[];
}

export class JobValidationService {
  private supabase: SupabaseClient<Database>;

  constructor(supabaseClient: SupabaseClient<Database>) {
    this.supabase = supabaseClient;
  }

  /**
   * Validate job form data in real-time
   */
  async validateJobData(data: Partial<JobFormData>, jobId?: string): Promise<ValidationSummary> {
    const errors: ValidationResult[] = [];
    const warnings: ValidationResult[] = [];
    const suggestions: ValidationResult[] = [];

    // Title validation
    if (data.title !== undefined) {
      const titleResults = this.validateTitle(data.title);
      errors.push(...titleResults.errors);
      warnings.push(...titleResults.warnings);
      suggestions.push(...titleResults.suggestions);
    }

    // Description validation
    if (data.description !== undefined) {
      const descResults = this.validateDescription(data.description);
      errors.push(...descResults.errors);
      warnings.push(...descResults.warnings);
      suggestions.push(...descResults.suggestions);
    }

    // Budget validation
    if (data.min_budget !== undefined || data.max_budget !== undefined) {
      const budgetResults = this.validateBudget(data.min_budget, data.max_budget);
      errors.push(...budgetResults.errors);
      warnings.push(...budgetResults.warnings);
      suggestions.push(...budgetResults.suggestions);
    }

    // Deadline validation
    if (data.deadline !== undefined) {
      const deadlineResults = this.validateDeadline(data.deadline);
      errors.push(...deadlineResults.errors);
      warnings.push(...deadlineResults.warnings);
      suggestions.push(...deadlineResults.suggestions);
    }

    // Skills validation
    if (data.skills !== undefined) {
      const skillsResults = await this.validateSkills(data.skills);
      errors.push(...skillsResults.errors);
      warnings.push(...skillsResults.warnings);
      suggestions.push(...skillsResults.suggestions);
    }

    // Requirements validation
    if (data.requirements !== undefined) {
      const reqResults = this.validateRequirements(data.requirements);
      errors.push(...reqResults.errors);
      warnings.push(...reqResults.warnings);
      suggestions.push(...reqResults.suggestions);
    }

    // Location validation
    if (data.location !== undefined) {
      const locationResults = this.validateLocation(data.location);
      warnings.push(...locationResults.warnings);
      suggestions.push(...locationResults.suggestions);
    }

    // Cross-field validation
    if (data.min_budget && data.max_budget && data.deadline) {
      const crossResults = this.validateCrossFields(data);
      warnings.push(...crossResults.warnings);
      suggestions.push(...crossResults.suggestions);
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      suggestions
    };
  }

  /**
   * Validate job title
   */
  private validateTitle(title: string): ValidationSummary {
    const errors: ValidationResult[] = [];
    const warnings: ValidationResult[] = [];
    const suggestions: ValidationResult[] = [];

    if (!title || title.trim().length === 0) {
      errors.push({
        isValid: false,
        field: 'title',
        message: 'Job title is required',
        severity: 'error'
      });
    } else if (title.trim().length < 5) {
      errors.push({
        isValid: false,
        field: 'title',
        message: 'Title must be at least 5 characters long',
        severity: 'error'
      });
    } else if (title.length > 100) {
      errors.push({
        isValid: false,
        field: 'title',
        message: 'Title must be less than 100 characters',
        severity: 'error'
      });
    }

    // Warnings and suggestions
    if (title && title.length < 10) {
      warnings.push({
        isValid: true,
        field: 'title',
        message: 'Consider a more descriptive title (10+ characters)',
        severity: 'warning'
      });
    }

    if (title && !title.match(/[A-Z]/)) {
      suggestions.push({
        isValid: true,
        field: 'title',
        message: 'Consider capitalizing important words for better visibility',
        severity: 'info'
      });
    }

    if (title && title.toLowerCase().includes('urgent')) {
      suggestions.push({
        isValid: true,
        field: 'title',
        message: 'Consider specifying the actual deadline instead of "urgent"',
        severity: 'info'
      });
    }

    return { isValid: errors.length === 0, errors, warnings, suggestions };
  }

  /**
   * Validate job description
   */
  private validateDescription(description: string): ValidationSummary {
    const errors: ValidationResult[] = [];
    const warnings: ValidationResult[] = [];
    const suggestions: ValidationResult[] = [];

    if (!description || description.trim().length === 0) {
      errors.push({
        isValid: false,
        field: 'description',
        message: 'Job description is required',
        severity: 'error'
      });
    } else if (description.trim().length < 50) {
      errors.push({
        isValid: false,
        field: 'description',
        message: 'Description must be at least 50 characters long',
        severity: 'error'
      });
    } else if (description.length > 2000) {
      errors.push({
        isValid: false,
        field: 'description',
        message: 'Description must be less than 2000 characters',
        severity: 'error'
      });
    }

    // Quality checks
    if (description && description.length < 100) {
      warnings.push({
        isValid: true,
        field: 'description',
        message: 'Consider adding more details to attract better applicants',
        severity: 'warning'
      });
    }

    if (description && !description.includes('.')) {
      suggestions.push({
        isValid: true,
        field: 'description',
        message: 'Consider breaking description into sentences for better readability',
        severity: 'info'
      });
    }

    // Check for common missing elements
    const hasDeliverables = /deliverable|outcome|result|output/i.test(description);
    const hasTimeline = /timeline|schedule|deadline|duration/i.test(description);
    const hasRequirements = /require|need|must|should/i.test(description);

    if (!hasDeliverables) {
      suggestions.push({
        isValid: true,
        field: 'description',
        message: 'Consider mentioning expected deliverables or outcomes',
        severity: 'info'
      });
    }

    if (!hasTimeline) {
      suggestions.push({
        isValid: true,
        field: 'description',
        message: 'Consider mentioning timeline or milestones',
        severity: 'info'
      });
    }

    if (!hasRequirements) {
      suggestions.push({
        isValid: true,
        field: 'description',
        message: 'Consider specifying key requirements or qualifications',
        severity: 'info'
      });
    }

    return { isValid: errors.length === 0, errors, warnings, suggestions };
  }

  /**
   * Validate budget range
   */
  private validateBudget(minBudget?: number, maxBudget?: number): ValidationSummary {
    const errors: ValidationResult[] = [];
    const warnings: ValidationResult[] = [];
    const suggestions: ValidationResult[] = [];

    if (minBudget !== undefined && minBudget <= 0) {
      errors.push({
        isValid: false,
        field: 'min_budget',
        message: 'Minimum budget must be greater than $0',
        severity: 'error'
      });
    }

    if (maxBudget !== undefined && maxBudget <= 0) {
      errors.push({
        isValid: false,
        field: 'max_budget',
        message: 'Maximum budget must be greater than $0',
        severity: 'error'
      });
    }

    if (minBudget && maxBudget && maxBudget < minBudget) {
      errors.push({
        isValid: false,
        field: 'max_budget',
        message: 'Maximum budget must be greater than or equal to minimum budget',
        severity: 'error'
      });
    }

    // Budget range analysis
    if (minBudget && maxBudget) {
      const range = maxBudget - minBudget;
      const rangePercentage = (range / minBudget) * 100;

      if (rangePercentage > 100) {
        warnings.push({
          isValid: true,
          field: 'budget',
          message: 'Large budget range may indicate unclear project scope',
          severity: 'warning'
        });
      }

      if (range < 50 && minBudget > 500) {
        suggestions.push({
          isValid: true,
          field: 'budget',
          message: 'Consider a wider budget range to attract more applicants',
          severity: 'info'
        });
      }
    }

    // Market rate suggestions
    if (minBudget && minBudget < 25) {
      warnings.push({
        isValid: true,
        field: 'min_budget',
        message: 'Budget may be below market rates for quality work',
        severity: 'warning'
      });
    }

    return { isValid: errors.length === 0, errors, warnings, suggestions };
  }

  /**
   * Validate deadline
   */
  private validateDeadline(deadline: string): ValidationSummary {
    const errors: ValidationResult[] = [];
    const warnings: ValidationResult[] = [];
    const suggestions: ValidationResult[] = [];

    if (!deadline) {
      errors.push({
        isValid: false,
        field: 'deadline',
        message: 'Deadline is required',
        severity: 'error'
      });
      return { isValid: false, errors, warnings, suggestions };
    }

    const deadlineDate = new Date(deadline);
    const now = new Date();
    const timeDiff = deadlineDate.getTime() - now.getTime();
    const daysDiff = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));

    if (deadlineDate <= now) {
      errors.push({
        isValid: false,
        field: 'deadline',
        message: 'Deadline must be in the future',
        severity: 'error'
      });
    } else if (daysDiff < 1) {
      warnings.push({
        isValid: true,
        field: 'deadline',
        message: 'Very tight deadline may limit applicant pool',
        severity: 'warning'
      });
    } else if (daysDiff < 3) {
      warnings.push({
        isValid: true,
        field: 'deadline',
        message: 'Short deadline may require higher budget to attract applicants',
        severity: 'warning'
      });
    }

    if (daysDiff > 90) {
      suggestions.push({
        isValid: true,
        field: 'deadline',
        message: 'Long deadline - consider breaking into milestones',
        severity: 'info'
      });
    }

    // Weekend deadline check
    const dayOfWeek = deadlineDate.getDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      suggestions.push({
        isValid: true,
        field: 'deadline',
        message: 'Weekend deadline - consider a weekday for better communication',
        severity: 'info'
      });
    }

    return { isValid: errors.length === 0, errors, warnings, suggestions };
  }

  /**
   * Validate skills
   */
  private async validateSkills(skills: string[]): Promise<ValidationSummary> {
    const errors: ValidationResult[] = [];
    const warnings: ValidationResult[] = [];
    const suggestions: ValidationResult[] = [];

    if (!skills || skills.length === 0) {
      errors.push({
        isValid: false,
        field: 'skills',
        message: 'At least one skill is required',
        severity: 'error'
      });
    } else if (skills.length > 10) {
      errors.push({
        isValid: false,
        field: 'skills',
        message: 'Maximum 10 skills allowed',
        severity: 'error'
      });
    }

    if (skills && skills.length > 7) {
      warnings.push({
        isValid: true,
        field: 'skills',
        message: 'Many skills listed - consider focusing on the most important ones',
        severity: 'warning'
      });
    }

    if (skills && skills.length < 3) {
      suggestions.push({
        isValid: true,
        field: 'skills',
        message: 'Consider adding more relevant skills to attract qualified applicants',
        severity: 'info'
      });
    }

    // Check for duplicate or similar skills
    const duplicates = skills.filter((skill, index) => 
      skills.findIndex(s => s.toLowerCase() === skill.toLowerCase()) !== index
    );

    if (duplicates.length > 0) {
      warnings.push({
        isValid: true,
        field: 'skills',
        message: 'Duplicate skills detected - consider removing duplicates',
        severity: 'warning'
      });
    }

    // Check for overly generic skills
    const genericSkills = ['communication', 'teamwork', 'problem solving', 'creativity'];
    const hasGenericSkills = skills.some(skill => 
      genericSkills.some(generic => skill.toLowerCase().includes(generic))
    );

    if (hasGenericSkills) {
      suggestions.push({
        isValid: true,
        field: 'skills',
        message: 'Consider replacing generic skills with specific technical skills',
        severity: 'info'
      });
    }

    return { isValid: errors.length === 0, errors, warnings, suggestions };
  }

  /**
   * Validate requirements
   */
  private validateRequirements(requirements: string): ValidationSummary {
    const errors: ValidationResult[] = [];
    const warnings: ValidationResult[] = [];
    const suggestions: ValidationResult[] = [];

    if (requirements && requirements.length > 1000) {
      warnings.push({
        isValid: true,
        field: 'requirements',
        message: 'Very detailed requirements - consider summarizing key points',
        severity: 'warning'
      });
    }

    if (requirements && requirements.length < 20) {
      suggestions.push({
        isValid: true,
        field: 'requirements',
        message: 'Consider adding more specific requirements or qualifications',
        severity: 'info'
      });
    }

    // Check for unclear language
    const unclearWords = ['maybe', 'possibly', 'might', 'could be', 'perhaps'];
    const hasUnclearLanguage = unclearWords.some(word => 
      requirements.toLowerCase().includes(word)
    );

    if (hasUnclearLanguage) {
      suggestions.push({
        isValid: true,
        field: 'requirements',
        message: 'Consider using more definitive language in requirements',
        severity: 'info'
      });
    }

    return { isValid: errors.length === 0, errors, warnings, suggestions };
  }

  /**
   * Validate location
   */
  private validateLocation(location: string): ValidationSummary {
    const errors: ValidationResult[] = [];
    const warnings: ValidationResult[] = [];
    const suggestions: ValidationResult[] = [];

    if (location && location.toLowerCase() === 'remote') {
      suggestions.push({
        isValid: true,
        field: 'location',
        message: 'Consider specifying timezone preferences for remote work',
        severity: 'info'
      });
    }

    if (location && location.length > 100) {
      warnings.push({
        isValid: true,
        field: 'location',
        message: 'Location description is quite long - consider summarizing',
        severity: 'warning'
      });
    }

    return { isValid: errors.length === 0, errors, warnings, suggestions };
  }

  /**
   * Cross-field validation
   */
  private validateCrossFields(data: Partial<JobFormData>): ValidationSummary {
    const errors: ValidationResult[] = [];
    const warnings: ValidationResult[] = [];
    const suggestions: ValidationResult[] = [];

    // Budget vs deadline analysis
    if (data.min_budget && data.deadline) {
      const deadline = new Date(data.deadline);
      const now = new Date();
      const daysDiff = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      
      const dailyRate = data.min_budget / Math.max(daysDiff, 1);
      
      if (dailyRate < 50 && daysDiff > 1) {
        warnings.push({
          isValid: true,
          field: 'budget',
          message: 'Low daily rate may not attract experienced professionals',
          severity: 'warning'
        });
      }

      if (dailyRate > 500) {
        suggestions.push({
          isValid: true,
          field: 'budget',
          message: 'High daily rate - ensure project complexity justifies the cost',
          severity: 'info'
        });
      }
    }

    return { isValid: errors.length === 0, errors, warnings, suggestions };
  }

  /**
   * Get validation suggestions based on job performance data
   */
  async getPerformanceBasedSuggestions(data: Partial<JobFormData>): Promise<ValidationResult[]> {
    const suggestions: ValidationResult[] = [];

    try {
      // This would analyze historical job performance data
      // For now, we'll provide some general suggestions based on common patterns

      if (data.skills && data.skills.length > 0) {
        // Check if skills are in high demand
        const popularSkills = ['React', 'Node.js', 'Python', 'TypeScript', 'AWS'];
        const hasPopularSkills = data.skills.some(skill => 
          popularSkills.some(popular => skill.toLowerCase().includes(popular.toLowerCase()))
        );

        if (hasPopularSkills) {
          suggestions.push({
            isValid: true,
            field: 'skills',
            message: 'Popular skills detected - you may receive many applications',
            severity: 'info'
          });
        }
      }

      if (data.min_budget && data.min_budget > 1000) {
        suggestions.push({
          isValid: true,
          field: 'budget',
          message: 'Higher budget jobs typically receive more qualified applicants',
          severity: 'info'
        });
      }

    } catch (error) {
      /* TODO: S28 — replace with structured logger */
    }

    return suggestions;
  }
}

// Export factory function
export const createJobValidationService = (supabaseClient: SupabaseClient<Database>) => {
  return new JobValidationService(supabaseClient);
};