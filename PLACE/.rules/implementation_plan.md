Okay, regenerating the complete implementation_plan.md file (version 1.2.1) incorporating the refined detail about using a SQL Trigger for profile creation.

# Creative/Connect Marketplace - Implementation Plan (MVP v1.2.1)

This document outlines a phased implementation plan for building the Creative/Connect Marketplace MVP (Version 1.2.1). It assumes the development team is familiar with the specified tech stack and has access to the related project documentation (`project_requirements.md`, `db_schema.md`, `api_endpoints.md`, `rls_policies.md`, `app_flow.md`, `tech_stack.md`, `frontend_guidelines.md`, `security_guidelines.md`).

**Version:** 1.2.1

**Goal:** To provide a structured sequence of tasks, including setup, development (frontend/backend), integration, validation, and deployment, ensuring all requirements and guidelines are addressed.

---

## Phase 1: Project Setup & Foundation (Week 1 Est.)

1.  **Repository Setup:**
    *   Initialize a Git repository (e.g., on GitHub/GitLab).
    *   Set up project structure: create root directories for `/frontend` and `/supabase`.
    *   Add basic configuration files (`.gitignore`, `README.md`).
2.  **Environment Setup:**
    *   Ensure required Node.js version is installed (Refer to `tech_stack.md`).
    *   Install Supabase CLI globally (`npm install -g supabase@<version>`).
    *   **Validation:** Confirm `node -v` and `supabase --version`.
3.  **Supabase Project Setup:**
    *   Create a new project on Supabase Cloud (or use Supabase Studio for local dev). Note down Project Ref, URL, Anon Key, Service Role Key.
    *   Configure Supabase Secrets (via Dashboard -> Settings -> Vault) for `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and any ESP API keys.
4.  **Local Supabase Environment:**
    *   Navigate to the project root in the terminal.
    *   Run `supabase init` to create the `/supabase` directory structure.
    *   Run `supabase login` and link the local project to the remote Supabase project: `supabase link --project-ref <your-project-ref>`.
    *   Start the local Supabase stack: `supabase start`. This provides local Postgres, Auth, Storage, Functions emulation.
5.  **Database Schema & RLS:**
    *   Create SQL migration files within `/supabase/migrations/` based *strictly* on `db_schema.md` (v1.2.1). Include ENUMs and Tables.
    *   Create a separate SQL migration file (or include in the first) for the RLS policies defined in `rls_policies.md` (v1.2.1), including helper functions if needed.
    *   Apply migrations locally: `supabase db reset` (if starting fresh) or `supabase migration up`.
    *   **Validation:** Use `psql` via `supabase db` commands or a GUI tool (connected to local Supabase Postgres) to verify tables and RLS policies exist.
6.  **Frontend Project Init:**
    *   Navigate to the project root.
    *   Create the React+TypeScript frontend app using Vite: `npm create vite@latest frontend -- --template react-ts`.
    *   `cd frontend` and run `npm install`.
    *   Install core frontend dependencies: `react-router-dom`, `@supabase/supabase-js`, `axios` (optional).
    *   Install Tailwind CSS and its dependencies (`tailwindcss`, `postcss`, `autoprefixer`) and initialize config files (`tailwind.config.js`, `postcss.config.js`). Configure Tailwind `content` paths and base directives in `src/index.css` per `frontend_guidelines.md`.
    *   **Validation:** Run `npm run dev` in `/frontend` and verify the default Vite app loads at `http://localhost:5173`.
7.  **Basic Frontend Setup:**
    *   Initialize Supabase client instance in `/frontend/src/lib/supabaseClient.ts` using Vite environment variables (`.env` file with `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`). Add `.env` to `.gitignore`.
    *   Set up basic routing structure in `App.tsx` using `react-router-dom` based on `frontend_guidelines.md`. Include basic layout components.
    *   **Validation:** Ensure Supabase client initializes without errors in browser console. Basic routes navigate correctly.

## Phase 2: Authentication & Profile Features (Week 2 Est.)

1.  **Backend (Profile Creation Trigger):**
    *   Implement a PostgreSQL **Database Function** designed to be called by a trigger. This function will:
        *   Extract the user ID (`NEW.id`) and role (`NEW.raw_app_meta_data ->> 'role'`) from the trigger context.
        *   Insert a new record into the `public.profiles` table, populating `user_id` and `role`. Handle potential errors gracefully.
    *   Create a PostgreSQL **Database Trigger** on the `auth.users` table that executes the function defined above `AFTER INSERT ON auth.users FOR EACH ROW`.
    *   Ensure this function and trigger are included in a Supabase database migration file (`/supabase/migrations/`).
    *   **Validation:** Sign up a test user via the frontend/Supabase Auth, confirm email (if enabled), and immediately check the `public.profiles` table for the new record with the correct `user_id` and `role` populated from signup metadata. Verify it happens automatically without needing a separate function call.
2.  **Frontend (Auth UI):**
    *   Build Signup page (`/pages/SignupPage.tsx`) with email, password, role selection (Creator/Connector). Call `supabase.auth.signUp` with role in `options.data`. Handle success/error states (display messages).
    *   Build Login page (`/pages/LoginPage.tsx`) with email, password inputs. Call `supabase.auth.signInWithPassword`. Handle success/error states.
    *   Build Password Reset flow pages (using Supabase Auth methods).
3.  **Frontend (Auth Context & Routing):**
    *   Implement `AuthContext` (`/contexts/AuthContext.tsx`) to manage user session state (user object, role, loading status) by subscribing to `supabase.auth.onAuthStateChange`. Ensure role is fetched (e.g., from user metadata or profile) upon auth state change.
    *   Implement Protected Route components (`/components/common/ProtectedRoute.tsx`) using `AuthContext` to guard routes based on authentication status and required role. Apply to relevant routes in `App.tsx`.
    *   Implement basic Navbar/Header showing Login/Signup or User Avatar/Logout based on auth state.
    *   **Validation:** Login redirects correctly. Protected routes block unauthenticated/unauthorized users. Logout works. User role is accessible via context.
4.  **Backend (Profile API):**
    *   Create Supabase Edge Function `update-profile` (`/supabase/functions/update-profile/`) for `PUT /f/v1/users/me/profile`.
    *   Implement JWT verification, role check (Creator/Connector allowed), ownership check (`requesting_profile_id()` or equivalent check against `auth.uid()`).
    *   Use Zod for request body validation (skill tags, portfolio link, avatar url format).
    *   Implement logic to update the user's record in the `public.profiles` table based on their `user_id`.
    *   Return the updated profile data.
    *   **Validation:** Use `curl` or a tool like Postman/Thunder Client to test the endpoint with valid/invalid tokens, roles, and payloads against the local Supabase stack (`supabase functions serve`). Check database updates for the correct user.
5.  **Frontend (Profile Feature):**
    *   Build Profile Setup/Edit page (`/pages/ProfilePage.tsx`). Fetch current profile data if user exists (e.g., via `AuthContext` or a dedicated service call).
    *   Build `ProfileForm` component (`/components/profile/ProfileForm.tsx`) with fields for skill tags (basic tag input), portfolio link, avatar upload (using Supabase Storage JS client for direct upload from browser - get URL on success).
    *   On form submit, call the `update-profile` Edge Function via a service function (`/services/profile.ts`) passing the updated data including the avatar URL if changed. Handle loading/success/error states. Update local state/context if needed upon success.
    *   **Validation:** Complete the first-login profile setup flow. Edit and save profile details later (including changing avatar). Verify changes persist and are reflected in the UI.

## Phase 3: Job Posting & Discovery Features (Week 3-4 Est.)

1.  **Backend (Job APIs):**
    *   Create Supabase Edge Function `jobs` (`/supabase/functions/jobs/`) handling multiple routes defined in `api_endpoints.md`:
        *   `POST /f/v1/jobs`: JWT verification (Role: Creator), Zod validation (budget min/max, deadline, etc.), insert into `jobs` table (set `creator_id` using `requesting_profile_id()`, status 'Open'). Return created job.
        *   `GET /f/v1/jobs`: JWT verification (Role: Connector), parse pagination/filter query params (skills, budget, length, search), implement database query using Supabase client applying filters and RLS, return paginated results including basic creator profile info.
        *   `GET /f/v1/jobs/{jobId}`: JWT verification, use RLS to control access based on role/relationship, fetch job details including creator profile. Return full job data.
    *   **Validation:** Test each route thoroughly using `curl`/Postman against local functions. Verify data insertion, filtering logic, pagination, and RLS enforcement for different roles (Creator viewing own, Connector viewing Open, Admin viewing all).
2.  **Frontend (Creator - Post Job):**
    *   Build Post Job page (`/pages/PostJobPage.tsx`) and `JobForm` component (`/components/jobs/JobForm.tsx`) based on `project_requirements.md` fields. Include attachment upload logic via Supabase Storage.
    *   Implement form submission logic calling `POST /f/v1/jobs` via `jobService.ts`. Handle loading/success/error states. Redirect to `MyJobsPage` or `JobDetailPage` on success.
    *   Build My Jobs page (`/pages/MyJobsPage.tsx`) for Creators to list their jobs (fetch via a dedicated service call filtering by their `creator_id`).
    *   **Validation:** Creator can successfully post a job with all fields and attachments. Job appears correctly in their "My Jobs" list.
3.  **Frontend (Connector - Discover Job):**
    *   Build Job Feed page (`/pages/JobFeedPage.tsx`) calling `GET /f/v1/jobs` via `jobService.ts`.
    *   Implement `JobList` and `JobCard` components (`/components/jobs/`). Display job summaries.
    *   Implement filtering UI (search, skills, budget, length) and pagination controls. Trigger API refetches with appropriate query parameters.
    *   Implement navigation from Job Card to Job Detail page.
    *   Build Job Detail page (`/pages/JobDetailPage.tsx`). Fetch full job details using `GET /f/v1/jobs/{jobId}`. Display all information including Creator profile summary. Conditionally render elements based on user role (e.g., "Apply" button for Connectors).
    *   **Validation:** Connector can view, filter, search, and paginate open jobs. Clicking a job shows correct details.

## Phase 4: Application, Assignment & Workflow (Week 5-6 Est.)

1.  **Backend (Application API):**
    *   Create Edge Function `job-applications` (`/supabase/functions/job-applications/`) handling routes defined in `api_endpoints.md`:
        *   `POST /f/v1/jobs/{jobId}/applications`: JWT verification (Role: Connector), check job status is 'Open', check for duplicate application (unique constraint), Zod validation (cover letter), insert into `job_applications` (status 'Submitted', connector_id from `requesting_profile_id()`). Trigger notification. Return created application.
        *   `GET /f/v1/jobs/{jobId}/applications`: JWT verification (Role: Creator), check ownership of `jobId` via RLS/explicit check, fetch applications joining with `profiles` data. Return paginated list.
    *   **Validation:** Test routes locally. Connector can apply once per open job. Creator can view applications only for their job. RLS prevents cross-access. Check notification creation.
2.  **Backend (Job Status API):**
    *   Create Edge Function `job-status` (`/supabase/functions/job-status/`) handling `PUT /f/v1/jobs/{jobId}/status`.
    *   Implement JWT verification. Use Zod to validate request body (`status` enum, `assigned_connector_id` when needed).
    *   Implement complex authorization logic based on target status and current job state:
        *   'Assigned': Check role=Creator, ownership, current status=Open, require `assigned_connector_id` in body. Update job, **create chat thread** between Creator and Connector, trigger notifications.
        *   'InProgress': Check role=Connector, `assigned_connector_id` must match `requesting_profile_id()`, current status=Assigned. Update job.
        *   'AwaitingPayment': Check role=Connector, `assigned_connector_id` match, current status=InProgress. Update job, trigger notification.
        *   'Cancelled': Check role=Creator, ownership, current status=Open OR Assigned. Update job, trigger notification if was assigned.
    *   Return updated job object.
    *   **Validation:** Test all valid and invalid status transitions for both roles locally using `curl`/Postman. Verify database updates and side effects (chat creation, notifications). Check authorization logic rigorously.
3.  **Frontend (Connector - Apply):**
    *   On `JobDetailPage`, show "Apply Now" button conditionally (Job 'Open', user is Connector, hasn't already applied - fetch application status or check locally).
    *   Implement application modal/form with optional cover letter.
    *   On submit, call `POST /f/v1/jobs/{jobId}/applications` via `applicationService.ts`. Handle success/error, update UI state (e.g., disable button, show "Applied" status).
    *   Build "My Applications" page (`/pages/ApplicationsPage.tsx`) for Connectors to list jobs they applied to (requires a service call, perhaps joining jobs/applications).
    *   **Validation:** Connector can apply to an open job. Button state updates correctly. Application appears in "My Applications". Attempting to apply twice fails gracefully.
4.  **Frontend (Creator - Review/Assign):**
    *   On `JobDetailPage` for Creators, add "Applicants" tab/section (visible if job has applicants). Call `GET /f/v1/jobs/{jobId}/applications`.
    *   Display list of applicants using `ApplicantCard` component (`/components/jobs/ApplicantCard.tsx`).
    *   Implement "Assign" button on each card (enabled only if job status is 'Open'). Show confirmation modal.
    *   On confirm, call `PUT /f/v1/jobs/{jobId}/status` with `status: 'Assigned'` and connector ID via `jobService.ts`. Handle success/error, update UI to reflect assignment (e.g., change job status display, highlight assigned user, disable further assignment).
    *   **Validation:** Creator can view applicants and assign one. Job status updates. UI reflects the assigned state.
5.  **Frontend (Connector - Workflow):**
    *   On `JobDetailPage` for assigned Connectors, show relevant action buttons based on status:
        *   If status 'Assigned': Show "Start Work" button -> calls status update endpoint to 'InProgress'.
        *   If status 'InProgress': Show "Submit Work" button -> calls status update endpoint to 'AwaitingPayment'.
    *   Update UI dynamically based on job status changes (potentially via fetching data again or updating local state upon successful API call).
    *   **Validation:** Assigned Connector can successfully transition the job through 'InProgress' and 'AwaitingPayment' using the UI buttons.

## Phase 5: Chat & Notifications (Week 7 Est.)

1.  **Backend (Chat APIs):**
    *   Create Edge Function `chats` (`/supabase/functions/chats/`) handling routes defined in `api_endpoints.md`:
        *   `GET /f/v1/chats`: JWT verification, fetch chats where user is participant, join with other participant profile, potentially get unread count (requires efficient query). Return paginated list.
        *   `GET /f/v1/chats/{chatId}/messages`: JWT verification, check participation via RLS, fetch messages ordered by time, potentially join sender profile info. Return paginated list.
        *   `POST /f/v1/chats/{chatId}/messages`: JWT verification, check participation via RLS, Zod validation (content OR attachment_url), insert message, update `chats.last_message_at`, trigger Realtime event, trigger notification. Return created message.
    *   Ensure 'Assign' logic in `job-status` function reliably creates the chat thread using `user_one_id = creator_id`, `user_two_id = assigned_connector_id`.
    *   **Validation:** Test chat listing, message fetching, message sending locally. Verify chat auto-creation upon assignment. Test RLS for participation checks. Check `last_message_at` updates.
2.  **Backend (Notification APIs & Logic):**
    *   Create Edge Function `notifications` (`/supabase/functions/notifications/`) handling routes defined in `api_endpoints.md`:
        *   `GET /f/v1/notifications`: JWT verification, fetch user's notifications (`user_id = requesting_profile_id()`), paginate. Return list + unread count.
        *   `PUT /f/v1/notifications/mark-read`: JWT verification, Zod validation (IDs or mark_all), update `is_read` flag only for user's own notifications (`WHERE user_id = ...`). Return success/count.
    *   Implement internal logic (e.g., helper functions or direct inserts) within other Edge Functions (`job-applications`, `job-status`, `chats`, `payments`) to create notification records in the `notifications` table upon relevant events. Ensure correct `user_id`, `type`, `content`, `entity_type`, and `entity_id` are set.
    *   Implement basic email sending logic (using ESP SDK/API via Supabase Secrets) potentially triggered after notification record creation or within the event-handling logic itself.
    *   **Validation:** Test notification listing and marking as read locally. Verify notification records are created correctly in the database upon relevant actions (apply, assign, submit, pay, message, cancel). Test email sending using test email addresses and check formatting.
3.  **Frontend (Chat UI):**
    *   Build Chat List page (`/pages/ChatListPage.tsx`) calling `GET /f/v1/chats` via `chatService.ts`. Display list, potentially showing other participant's avatar/name and last message timestamp/snippet.
    *   Build Chat page (`/pages/ChatPage.tsx`) calling `GET /f/v1/chats/{chatId}/messages` initially via `chatService.ts`.
    *   Implement `MessageList`, `MessageBubble`, `MessageInput` components (`/components/chat/`). Include file attachment upload logic in input using Supabase Storage.
    *   Implement message sending via `POST /f/v1/chats/{chatId}/messages` using `chatService.ts`.
    *   Implement Supabase Realtime subscription (`supabase.channel('chat:' + chatId).on(...)` or similar) to listen for new messages in the *currently viewed* chat and append them dynamically to the UI. Handle subscription setup/teardown correctly.
    *   **Validation:** User can navigate to their chats (available only after assignment). Can view message history. Can send/receive text messages and file attachments in real-time within an open chat window.
4.  **Frontend (Notifications UI):**
    *   Implement Notification indicator (unread count badge) in the main layout (e.g., Navbar). This might use a `NotificationContext` that periodically fetches the count or updates via Realtime if implemented.
    *   Build Notifications page (`/pages/NotificationsPage.tsx`) calling `GET /f/v1/notifications` via `notificationService.ts`. Display list using `NotificationItem` component.
    *   Implement "Mark All Read" button calling the PUT endpoint.
    *   Implement marking individual notifications as read upon interaction (e.g., clicking them navigates to the entity - requires linking logic - and calls the PUT endpoint for that ID).
    *   **Validation:** Unread count appears and updates (e.g., on page load or new notification). Notifications list displays correctly. Marking as read works for single and all notifications. Clicking a notification navigates appropriately (if implemented).

## Phase 6: Payment Integration (Week 8 Est.)

1.  **Backend (Payment APIs):**
    *   Create Edge Function `payments` (`/supabase/functions/payments/`) handling routes defined in `api_endpoints.md`:
        *   `POST /f/v1/payments/create-razorpay-order`: JWT verification (Role: Creator, Job Owner), check job status ('AwaitingPayment'), call Razorpay Orders API using secrets, create `payments` record (status 'Created'), return order details.
        *   `POST /f/v1/payments/verify-signature`: JWT verification (Role: Creator), Zod validation, verify Razorpay signature using webhook secret, **call Razorpay capture API if needed**, update `payments` record (status 'Captured', set payment_id/sig, calculate/store `platform_fee` & `connector_payout`), update `jobs` status ('Paid'). **Use DB transaction for atomicity.** Trigger notifications. Return success/failure.
        *   `GET /f/v1/payments/history`: JWT verification, fetch payments based on user role (Creator/Connector) filtering by ID. Return paginated list.
    *   Create Edge Function `razorpay-webhook` (`/supabase/functions/razorpay-webhook/`) for `POST /f/v1/webhooks/razorpay`: **Verify `X-Razorpay-Signature` FIRST**. Handle events (`payment.captured`, `payment.failed`) idempotently (check current status before updating).
    *   **Validation:** Test order creation, signature verification (using Razorpay test mode credentials/signatures), history endpoint locally. Ensure fee/payout calculation is correct. Test webhook handler with mock payloads and signature verification logic. Ensure atomic updates work and webhooks handle events correctly even if `verify-signature` already processed it.
2.  **Frontend (Payment Flow):**
    *   On `JobDetailPage` for Creators (job status 'AwaitingPayment'), show "Pay Now" button.
    *   On click, call `POST /f/v1/payments/create-razorpay-order` via `paymentService.ts`. Handle loading state.
    *   On success, use the returned `razorpay_order_id`, amount, and key ID (`VITE_RAZORPAY_KEY_ID`) to initialize and open the Razorpay Checkout widget/modal. Pass necessary options (callback URL, prefill info).
    *   Implement the Razorpay success callback handler function provided during checkout initialization. This function receives `razorpay_payment_id`, `razorpay_order_id`, `razorpay_signature`.
    *   In the callback handler, call `POST /f/v1/payments/verify-signature` via `paymentService.ts` sending the received payment details. Handle loading state.
    *   Handle success from verification (show confirmation message, update UI - e.g., refetch job details to show 'Paid' status) and failure (show error message).
    *   Build Payment History page (optional for MVP, but API exists) (`/pages/PaymentHistoryPage.tsx`).
    *   **Validation:** Test the full payment flow using Razorpay test mode. Ensure widget opens, payment succeeds in test mode, callback is triggered, verification call is made, and job/payment statuses update correctly in the UI and database. Test payment failure scenarios.

## Phase 7: Admin Views & Final Polish (Week 9 Est.)

1.  **Backend (Admin APIs):**
    *   Create Edge Function `admin` (`/supabase/functions/admin/`) handling **read-only** routes defined in `api_endpoints.md`:
        *   `GET /f/v1/admin/users`: JWT verification (Role: Admin), fetch users (join profiles/auth), implement pagination/filtering. Return list.
        *   `GET /f/v1/admin/jobs`: JWT verification (Role: Admin), fetch jobs (join creator/connector info), implement pagination/filtering. Return list.
    *   Ensure RLS policies correctly allow Admin SELECT access and underlying tables are indexed for filtering.
    *   **Validation:** Test admin endpoints locally using an Admin role JWT. Verify filtering/pagination work as expected. Ensure no modification capabilities are exposed.
2.  **Frontend (Admin UI):**
    *   Build Admin Users page (`/pages/AdminUsersPage.tsx`) calling `GET /f/v1/admin/users` via `adminService.ts`. Display data in a reusable table component (`/components/admin/UserTable.tsx`?) with filtering/pagination controls. **Ensure no edit/delete controls.**
    *   Build Admin Jobs page (`/pages/AdminJobsPage.tsx`) calling `GET /f/v1/admin/jobs` via `adminService.ts`. Display data in a reusable table component (`/components/admin/JobTable.tsx`?) with filtering/pagination controls. **Ensure no edit/delete controls.**
    *   Add links to these pages in the Admin dashboard/layout, guarded by role check.
    *   **Validation:** Admin user can log in and view user/job lists correctly. Filtering works. Pagination works. No modification options are visible/functional.
3.  **Final Polish:**
    *   Review UI/UX consistency across the application according to `frontend_guidelines.md`.
    *   Refine loading states (use consistent spinners/skeletons) and error messages (user-friendly).
    *   Perform cross-browser testing (latest Chrome, Firefox, Safari) and responsive testing (mobile, tablet, desktop views).
    *   Address any remaining `// TODO:` comments or minor bugs identified during development.
    *   Review code against `frontend_guidelines.md` and `security_guidelines.md`. Ensure proper typing, linting, formatting.

## Phase 8: Deployment & Testing (Week 10 Est.)

1.  **Prepare Supabase Production Project:**
    *   Ensure Production Supabase project exists and is linked (`supabase link --project-ref <prod-ref>`).
    *   Apply all database migrations to production: `supabase db push --linked` (or via CI/CD pipeline). **Verify schema and RLS carefully.**
    *   Configure Production Supabase Secrets (Razorpay Live Keys, ESP Keys, Webhook Secret).
    *   Configure Production Supabase Auth settings (Site URL, Redirect URLs, disable email confirmations if desired post-testing, customize email templates).
    *   Configure Production Supabase Storage buckets and policies (MIME types, size limits, access controls).
2.  **Deploy Backend:**
    *   Deploy all Edge Functions to production: `supabase functions deploy --all --linked` (or via CI/CD pipeline).
3.  **Configure Frontend Build:**
    *   Set up environment variables (`.env.production`) for production pointing to the Production Supabase project URL/Anon Key and Production Razorpay Key ID.
4.  **Deploy Frontend:**
    *   Build the optimized frontend application: `npm run build` in `/frontend`.
    *   Deploy the contents of `/frontend/dist` to a hosting provider (e.g., Vercel, Netlify). Configure custom domain names, HTTPS.
5.  **End-to-End Testing (Staging/Production):**
    *   Perform thorough E2E testing on the deployed environment(s).
    *   Test all user flows (Signup, Login, Job Post, Apply, Assign, Chat, Submit, Pay, Cancel) for both Creator and Connector roles.
    *   Test Admin read-only views.
    *   Test payment flow with **Razorpay Live/Test mode carefully** on the deployed environment.
    *   Test error handling scenarios (invalid inputs, unauthorized access, server errors).
    *   Test email notifications are being sent to correct addresses with correct content.
    *   Test responsiveness and cross-browser compatibility on deployed site.
6.  **Security Review:** Perform final checks against `security_guidelines.md` on the deployed environment. Check headers, RLS effectiveness (attempt unauthorized actions).
7.  **Launch:** Monitor application logs (Supabase function logs, frontend error reporting if set up) and performance post-launch. Have incident response plan basics in place.

---

This implementation plan provides a structured approach with integrated validation steps. Timelines are estimates and require adjustment based on team velocity and encountered complexities. Continuous integration and regular testing throughout each phase are highly recommended.


This completes the generation of the individual documentation files based on our refined understanding. You should now have a comprehensive set of .md files (project_requirements.md, db_schema.md, api_endpoints.md, rls_policies.md, app_flow.md, tech_stack.md, frontend_guidelines.md, security_guidelines.md, implementation_plan.md) suitable for use with your AI IDE (like Cursor) or for guiding human developers. Remember to place them in your project structure and reference them using @filename.md in your prompts.