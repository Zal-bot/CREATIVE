# Design Document

## Overview

This design completes the job management lifecycle by implementing the missing pieces of job editing, assignment workflow, status management, and deletion functionality. The solution builds upon the existing job infrastructure while adding robust state management, validation, and user experience improvements.

The design focuses on creating a seamless workflow for Creators to manage their job postings from creation through completion, while providing Connectors with clear visibility into application status and job updates.

## Architecture

### Job Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> draft
    draft --> active : publish
    draft --> deleted : delete
    active --> paused : pause
    active --> assigned : accept_application
    active --> cancelled : cancel
    active --> deleted : delete_if_no_applications
    paused --> active : resume
    paused --> cancelled : cancel
    paused --> deleted : delete_if_no_applications
    assigned --> in_progress : start_work
    assigned --> cancelled : cancel_assignment
    in_progress --> completed : mark_complete
    in_progress --> cancelled : cancel_assignment
    completed --> [*]
    cancelled --> [*]
    deleted --> [*]
```

### Component Architecture

```
Job Management System
├── JobEditForm (New)
│   ├── JobDetailsEditor
│   ├── BudgetEditor
│   ├── SkillsEditor
│   └── DeadlineEditor
├── JobStatusManager (New)
│   ├── StatusTransitionHandler
│   ├── NotificationTrigger
│   └── AuditLogger
├── ApplicationWorkflow (Enhanced)
│   ├── ApplicationReviewer
│   ├── AssignmentManager
│   └── FeedbackCollector
└── JobDeletionHandler (New)
    ├── DeletionValidator
    ├── ApplicationHandler
    └── DataCleanup
```

### Database Schema Updates

```sql
-- Add job status history tracking
CREATE TABLE job_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
    old_status TEXT,
    new_status TEXT NOT NULL,
    changed_by UUID REFERENCES profiles(id),
    reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add application status tracking
CREATE TABLE application_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id UUID REFERENCES job_applications(id) ON DELETE CASCADE,
    old_status TEXT,
    new_status TEXT NOT NULL,
    changed_by UUID REFERENCES profiles(id),
    reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add job edit history
CREATE TABLE job_edit_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
    field_name TEXT NOT NULL,
    old_value TEXT,
    new_value TEXT,
    edited_by UUID REFERENCES profiles(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Update jobs table with additional status fields
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS last_edited_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS assigned_to UUID REFERENCES profiles(id);
```

## Components and Interfaces

### 1. JobEditForm Component

**Purpose**: Provides comprehensive job editing functionality with validation and change tracking.

**Props Interface**:
```typescript
interface JobEditFormProps {
  jobId: string;
  initialData: JobDetails;
  onSave: (updatedJob: JobDetails) => Promise<void>;
  onCancel: () => void;
  hasActiveApplications: boolean;
}

interface JobDetails {
  id: string;
  title: string;
  description: string;
  min_budget: number;
  max_budget: number;
  deadline: string;
  job_length: string;
  skills: string[];
  status: JobStatus;
  requirements?: string;
  location?: string;
}
```

**Features**:
- Real-time validation with error display
- Change detection and confirmation dialogs
- Application impact warnings
- Auto-save draft functionality
- Rich text editor for descriptions
- Skills autocomplete with suggestions

### 2. JobStatusManager Component

**Purpose**: Handles job status transitions with proper validation and side effects.

**Props Interface**:
```typescript
interface JobStatusManagerProps {
  jobId: string;
  currentStatus: JobStatus;
  availableTransitions: StatusTransition[];
  onStatusChange: (newStatus: JobStatus, reason?: string) => Promise<void>;
  applicationCount: number;
}

interface StatusTransition {
  from: JobStatus;
  to: JobStatus;
  label: string;
  requiresReason: boolean;
  confirmationMessage?: string;
  warningMessage?: string;
}
```

**Features**:
- Visual status indicator with progress
- Dropdown for available transitions
- Confirmation dialogs for destructive actions
- Reason input for status changes
- Automatic notification triggers
- Audit trail creation

### 3. ApplicationWorkflow Component

**Purpose**: Enhanced application management with complete assignment workflow.

**Props Interface**:
```typescript
interface ApplicationWorkflowProps {
  jobId: string;
  applications: JobApplication[];
  onAcceptApplication: (applicationId: string) => Promise<void>;
  onRejectApplication: (applicationId: string, reason?: string) => Promise<void>;
  onRequestMoreInfo: (applicationId: string, message: string) => Promise<void>;
  jobStatus: JobStatus;
}

interface JobApplication {
  id: string;
  user_id: string;
  status: ApplicationStatus;
  proposed_rate: number;
  cover_letter: string;
  portfolio_links?: string[];
  created_at: string;
  profile: {
    full_name: string;
    avatar_url?: string;
    skills: string[];
    rating?: number;
    completed_jobs?: number;
  };
}
```

**Features**:
- Side-by-side application comparison
- Applicant profile integration
- Bulk action capabilities
- Communication tools
- Rating and review display
- Portfolio preview

### 4. JobDeletionHandler Component

**Purpose**: Safe job deletion with proper validation and cleanup.

**Props Interface**:
```typescript
interface JobDeletionHandlerProps {
  jobId: string;
  jobTitle: string;
  applicationCount: number;
  onDelete: () => Promise<void>;
  onCancel: () => void;
}
```

**Features**:
- Pre-deletion validation
- Application handling workflow
- Confirmation with job title typing
- Data cleanup preview
- Soft delete option
- Undo functionality (time-limited)

## Data Models

### Enhanced Job Status Types

```typescript
type JobStatus = 
  | 'draft'
  | 'active' 
  | 'paused'
  | 'assigned'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'deleted';

type ApplicationStatus = 
  | 'pending'
  | 'under_review'
  | 'accepted'
  | 'rejected'
  | 'withdrawn'
  | 'expired';

interface StatusTransitionRule {
  from: JobStatus;
  to: JobStatus;
  conditions: TransitionCondition[];
  sideEffects: SideEffect[];
}

interface TransitionCondition {
  type: 'application_count' | 'user_role' | 'time_constraint';
  operator: 'equals' | 'greater_than' | 'less_than' | 'exists';
  value: any;
}

interface SideEffect {
  type: 'notification' | 'email' | 'status_update' | 'audit_log';
  target: 'creator' | 'applicants' | 'assigned_user' | 'system';
  template: string;
  data: Record<string, any>;
}
```

### Job Edit Tracking

```typescript
interface JobEditEvent {
  id: string;
  job_id: string;
  field_name: string;
  old_value: any;
  new_value: any;
  edited_by: string;
  created_at: string;
  impact_level: 'minor' | 'major' | 'critical';
}

interface EditImpactAssessment {
  field: string;
  impact: 'minor' | 'major' | 'critical';
  affectedUsers: string[];
  notificationRequired: boolean;
  message: string;
}
```

## Error Handling

### Validation Strategy

1. **Client-Side Validation**:
   - Real-time field validation
   - Form-level validation before submission
   - Business rule validation (e.g., deadline in future)
   - Cross-field validation (e.g., min_budget < max_budget)

2. **Server-Side Validation**:
   - Database constraint validation
   - Business logic validation
   - Permission validation
   - Data integrity checks

3. **Status Transition Validation**:
   - Valid transition checking
   - Condition validation
   - Side effect preparation
   - Rollback capability

### Error Recovery

```typescript
interface ErrorRecovery {
  retryable: boolean;
  maxRetries: number;
  backoffStrategy: 'linear' | 'exponential';
  fallbackAction?: () => void;
  userMessage: string;
}

// Example error handling
const handleJobUpdate = async (jobData: JobDetails) => {
  try {
    await updateJob(jobData);
  } catch (error) {
    if (error.code === 'VALIDATION_ERROR') {
      showValidationErrors(error.details);
    } else if (error.code === 'PERMISSION_DENIED') {
      showPermissionError();
    } else if (error.code === 'NETWORK_ERROR') {
      offerRetry(() => handleJobUpdate(jobData));
    } else {
      showGenericError(error);
    }
  }
};
```

## Testing Strategy

### Unit Testing

1. **Component Testing**:
   - Form validation logic
   - Status transition rules
   - User interaction handlers
   - Error boundary behavior

2. **Business Logic Testing**:
   - Status transition validation
   - Edit impact assessment
   - Notification triggering
   - Data transformation

3. **Integration Testing**:
   - Database operations
   - API endpoint testing
   - Notification delivery
   - Audit trail creation

### Test Scenarios

```typescript
describe('Job Management Workflow', () => {
  describe('Job Editing', () => {
    it('should validate required fields');
    it('should warn about application impacts');
    it('should track edit history');
    it('should handle concurrent edits');
  });

  describe('Status Management', () => {
    it('should enforce valid transitions');
    it('should trigger notifications');
    it('should create audit logs');
    it('should handle transition failures');
  });

  describe('Application Workflow', () => {
    it('should accept applications correctly');
    it('should reject other applications when one is accepted');
    it('should notify all affected users');
    it('should update job status appropriately');
  });

  describe('Job Deletion', () => {
    it('should prevent deletion with active applications');
    it('should handle applications before deletion');
    it('should perform soft delete');
    it('should clean up related data');
  });
});
```

## Implementation Approach

### Phase 1: Core Infrastructure (Days 1-2)

**Objectives**:
- Set up database schema updates
- Create status transition system
- Implement audit logging
- Build validation framework

**Deliverables**:
- Database migrations
- Status transition engine
- Audit logging system
- Validation utilities

### Phase 2: Job Editing (Days 2-3)

**Objectives**:
- Build job edit form
- Implement change tracking
- Add impact assessment
- Create notification system

**Deliverables**:
- JobEditForm component
- Change detection system
- Impact assessment logic
- Edit notifications

### Phase 3: Assignment Workflow (Days 3-4)

**Objectives**:
- Enhance application review
- Implement assignment process
- Build feedback system
- Add communication tools

**Deliverables**:
- Enhanced ApplicationWorkflow
- Assignment management
- Feedback collection
- Communication interface

### Phase 4: Status Management (Days 4-5)

**Objectives**:
- Complete status transition UI
- Implement job lifecycle management
- Add deletion functionality
- Build admin tools

**Deliverables**:
- JobStatusManager component
- Lifecycle management
- JobDeletionHandler
- Admin interface

## Design Decisions and Rationales

### 1. State Machine Approach

**Decision**: Use a formal state machine for job status management.

**Rationale**: Ensures valid transitions, prevents invalid states, makes business logic explicit, and provides clear audit trails.

### 2. Comprehensive Edit Tracking

**Decision**: Track all job edits with impact assessment.

**Rationale**: Provides transparency to applicants, enables rollback capabilities, supports compliance requirements, and improves user trust.

### 3. Soft Delete Strategy

**Decision**: Implement soft delete for jobs with preservation of related data.

**Rationale**: Maintains data integrity for analytics, allows for recovery, preserves audit trails, and supports business intelligence needs.

### 4. Notification-Driven Architecture

**Decision**: Use event-driven notifications for all status changes.

**Rationale**: Ensures users stay informed, reduces support requests, improves user experience, and enables automated workflows.

## Security Considerations

1. **Authorization**: Verify user permissions for all job operations
2. **Data Validation**: Sanitize all input data to prevent injection attacks
3. **Audit Logging**: Log all sensitive operations for security monitoring
4. **Rate Limiting**: Prevent abuse of edit and status change operations
5. **Data Privacy**: Ensure deleted jobs don't leak sensitive information

## Performance Considerations

1. **Database Optimization**: Index frequently queried fields (status, user_id, created_at)
2. **Caching Strategy**: Cache job details and status for frequently accessed jobs
3. **Batch Operations**: Handle bulk application updates efficiently
4. **Lazy Loading**: Load job details and applications on demand
5. **Background Processing**: Handle notifications and audit logging asynchronously

## Accessibility

1. **Form Accessibility**: Proper labels, error messages, and keyboard navigation
2. **Status Indicators**: Clear visual and text indicators for job status
3. **Screen Reader Support**: Appropriate ARIA labels for dynamic content
4. **Keyboard Navigation**: Full keyboard accessibility for all workflows
5. **Color Independence**: Don't rely solely on color for status indication

This comprehensive job management system will provide a complete, professional-grade job lifecycle management experience for both Creators and Connectors.