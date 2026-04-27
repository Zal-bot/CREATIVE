Okay, regenerating the complete `project_requirements.md` file (version 1.2.1) incorporating all the refinements discussed.

```markdown
# Creative/Connect Marketplace – Project Requirements Document (MVP v1.2.1)

## 1. Project Overview

**Purpose:** Creative/Connect Marketplace is a web application designed to function as a two-sided platform connecting **Creators** (clients seeking video editing services) with **Connectors** (freelance video editors or service providers). The primary goal is to streamline the entire freelance workflow, from posting a job to final payment, within a single, integrated environment.

**Core Workflow (MVP Goal):** The central user journey this MVP aims to validate is:
**Post → Apply → Review → Assign → Work → Submit → Pay.**

**Problem Solved:** The platform aims to reduce the friction commonly experienced in finding, hiring, managing, and paying freelance video editors.

**Success Criteria (v1.2.1):**
*   Intuitive and smooth onboarding process for both Creator and Connector roles.
*   A reliable job lifecycle management system with accurate status transitions (Open, Assigned, InProgress, AwaitingPayment, Paid, Cancelled).
*   Secure and functional payment integration using **Razorpay** for INR transactions, including a **5% platform commission**.
*   Basic real-time communication features (chat, automatically initiated upon assignment) and essential notifications (in-app and email).
*   **Strictly read-only oversight capabilities for Administrators** to monitor platform activity without intervention rights.
*   Clear handling of defined **job cancellation** flows.
*   Graceful handling of key **functional error scenarios**.

## 2. User Roles

The platform defines three distinct user roles:

1.  **Creator:**
    *   The client-side user.
    *   Posts job opportunities detailing video editing needs.
    *   Reviews applications submitted by Connectors.
    *   Assigns jobs to a chosen Connector.
    *   Communicates with the assigned Connector via chat (chat initiated automatically upon assignment).
    *   Reviews submitted work (via external links).
    *   Initiates and completes payments upon satisfaction.
    *   Can cancel jobs they posted under specific conditions ('Open' or 'Assigned' status).
2.  **Connector:**
    *   The service provider user (freelance video editor).
    *   Browses and searches for available job postings.
    *   Applies to jobs they are interested in and qualified for.
    *   Communicates with the Creator if assigned (via automatically initiated chat).
    *   Manages the status of their assigned jobs (e.g., marks as InProgress).
    *   Submits completed work by sharing links (e.g., Google Drive, Dropbox) in the chat.
    *   Performs a distinct action to mark work as submitted (changing job status to AwaitingPayment).
    *   Receives payments through the platform (minus commission).
3.  **Admin:**
    *   An internal platform administrator.
    *   **Role is strictly limited to read-only access for MVP v1.2.1.**
    *   Can view lists of users and jobs for monitoring and auditing purposes.
    *   **Cannot modify user data, job data, or payment status.**

## 3. In-Scope Features (v1.2.1 - What WILL be built)

*   **User Accounts & Profiles:**
    *   Sign-up process using email and password via **Supabase Auth**.
    *   Mandatory role selection during sign-up (**Creator** or **Connector**).
    *   Standard login/logout functionality and password reset flow.
    *   User profile creation and editing capabilities:
        *   Connectors: Add/edit skill tags (text array), portfolio link (URL), profile picture (upload, max 2MB).
        *   Creators: Add/edit basic business/personal details.
*   **Job Posting & Management (Creator Flow):**
    *   Ability for Creators to create new job postings.
    *   Job fields include: Title (text), Description (text), Job Length Category (Enum: 'Short', 'Medium', 'Long'), Budget Minimum (numeric, INR), Budget Maximum (numeric, INR), Deadline (timestamp with timezone), Required Skill Tags (text array - **input via free-form text or basic tag component**), Optional File Attachments (links to uploaded files, e.g., briefs, assets).
    *   Ability for Creators to view their own posted jobs and their current status.
    *   Ability for Creators to edit their jobs **only while in 'Open' status**.
    *   **Job Cancellation (Creator Action):**
        *   Creators can cancel their jobs only when the job status is **'Open'** or **'Assigned'**.
        *   Cancelling triggers a status change to **'Cancelled'**.
        *   If cancelled while 'Assigned', a notification is sent to the assigned Connector.
        *   No refunds or payment adjustments are handled in MVP cancellation.
*   **Job Discovery & Application (Connector Flow):**
    *   Connectors can view a feed of all jobs currently in **'Open'** status.
    *   Functionality to search jobs (e.g., by title keywords).
    *   Functionality to filter jobs by: Required Skill Tags, Budget Range overlap, Job Length Category.
    *   Pagination for job lists.
    *   Connectors can view detailed information for a specific job.
    *   Connectors can submit **one application per job**.
    *   Application includes an optional cover letter/message (max 500 characters).
    *   Application status defaults to **'Submitted'**.
    *   **Application Status Handling:** For MVP v1.2.1, the `job_applications.application_status` **will remain 'Submitted'** even after a job is assigned to someone else or cancelled. The primary indicator of assignment is the `jobs.assigned_connector_id` field and `jobs.job_status`. Explicit application rejection is out of scope.
*   **Assignment & Job Workflow:**
    *   Creators can view a list of Connectors who have applied to their specific job.
    *   Creators can select one applicant and **Assign** the job.
        *   This action updates the job status to **'Assigned'**.
        *   Stores the assigned Connector's ID (`assigned_connector_id`) directly on the job record.
        *   Triggers notifications to both Creator and assigned Connector.
        *   **Triggers automatic creation of a chat thread** between the Creator and the assigned Connector.
    *   Assigned Connectors can update the job status to **'InProgress'**.
    *   Assigned Connectors perform a distinct **"Submit Work" action** after sharing deliverable links in chat.
        *   This action updates the job status to **'AwaitingPayment'**.
        *   Triggers a notification to the Creator.
    *   Creators can initiate payment for jobs in 'AwaitingPayment' status.
        *   Successful payment updates the job status to **'Paid'**.
        *   Triggers notifications to both parties.
*   **Communication (Chat & Attachments):**
    *   One-to-one chat threads between a Creator and a Connector.
    *   **Chat Initiation:** A chat thread between a Creator and a Connector is **automatically created** by the system when a **job is assigned** to that Connector by the Creator. Prior to assignment, no direct chat is possible in the MVP.
    *   Real-time message delivery using **Supabase Realtime**.
    *   Ability to send text messages.
    *   Ability to upload and attach files within chat messages.
        *   File size limit: **25 MB per file**.
        *   Restricted MIME types (via **Supabase Storage bucket policy**): images, video, audio, PDF, common document types, archives.
        *   Uploaded files stored in Supabase Storage, URL attached to message.
*   **Payments:**
    *   Integration with **Razorpay** for payment processing (INR only).
    *   Workflow:
        1.  Creator clicks "Pay Now" on an 'AwaitingPayment' job.
        2.  Backend generates a Razorpay Order.
        3.  Frontend displays the Razorpay Checkout widget.
        4.  Creator completes payment via Razorpay.
        5.  Backend verifies the Razorpay payment signature upon successful completion.
        6.  Backend captures the payment.
        7.  Backend updates the associated `payments` record and the `jobs` record status to 'Paid'.
        8.  Backend handles Razorpay webhooks for asynchronous updates and idempotency.
    *   **Commission:** A **5% platform fee** is automatically calculated and deducted by the platform backend *after* successful payment capture. The `payments` table stores total amount, fee, and net payout amount. (Mechanism for actual payout to Connector is simplified for MVP - record calculation is key).
*   **Notifications:**
    *   In-app notification system (e.g., a bell icon with unread count).
    *   Notifications generated for key events: New chat message, New job application received (Creator), Job assigned (both), **Job cancelled (assigned Connector, if applicable)**, Work submitted (Creator), Payment success (both), Payment failure (Creator).
    *   Ability to view a list of notifications.
    *   Ability to mark notifications as read (individually or all).
    *   Basic **email notifications** sent via a third-party service (triggered by backend) for: New message, New application, Job assignment, Payment success/failure.
*   **Admin Read-Only Views:**
    *   A dedicated section for users with the **Admin** role.
    *   Paginated and filterable table view of **all platform users**.
    *   Paginated and filterable table view of **all platform jobs**.
    *   **Strictly read-only access. No modification capabilities.**

## 4. Out-of-Scope Features (v1.2.1 - What will NOT be built yet)

*   **Admin Controls:** Any actions beyond viewing users and jobs (e.g., user deactivation, editing job details, manually changing payment status, cancelling jobs).
*   **Advanced User Features:** Connector experience/business level tiers or badges, complex profile analytics.
*   **Advanced Job Features:** Formal revision rounds within the platform workflow, milestone payments, job templates, **cancelling jobs in 'InProgress' or later states.**
*   **Advanced Application Management:** Explicitly accepting/rejecting individual applications, notifying rejected applicants automatically.
*   **Dispute Resolution:** Formal mechanisms for handling disagreements.
*   **Financial Features:** Multi-currency support, automatic currency conversion, detailed financial reporting/dashboards, integrated invoicing, direct Connector payout automation beyond recording the calculated amount, **handling refunds for cancelled jobs**.
*   **Communication Features:** Group chat, video calls, push notifications for mobile, **chatting before job assignment**, manually initiating chats.
*   **Deliverable Hosting:** Native hosting/storage for large final video files.
*   **Platform Analytics:** High-level dashboards showing revenue, job completion rates, user growth etc.
*   **Time Zone Customization:** User-specific time zone settings.
*   **Advanced Skill Tag Management:** Suggesting existing tags, tag categories, or admin management of tags.

## 5. Non-Functional Requirements

*   **Performance:**
    *   Target API response times: < 500ms under typical load.
    *   Target page load times (interactive): < 2 seconds on a standard broadband connection.
*   **Security:**
    *   All data transmission encrypted via HTTPS/TLS.
    *   Authentication managed securely by Supabase Auth (JWTs).
    *   Authorization enforced via **Row-Level Security (RLS)** in the database and explicit checks in backend functions.
    *   Input validation (using **Zod**) on all backend endpoints to prevent injection and malformed data.
    *   Secure handling of third-party secrets (e.g., Razorpay keys) using Supabase Secrets or environment variables.
    *   Storage bucket policies to restrict file types and sizes.
*   **Usability:**
    *   Responsive web design (functional and readable on common desktop and mobile screen sizes).
    *   Clear visual feedback for loading states, success messages, and error conditions.
    *   **Explicit Handling for Key Functional Errors:** The system should gracefully handle and inform the user about scenarios such as:
        *   Attempting an action disallowed by current job status (e.g., applying to a non-'Open' job, paying for a non-'AwaitingPayment' job, cancelling an 'InProgress' job).
        *   Attempting an action disallowed by role or ownership (e.g., Connector trying to assign, Creator trying to access another Creator's job details).
        *   Duplicate application attempts.
        *   File upload failures (size limit exceeded, disallowed MIME type).
        *   Payment processing failures (communicated clearly from Razorpay/backend).
        *   Network connectivity issues during critical actions.
    *   Adherence to basic web accessibility standards (WCAG AA baseline where feasible).
*   **Reliability:**
    *   Idempotent design for critical operations like payment verification and webhook handling.
    *   Graceful handling of potential third-party API failures (e.g., Razorpay).
*   **Compliance:**
    *   Adherence to data handling best practices (inspired by GDPR, though formal certification is out of scope).
    *   Leveraging Razorpay's PCI compliance for payment processing (via hosted checkout/elements).

## 6. Constraints & Assumptions

*   **Currency:** The platform will operate exclusively in **Indian Rupees (INR)** for MVP v1.2.1.
*   **Third-Party Dependencies:** Relies on the availability and correct functioning of Supabase services (Auth, DB, Storage, Functions, Realtime) and the Razorpay API.
*   **Deliverables:** Final video work is exchanged via links to external hosting services provided by the Connector in the chat. The platform does not host or validate these final files.
*   **Email Delivery:** Assumes configuration of a third-party email service (e.g., SendGrid, Resend) for transactional emails. Deliverability is dependent on this service.
*   **Development Environment:** Assumes developers will use tools compatible with the tech stack (Node.js, Supabase CLI, Git).

## 7. Known Issues & Potential Pitfalls (Awareness Items)

*   **RLS Complexity:** Incorrect RLS policy implementation could lead to data exposure or denial of legitimate access. Requires careful design and testing.
*   **Payment Idempotency:** Ensuring payment capture and status updates happen exactly once, even if webhooks or callbacks are retried, is critical.
*   **Commission Calculation Logic:** The atomic update of payment status, job status, and recording fee/payout amounts must be robust within a single database transaction.
*   **External Deliverable Verification:** The platform cannot automatically verify the content or quality of work shared via external links. Creators must manually review before paying.
*   **API Rate Limiting:** Both Supabase and Razorpay have API rate limits. High traffic could require implementing backoff/retry logic or exploring rate limit increases.
*   **Time Zone Ambiguity:** Displaying deadlines based solely on UTC or browser local time might cause confusion for users in different time zones. Clear labelling is essential.
*   **Payout Execution:** While calculation is in scope, the actual *transfer* of funds to the Connector is outside the automated scope of this MVP and requires a separate process (manual or future phase).
```

This complete and refined `project_requirements.md` (v1.2.1) should now serve as a much clearer input for the LLM.