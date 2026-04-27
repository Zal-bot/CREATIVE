"use client";

import React from 'react';
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  AlertTriangle, 
  AlertCircle, 
  Info, 
  CheckCircle,
  XCircle
} from 'lucide-react';
import { ValidationResult } from '@/services/jobValidationService';

interface ValidationFeedbackProps {
  validations: ValidationResult[];
  className?: string;
  showSuggestions?: boolean;
  compact?: boolean;
}

const ValidationFeedback: React.FC<ValidationFeedbackProps> = ({
  validations,
  className = "",
  showSuggestions = true,
  compact = false
}) => {
  if (!validations || validations.length === 0) {
    return null;
  }

  const errors = validations.filter(v => v.severity === 'error');
  const warnings = validations.filter(v => v.severity === 'warning');
  const suggestions = validations.filter(v => v.severity === 'info');

  const getIcon = (severity: string) => {
    switch (severity) {
      case 'error':
        return <XCircle className="h-4 w-4" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4" />;
      case 'info':
        return <Info className="h-4 w-4" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  const getAlertVariant = (severity: string) => {
    switch (severity) {
      case 'error':
        return 'destructive';
      case 'warning':
        return 'default';
      case 'info':
        return 'default';
      default:
        return 'default';
    }
  };

  const getAlertClassName = (severity: string) => {
    switch (severity) {
      case 'error':
        return 'border-red-200 bg-red-50 text-red-800';
      case 'warning':
        return 'border-amber-200 bg-amber-50 text-amber-800';
      case 'info':
        return 'border-blue-200 bg-blue-50 text-blue-800';
      default:
        return '';
    }
  };

  if (compact) {
    return (
      <div className={`space-y-1 ${className}`}>
        {errors.map((error, index) => (
          <div key={`error-${index}`} className="flex items-center gap-2 text-sm text-red-600">
            <XCircle className="h-3 w-3" />
            <span>{error.message}</span>
          </div>
        ))}
        {warnings.map((warning, index) => (
          <div key={`warning-${index}`} className="flex items-center gap-2 text-sm text-amber-600">
            <AlertTriangle className="h-3 w-3" />
            <span>{warning.message}</span>
          </div>
        ))}
        {showSuggestions && suggestions.map((suggestion, index) => (
          <div key={`suggestion-${index}`} className="flex items-center gap-2 text-sm text-blue-600">
            <Info className="h-3 w-3" />
            <span>{suggestion.message}</span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={`space-y-2 ${className}`}>
      {errors.map((error, index) => (
        <Alert 
          key={`error-${index}`} 
          variant={getAlertVariant(error.severity)}
          className={getAlertClassName(error.severity)}
        >
          {getIcon(error.severity)}
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ))}
      
      {warnings.map((warning, index) => (
        <Alert 
          key={`warning-${index}`} 
          variant={getAlertVariant(warning.severity)}
          className={getAlertClassName(warning.severity)}
        >
          {getIcon(warning.severity)}
          <AlertDescription>{warning.message}</AlertDescription>
        </Alert>
      ))}
      
      {showSuggestions && suggestions.map((suggestion, index) => (
        <Alert 
          key={`suggestion-${index}`} 
          variant={getAlertVariant(suggestion.severity)}
          className={getAlertClassName(suggestion.severity)}
        >
          {getIcon(suggestion.severity)}
          <AlertDescription>{suggestion.message}</AlertDescription>
        </Alert>
      ))}
    </div>
  );
};

interface ValidationSummaryProps {
  errorCount: number;
  warningCount: number;
  suggestionCount?: number;
  className?: string;
}

export const ValidationSummary: React.FC<ValidationSummaryProps> = ({
  errorCount,
  warningCount,
  suggestionCount = 0,
  className = ""
}) => {
  const hasIssues = errorCount > 0 || warningCount > 0;
  
  if (!hasIssues && suggestionCount === 0) {
    return (
      <div className={`flex items-center gap-2 text-sm text-green-600 ${className}`}>
        <CheckCircle className="h-4 w-4" />
        <span>All validations passed</span>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {errorCount > 0 && (
        <Badge variant="destructive" className="flex items-center gap-1">
          <XCircle className="h-3 w-3" />
          {errorCount} error{errorCount !== 1 ? 's' : ''}
        </Badge>
      )}
      
      {warningCount > 0 && (
        <Badge variant="outline" className="flex items-center gap-1 border-amber-300 text-amber-700">
          <AlertTriangle className="h-3 w-3" />
          {warningCount} warning{warningCount !== 1 ? 's' : ''}
        </Badge>
      )}
      
      {suggestionCount > 0 && (
        <Badge variant="outline" className="flex items-center gap-1 border-blue-300 text-blue-700">
          <Info className="h-3 w-3" />
          {suggestionCount} suggestion{suggestionCount !== 1 ? 's' : ''}
        </Badge>
      )}
    </div>
  );
};

interface FieldValidationProps {
  field: string;
  validations: ValidationResult[];
  showLabel?: boolean;
  className?: string;
}

export const FieldValidation: React.FC<FieldValidationProps> = ({
  field,
  validations,
  showLabel = false,
  className = ""
}) => {
  const fieldValidations = validations.filter(v => v.field === field);
  
  if (fieldValidations.length === 0) {
    return null;
  }

  return (
    <div className={className}>
      {showLabel && (
        <div className="text-sm font-medium text-gray-700 mb-1 capitalize">
          {field.replace('_', ' ')} Validation
        </div>
      )}
      <ValidationFeedback validations={fieldValidations} compact />
    </div>
  );
};

interface ValidationProgressProps {
  totalFields: number;
  validatedFields: number;
  errorCount: number;
  className?: string;
}

export const ValidationProgress: React.FC<ValidationProgressProps> = ({
  totalFields,
  validatedFields,
  errorCount,
  className = ""
}) => {
  const progress = totalFields > 0 ? (validatedFields / totalFields) * 100 : 0;
  const isComplete = validatedFields === totalFields;
  const hasErrors = errorCount > 0;

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex items-center justify-between text-sm">
        <span className="text-gray-600">
          Validation Progress
        </span>
        <span className={`font-medium ${
          isComplete 
            ? hasErrors 
              ? 'text-red-600' 
              : 'text-green-600'
            : 'text-gray-600'
        }`}>
          {validatedFields}/{totalFields} fields
        </span>
      </div>
      
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div 
          className={`h-2 rounded-full transition-all duration-300 ${
            isComplete
              ? hasErrors
                ? 'bg-red-500'
                : 'bg-green-500'
              : 'bg-blue-500'
          }`}
          style={{ width: `${progress}%` }}
        />
      </div>
      
      {isComplete && (
        <div className={`flex items-center gap-2 text-sm ${
          hasErrors ? 'text-red-600' : 'text-green-600'
        }`}>
          {hasErrors ? (
            <>
              <XCircle className="h-4 w-4" />
              <span>Validation complete with {errorCount} error{errorCount !== 1 ? 's' : ''}</span>
            </>
          ) : (
            <>
              <CheckCircle className="h-4 w-4" />
              <span>All validations passed</span>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default ValidationFeedback;