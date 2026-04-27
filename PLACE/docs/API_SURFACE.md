# API Surface Definition

This document outlines the canonical API surface for the Creative Connect project, specifically mapping legacy Next.js API routes to their modern Supabase Edge Function equivalents.

## 1. Supabase Edge Functions (Canonical)

All new feature logic and database-intensive operations should reside in Supabase Edge Functions. These are invoked directly from the frontend using `supabase.functions.invoke()`.

| Function Name | Description | Invocation Strategy |
|---------------|-------------|---------------------|
| `assign-job` | Assigns a connector to a job and updates statuses. | `supabase.functions.invoke('assign-job')` |
| `assign-role` | Updates a user's role in the `users` table. | `supabase.functions.invoke('assign-role')` |
| `create-job` | Validates and creates a new job posting with skills. | `supabase.functions.invoke('create-job')` |
| `get-job-applications` | Fetches applications for a specific job. | `supabase.functions.invoke('get-job-applications')` |
| `get-job-details` | Fetches detailed job info, skills, and applications. | `supabase.functions.invoke('get-job-details')` |
| `get-user-dashboard` | Aggregate stats and lists for the user dashboard. | `supabase.functions.invoke('get-user-dashboard')` |
| `get-user-data` | Returns the public profile of a specific user. | `supabase.functions.invoke('get-user-data')` |
| `manage-reviews` | Handles CRUD operations for job reviews. | `supabase.functions.invoke('manage-reviews')` |
| `submit-application` | Allows a connector to apply for an open job. | `supabase.functions.invoke('submit-application')` |
| `update-application-status` | Updates application status (accept/reject/withdraw). | `supabase.functions.invoke('update-application-status')` |
| `update-user-profile` | Updates user metadata and profile fields. | `supabase.functions.invoke('update-user-profile')` |

## 2. Next.js API Routes (Active/Legacy)

The following routes remain active but are considered legacy. Logic should be migrated to direct Supabase client calls (RLS-backed) or Edge Functions in future iterations.

| Route | Status | Rationale |
|-------|--------|-----------|
| `/api/v1/conversations` | ACTIVE | Handles role-based chat partner discovery. No EF equivalent yet. |
| `/api/v1/messages` | ACTIVE | Fetches message history between two users for a job. |
| `/api/v1/messages/send` | ACTIVE | Inserts new messages into the `messages` table. |

## 3. Deprecated/Removed Routes

The following routes have been identified as redundant and removed from the codebase.

| Route | Status | Migration / Canonical Alternative |
|-------|--------|-----------------------------------|
| `/api/test-job` | DELETED | Diagnostic logic is better handled via Supabase Dashboard or logs. |
| `/api/assign-job` | REMOVED | Migrated to `assign-job` Edge Function. |
| `/api/create-job` | REMOVED | Migrated to `create-job` Edge Function. |
| `/api/get-user-dashboard` | REMOVED | Migrated to `get-user-dashboard` Edge Function. |
