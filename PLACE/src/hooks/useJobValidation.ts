"use client";

import { useState, useEffect, useCallback, useMemo } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { JobFormData } from '@/types/job-management';
import { 
  createJobValidationService, 
  ValidationResult, 
  ValidationSummary 
} from '@/services/jobValidationService';

// Custom debounce function
function debounce<T extends (...args: never[]) => unknown>(
  func: T,
  wait: number
): T & { cancel: () => void } {
  let timeout: NodeJS.Timeout | null = null;
  
  const debounced = ((...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  }) as T & { cancel: () => void };
  
  debounced.cancel = () => {
    if (timeout) {
      clearTimeout(timeout);
      timeout = null;
    }
  };
  
  return debounced;
}

interface UseJobValidationOptions {
  initialData?: Partial<JobFormData>;
  jobId?: string;
  debounceMs?: number;
  enableRealTime?: boolean;
}

interface UseJobValidationReturn {
  validation: ValidationSummary;
  isValidating: boolean;
  validateField: (field: keyof JobFormData, value: unknown) => Promise<void>;
  validateAll: (data: Partial<JobFormData>) => Promise<ValidationSummary>;
  clearValidation: () => void;
  getFieldValidation: (field: keyof JobFormData) => ValidationResult[];
  hasErrors: boolean;
  hasWarnings: boolean;
  errorCount: number;
  warningCount: number;
}

export function useJobValidation({
  initialData = {},
  jobId,
  debounceMs = 500,
  enableRealTime = true
}: UseJobValidationOptions = {}): UseJobValidationReturn {
  const [validation, setValidation] = useState<ValidationSummary>({
    isValid: true,
    errors: [],
    warnings: [],
    suggestions: []
  });
  const [isValidating, setIsValidating] = useState(false);

  const supabase = createClientComponentClient();
  const validationService = createJobValidationService(supabase);

  /**
   * Validate all form data
   */
  const validateAll = useCallback(async (data: Partial<JobFormData>): Promise<ValidationSummary> => {
    setIsValidating(true);
    
    try {
      const result = await validationService.validateJobData(data, jobId);
      
      // Get performance-based suggestions
      const performanceSuggestions = await validationService.getPerformanceBasedSuggestions(data);
      result.suggestions.push(...performanceSuggestions);
      
      setValidation(result);
      return result;
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      const errorResult: ValidationSummary = {
        isValid: false,
        errors: [{
          isValid: false,
          field: 'general',
          message: 'Validation service error',
          severity: 'error'
        }],
        warnings: [],
        suggestions: []
      };
      setValidation(errorResult);
      return errorResult;
    } finally {
      setIsValidating(false);
    }
  }, [validationService, jobId]);

  /**
   * Validate a specific field
   */
  const validateField = useCallback(async (field: keyof JobFormData, value: unknown): Promise<void> => {
    if (!enableRealTime) return;

    setIsValidating(true);
    
    try {
      const fieldData: Partial<JobFormData> = { [field]: value };
      const result = await validationService.validateJobData(fieldData, jobId);
      
      // Update validation state by merging field-specific results
      setValidation(prev => {
        // Remove existing validations for this field
        const filteredErrors = prev.errors.filter(e => e.field !== field);
        const filteredWarnings = prev.warnings.filter(w => w.field !== field);
        const filteredSuggestions = prev.suggestions.filter(s => s.field !== field);
        
        // Add new validations for this field
        const newErrors = [...filteredErrors, ...result.errors];
        const newWarnings = [...filteredWarnings, ...result.warnings];
        const newSuggestions = [...filteredSuggestions, ...result.suggestions];
        
        return {
          isValid: newErrors.length === 0,
          errors: newErrors,
          warnings: newWarnings,
          suggestions: newSuggestions
        };
      });
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
    } finally {
      setIsValidating(false);
    }
  }, [validationService, jobId, enableRealTime]);

  /**
   * Debounced field validation
   */
  const debouncedValidateField = useMemo(
    () => debounce(validateField, debounceMs),
    [validateField, debounceMs]
  );

  /**
   * Clear all validation results
   */
  const clearValidation = useCallback(() => {
    setValidation({
      isValid: true,
      errors: [],
      warnings: [],
      suggestions: []
    });
  }, []);

  /**
   * Get validation results for a specific field
   */
  const getFieldValidation = useCallback((field: keyof JobFormData): ValidationResult[] => {
    return [
      ...validation.errors.filter(e => e.field === field),
      ...validation.warnings.filter(w => w.field === field),
      ...validation.suggestions.filter(s => s.field === field)
    ];
  }, [validation]);

  /**
   * Computed validation state
   */
  const hasErrors = useMemo(() => validation.errors.length > 0, [validation.errors]);
  const hasWarnings = useMemo(() => validation.warnings.length > 0, [validation.warnings]);
  const errorCount = useMemo(() => validation.errors.length, [validation.errors]);
  const warningCount = useMemo(() => validation.warnings.length, [validation.warnings]);

  /**
   * Initial validation
   */
  useEffect(() => {
    if (Object.keys(initialData).length > 0) {
      validateAll(initialData);
    }
  }, []); // Only run on mount

  /**
   * Cleanup debounced function
   */
  useEffect(() => {
    return () => {
      debouncedValidateField.cancel();
    };
  }, [debouncedValidateField]);

  return {
    validation,
    isValidating,
    validateField: debouncedValidateField,
    validateAll,
    clearValidation,
    getFieldValidation,
    hasErrors,
    hasWarnings,
    errorCount,
    warningCount
  };
}

// Hook for validating specific field types
export function useFieldValidation(
  field: keyof JobFormData,
  initialValue?: unknown,
  options: Omit<UseJobValidationOptions, 'initialData'> = {}
) {
  const [value, setValue] = useState(initialValue);
  const [fieldValidation, setFieldValidation] = useState<ValidationResult[]>([]);
  const [isValidating, setIsValidating] = useState(false);

  const supabase = createClientComponentClient();
  const validationService = createJobValidationService(supabase);

  const validateValue = useCallback(async (newValue: unknown) => {
    setIsValidating(true);
    
    try {
      const fieldData: Partial<JobFormData> = { [field]: newValue };
      const result = await validationService.validateJobData(fieldData, options.jobId);
      
      const allValidations = [
        ...result.errors,
        ...result.warnings,
        ...result.suggestions
      ].filter(v => v.field === field);
      
      setFieldValidation(allValidations);
    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      setFieldValidation([{
        isValid: false,
        field,
        message: 'Validation error occurred',
        severity: 'error'
      }]);
    } finally {
      setIsValidating(false);
    }
  }, [field, validationService, options.jobId]);

  const debouncedValidate = useMemo(
    () => debounce(validateValue, options.debounceMs || 500),
    [validateValue, options.debounceMs]
  );

  const updateValue = useCallback((newValue: unknown) => {
    setValue(newValue);
    if (options.enableRealTime !== false) {
      debouncedValidate(newValue);
    }
  }, [debouncedValidate, options.enableRealTime]);

  const hasErrors = useMemo(
    () => fieldValidation.some(v => v.severity === 'error'),
    [fieldValidation]
  );

  const hasWarnings = useMemo(
    () => fieldValidation.some(v => v.severity === 'warning'),
    [fieldValidation]
  );

  const errors = useMemo(
    () => fieldValidation.filter(v => v.severity === 'error'),
    [fieldValidation]
  );

  const warnings = useMemo(
    () => fieldValidation.filter(v => v.severity === 'warning'),
    [fieldValidation]
  );

  const suggestions = useMemo(
    () => fieldValidation.filter(v => v.severity === 'info'),
    [fieldValidation]
  );

  useEffect(() => {
    if (initialValue !== undefined) {
      validateValue(initialValue);
    }
  }, []); // Only run on mount

  useEffect(() => {
    return () => {
      debouncedValidate.cancel();
    };
  }, [debouncedValidate]);

  return {
    value,
    setValue: updateValue,
    validation: fieldValidation,
    isValidating,
    hasErrors,
    hasWarnings,
    errors,
    warnings,
    suggestions,
    validate: () => validateValue(value),
    clearValidation: () => setFieldValidation([])
  };
}