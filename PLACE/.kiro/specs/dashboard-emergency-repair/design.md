# Design Document

## Overview

This design addresses the critical dashboard emergency repair by creating the
missing components in the `dashboard_temp` directory and ensuring proper
integration with the existing dashboard infrastructure. The solution leverages
existing components from the `dashboard` directory while creating new components
specifically for the temporary directory structure that the main dashboard page
expects.

The design focuses on immediate stability while maintaining code quality and
reusability. It creates a bridge between the current broken state and a fully
functional dashboard system.

## Architecture

### Component Hierarchy

```
DashboardPage (src/app/dashboard/page.tsx)
├── Sidebar (dashboard_temp/Sidebar.tsx) - NEW
├── CreatorDashboard (dashboard_temp/CreatorDashboard.tsx) - NEW
├── ConnectorDashboard (dashboard_temp/ConnectorDashboard.tsx) - NEW
└── CreatorAssignmentView (dashboard_temp/CreatorAssignmentView.tsx) - NEW
```

### Existing Components to Reuse

The design leverages existing well-built components from
`src/components/dashboard/`:

- `StatCard` - For displaying statistics
- `JobStatusTrendChart` - For trend visualization
- `RecentJobsList` - For job listings

### Data Flow

```mermaid
graph TD
    A[DashboardPage] --> B[API Call /api/user-dashboard]
    B --> C[Dashboard Data]
    C --> D{User Role?}
    D -->|Creator| E[CreatorDashboard]
    D -->|Connector| F[ConnectorDashboard]
    E --> G[StatCard Components]
    E --> H[JobStatusTrendChart]
    E --> I[RecentJobsList]
    F --> J[StatCard Components]
    F --> K[Available Jobs List]
    F --> L[Application Status]
```

## Components and Interfaces

### 1. Sidebar Component (`dashboard_temp/Sidebar.tsx`)

**Purpose**: Provides navigation for the dashboard with role-based menu items.

**Props Interface**:

```typescript
interface SidebarProps {
    userRole?: "creator" | "connector";
    currentView?: string;
    onViewChange?: (view: string) => void;
}
```

**Features**:

- Fixed positioning (w-64, fixed left)
- Role-based navigation items
- Active state highlighting
- Responsive design
- Dark mode support

### 2. CreatorDashboard Component (`dashboard_temp/CreatorDashboard.tsx`)

**Purpose**: Displays creator-specific dashboard with job management features.

**Props Interface**:

```typescript
interface CreatorDashboardProps {
    username: string;
    stats: {
        active_jobs: {
            total_count: number;
            new_applications_count: number;
            nearing_deadline_count: number;
            avg_time_unassigned_hours: number;
        };
        pending_jobs: {
            total_count: number;
            waiting_approval_count?: number;
            in_revision_count?: number;
            avg_pending_days?: number;
        };
        completed_jobs: {
            total_count: number;
            completed_this_month?: number;
            avg_completion_days?: number;
            client_rating_avg?: number;
        };
    };
    recentJobs: RecentJob[];
    onViewApplications: (jobId: string) => void;
}
```

**Features**:

- Welcome banner with username
- Statistics grid (4 cards)
- Job status trend chart
- Recent jobs list with actions
- Responsive grid layout

### 3. ConnectorDashboard Component (`dashboard_temp/ConnectorDashboard.tsx`)

**Purpose**: Displays connector-specific dashboard with job opportunities and
application tracking.

**Props Interface**:

```typescript
interface ConnectorDashboardProps {
    data: {
        user: {
            display_name: string;
            email: string;
        };
        stats: {
            appliedJobs: number;
            assignedJobs: number;
            completedJobs: number;
            totalEarnings: number;
            available_jobs_summary?: {
                total: number;
                green: number;
                amber: number;
                red: number;
            };
        };
        recent_activity: any[];
    };
}
```

**Features**:

- Welcome banner
- Statistics overview (applied, assigned, completed jobs, earnings)
- Available jobs section
- Recent activity feed
- Application status tracking

### 4. CreatorAssignmentView Component (`dashboard_temp/CreatorAssignmentView.tsx`)

**Purpose**: Detailed view for managing job applications and assignments.

**Props Interface**:

```typescript
interface CreatorAssignmentViewProps {
    jobId: string;
    onBack: () => void;
}
```

**Features**:

- Job details display
- Applications list with applicant information
- Assignment actions (accept/reject)
- Back navigation
- Loading and error states

## Data Models

### Dashboard Data Structure

```typescript
interface DashboardData {
    user: {
        full_name: string;
        username: string;
        email: string;
        id: string;
        user_metadata?: {
            role?: string;
            full_name?: string;
        };
    };
    stats: {
        // Creator stats
        active_jobs?: {
            total_count?: number;
            new_applications_count?: number;
            nearing_deadline_count?: number;
            avg_time_unassigned_hours?: number;
        };
        pending_jobs?: {
            total_count?: number;
            waiting_approval_count?: number;
            in_revision_count?: number;
            avg_pending_days?: number;
        };
        completed_jobs?: {
            total_count?: number;
            completed_this_month?: number;
            avg_completion_days?: number;
            client_rating_avg?: number;
        };
        // Connector stats
        appliedJobs?: number;
        assignedJobs?: number;
        completedJobs?: number;
        totalEarnings?: number;
    };
    recent_jobs?: RecentJob[];
}
```

### Job Data Structure

```typescript
interface RecentJob {
    id: string;
    title: string;
    status: string;
    job_length?: string;
    posted_date?: string;
    deadline?: string;
    application_count: { count: number }[] | number;
    budget?: number;
}
```

## Error Handling

### Component-Level Error Handling

1. **Graceful Degradation**: Each component handles missing data gracefully
2. **Error Boundaries**: Wrap components in error boundaries to prevent cascade
   failures
3. **Fallback Components**: Provide fallback UI when components fail to load
4. **Loading States**: Show appropriate loading indicators during data fetching

### Error States

```typescript
// Component error handling pattern
const ComponentWithErrorHandling = () => {
    try {
        return <ActualComponent />;
    } catch (error) {
        return <FallbackComponent error={error} />;
    }
};
```

### API Error Handling

1. **Network Errors**: Display retry options
2. **Authentication Errors**: Redirect to sign-in
3. **Data Errors**: Show user-friendly messages
4. **Timeout Errors**: Provide manual refresh options

## Testing Strategy

### Unit Testing

1. **Component Rendering**: Test that components render without errors
2. **Props Handling**: Test component behavior with various prop combinations
3. **User Interactions**: Test click handlers and navigation
4. **Data Processing**: Test data transformation and formatting

### Integration Testing

1. **Dashboard Flow**: Test complete dashboard loading and navigation
2. **Role-Based Rendering**: Test different dashboard views for different roles
3. **API Integration**: Test dashboard data fetching and error handling
4. **Navigation**: Test sidebar navigation and view switching

### Test Files Structure

```
src/components/dashboard_temp/
├── __tests__/
│   ├── Sidebar.test.tsx
│   ├── CreatorDashboard.test.tsx
│   ├── ConnectorDashboard.test.tsx
│   └── CreatorAssignmentView.test.tsx
```

## Implementation Approach

### Phase 1: Core Components (Priority: Critical)

1. Create `Sidebar.tsx` with basic navigation
2. Create `CreatorDashboard.tsx` reusing existing dashboard components
3. Create `ConnectorDashboard.tsx` with connector-specific features
4. Create `CreatorAssignmentView.tsx` for job management

### Phase 2: Integration (Priority: High)

1. Ensure proper data flow from main dashboard page
2. Test role-based rendering
3. Implement error boundaries and fallbacks
4. Add loading states

### Phase 3: Polish (Priority: Medium)

1. Add responsive design improvements
2. Implement dark mode consistency
3. Add accessibility features
4. Optimize performance

## Design Decisions and Rationales

### 1. Reuse Existing Components

**Decision**: Leverage existing `StatCard`, `JobStatusTrendChart`, and
`RecentJobsList` components.

**Rationale**: These components are well-built and tested. Reusing them ensures
consistency and reduces development time while maintaining quality.

### 2. Separate dashboard_temp Directory

**Decision**: Create components in the `dashboard_temp` directory as expected by
the main dashboard page.

**Rationale**: This provides immediate compatibility with the existing dashboard
page structure while allowing for future refactoring.

### 3. Role-Based Component Structure

**Decision**: Create separate `CreatorDashboard` and `ConnectorDashboard`
components.

**Rationale**: Different user roles have different needs and data structures.
Separate components provide better maintainability and user experience.

### 4. Graceful Error Handling

**Decision**: Implement comprehensive error handling with fallbacks.

**Rationale**: The current system is broken due to missing components. Robust
error handling prevents similar cascading failures in the future.

### 5. Responsive Design First

**Decision**: Implement responsive design from the start.

**Rationale**: Users access dashboards from various devices. Mobile-first design
ensures usability across all screen sizes.

## Security Considerations

1. **Data Validation**: Validate all props and data before rendering
2. **XSS Prevention**: Sanitize any user-generated content
3. **Authentication**: Ensure components handle unauthenticated states
4. **Authorization**: Respect role-based access controls

## Performance Considerations

1. **Lazy Loading**: Use dynamic imports for heavy components
2. **Memoization**: Memoize expensive calculations and data processing
3. **Bundle Optimization**: Keep component sizes minimal
4. **Caching**: Implement appropriate caching strategies for dashboard data

## Accessibility

1. **Keyboard Navigation**: Ensure all interactive elements are keyboard
   accessible
2. **Screen Readers**: Provide appropriate ARIA labels and descriptions
3. **Color Contrast**: Maintain sufficient color contrast ratios
4. **Focus Management**: Implement proper focus management for navigation
