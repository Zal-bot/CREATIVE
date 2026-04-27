# Supabase Schema Analysis for Role-Based Job Assignment (MVP)

This document provides a detailed analysis of the current Supabase schema, focusing on the `users` and `jobs` tables as they relate to our MVP's role-based job assignment workflow. Each field is described with its purpose, relationships, and any assumptions or potential gaps relevant to supporting our marketplace's role-based logic.

---

## **1. `users` Table**

### **Fields & Descriptions**

- **id**
  - Unique identifier for each user (likely UUID).
  - Used as a primary key and referenced in other tables (e.g., `jobs`).
- **auth_id**
  - Links the user to their Supabase Auth record.
  - Ensures authentication and authorization are managed via Supabase Auth.
  - **Relationship:** Foreign key to Supabase Auth users table.
- **display_name**
  - The public-facing name shown in the marketplace.
- **role**
  - Indicates the user's role in the system (e.g., "creator", "connector").
  - **Assumption:** Only two roles are currently supported for MVP.
  - **Supports:** Role-based access and job assignment logic.
- **bio**
  - Short biography or description provided by the user.
- **portfolio_url**
  - Link to the user's portfolio or external work samples.
- **experience_level**
  - Indicates the user's experience (e.g., "beginner", "intermediate", "expert").
  - **Supports:** Filtering or matching for job assignments.
- **profile_image_url**
  - URL to the user's profile image/avatar.
- **completed_jobs_count**
  - Tracks the number of jobs the user has completed.
  - **Supports:** Reputation and eligibility logic.
- **rating**
  - Aggregate rating (e.g., average stars) from completed jobs.
  - **Supports:** Trust and quality signals in the marketplace.
- **member_since**
  - Date the user joined the platform.
- **created_at**
  - Timestamp for when the user record was created.
- **updated_at**
  - Timestamp for the last update to the user record.

### **Relationships & Notes**

- **auth_id** is the bridge to Supabase Auth, ensuring secure user management.
- **id** is referenced by the `jobs` table (e.g., as `creator_id` or `assigned_to`).
- **role** is central to the role-based workflow, determining what actions a user can perform.

### **Potential Gaps / Considerations**

- **Missing audit fields:** No explicit fields for tracking who updated a user record or why.
- **Role extensibility:** If more roles are needed in the future, consider a separate roles table or enum constraints.
- **User status:** No field for "active", "suspended", or similar states.
- **Contact information:** No explicit email or phone fields (may be handled by Supabase Auth).

---

## **2. `jobs` Table**

### **Fields & Descriptions**

- **id**
  - Unique identifier for each job (likely UUID).
  - Primary key for the table.
- **creator_id**
  - References the `users.id` of the job creator.
  - **Relationship:** Foreign key to `users`.
  - **Supports:** Role-based permissions (only creators can create jobs).
- **title**
  - Short, descriptive title for the job.
- **description**
  - Detailed explanation of the job requirements.
- **video_length**
  - Specifies the expected length of the video (if applicable).
  - **Assumption:** Relevant for video-related jobs in the marketplace.
- **min_budget**
  - Minimum budget offered for the job.
- **max_budget**
  - Maximum budget offered for the job.
- **deadline**
  - Date/time by which the job must be completed.
- **status**
  - Current state of the job (e.g., "open", "assigned", "completed", "cancelled").
  - **Supports:** Workflow transitions and filtering.
- **assigned_to**
  - References the `users.id` of the user assigned to the job (e.g., a "connector").
  - **Relationship:** Foreign key to `users`.
  - **Supports:** Role-based assignment and tracking.
- **created_at**
  - Timestamp for when the job was created.
- **updated_at**
  - Timestamp for the last update to the job.

### **Relationships & Notes**

- **creator_id** and **assigned_to** both reference the `users` table, supporting assignment and ownership logic.
- **status** is key for managing the job lifecycle and enforcing role-based transitions (e.g., only connectors can mark as completed).

### **Potential Gaps / Considerations**

- **Audit trail:** No fields for tracking who updated the job or the history of status changes.
- **Job applications:** No table or field for tracking users who have applied to a job (important for connectors to express interest).
- **Assignment history:** If jobs can be reassigned, there is no record of previous assignees.
- **Comments/communication:** No support for messaging or comments between users on a job.
- **Attachment support:** No field for file uploads or supporting documents.
- **Custom fields:** If jobs require additional metadata, consider a flexible schema or JSONB field.

---

## **3. Role-Based Workflow Support**

### **How Current Fields Support Role-Based Assignment**

- **users.role**: Central to determining what actions a user can perform (e.g., only "creators" can post jobs, only "connectors" can be assigned).
- **jobs.creator_id**: Ensures jobs are linked to their creator, supporting permissions and filtering.
- **jobs.assigned_to**: Enables assignment of jobs to specific users, supporting the connector role.
- **jobs.status**: Allows for workflow management (e.g., open → assigned → completed).

### **Identified Gaps for MVP Role-Based Workflow**

- **No job application mechanism:** There is no way for connectors to apply for jobs or for creators to review applicants.
- **No audit/history tracking:** Changes to jobs (e.g., status updates, reassignments) are not tracked.
- **No explicit permissions model:** Role logic is implied by the `role` field, but not enforced at the database level.
- **No notifications or messaging:** Users cannot communicate or receive updates about job status changes.
- **No support for multi-role users:** If a user can be both a creator and a connector, the current single `role` field may be limiting.

---

## **4. Summary & Recommendations**

- The current schema provides a solid foundation for basic role-based job assignment, with clear links between users and jobs.
- To fully support a robust role-based workflow, consider adding:
  - A `job_applications` table to track interest and applications.
  - Audit/history fields for both users and jobs.
  - Enhanced status and permission logic, possibly enforced via database constraints or triggers.
  - Support for messaging, notifications, and attachments as the platform evolves.
- **Assumption:** The MVP only requires basic creator/connector roles and direct assignment, but future iterations may need more flexibility.

---

<!--
This analysis is based on the current understanding of the Supabase schema as reflected in the project structure and typical field conventions. Please update this document as the schema evolves or as new requirements emerge.
--> 