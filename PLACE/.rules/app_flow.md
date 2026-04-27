# Creativev1.2.1), detailing the journey for both Creator and Connector roles based on the refined requirements.

**Version:** 1.2.1

---

## 1. Onboarding and Authentication

*   **Landing/Connect Marketplace - Application Flow Document (MVP v1.2.1)

This document details the typical user flows and page transitions within the Creative/Connect Marketplace application for MVP v1.2.1, based on the defined requirements Page:** A new visitor arrives at the main landing page. They see clear options to "Log In" or "Sign Up".
, database schema, and API endpoints.

---

## 1. Onboarding and Sign-In/Sign-Up*   **Sign Up:**
    *   User clicks "Sign Up".
    *   A form appears (

*   **Entry Point:** A new visitor arrives at the landing page.
*   **Options:** The landingpowered by Supabase Auth) asking for:
        *   Email Address
        *   Password (with confirmation)
        * page presents options to "Log In" or "Sign Up".
*   **Sign Up Flow:**
    1   Role Selection: Radio buttons or dropdown for **"Creator"** or **"Connector"**.
    *   User submits the.  User clicks "Sign Up".
    2.  A form appears requesting: Email Address, Password, Role form. Supabase Auth handles the initial user creation.
    *   User receives a confirmation email. Clicking the link verifies Selection (**Creator** or **Connector**).
    3.  User submits the form. Frontend calls Supabase Auth ` their email address.
    *   Upon first successful verification/login, the backend (via trigger or initial function callsignUp` function, passing email, password, and selected role in metadata.
    4.  User receives a confirmation email) creates a corresponding record in the `public.profiles` table with the selected `role` and the `user_id` linked from Supabase Auth.
    5.  User clicks the confirmation link in the email, verifying their address. Sup to the `auth.users` record.
*   **Profile Setup (First Login):**
    *   Afterabase Auth marks the user as confirmed. (A backend trigger or function might create the corresponding `profiles` record upon user the first login post-verification, the user is redirected to a dedicated profile setup page.
    *   **Creators confirmation, associating the `user_id` and `role`).
    6.  Upon first successful login after confirmation:** Fill in basic business/personal details (exact fields TBD based on profile structure).
    *   **Connectors, the user is redirected to a dedicated Profile Setup/Onboarding page.
*   **Profile Setup (First Login):**:** Fill in required/optional fields: Skill Tags (using a basic tag input), Portfolio Link (URL), and Upload
    *   **Creators:** Fill in basic business/personal details (exact fields TBD).
    *   **Connect Profile Picture (widget enforcing 2MB limit, allowed types).
    *   User clicks "Save Profile". Frontendors:** Fill in skill tags (basic tag input), portfolio URL, and upload a profile picture (frontend handles upload to Supabase Storage calls `PUT /f/v1/users/me/profile`.
    *   On success, the user is redirected to their main dashboard.
*   **Log In:**
    *   User clicks "Log In".
    *, gets URL, max 2MB enforced).
    *   User clicks "Save Profile". Frontend calls `PUT /f/   A form appears asking for Email Address and Password.
    *   User submits. Supabase Auth verifies credentials.
    *v1/users/me/profile` with the collected data.
    *   On success, the user is redirected to their role-specific Main Dashboard.
*   **Log In Flow:**
    1.  User clicks "Log In".
       On success, the user is redirected to their main dashboard.
    *   If profile setup was incomplete, they2.  A form appears requesting Email Address and Password.
    3.  User clicks "Forgot Password?" link if might be redirected there first.
*   **Forgot Password:**
    *   User clicks "Forgot Password" on the login screen.
    *   Enters their registered email address.
    *   Receives a password reset email from needed, enters email, receives a password reset email from Supabase Auth, and follows the reset flow.
    4 Supabase Auth.
    *   Follows link to set a new password.
*   **Log Out:**.  User submits the login form. Frontend calls Supabase Auth `signInWithPassword`.
    5.  On success, the user is redirected:
        *   If profile setup is incomplete (first login), redirect to Profile Setup page.
        *
    *   A "Logout" button is consistently available (e.g., in a user avatar dropdown menu in the header).
    *   Clicking Logout clears the user's session (via Supabase Auth client) and redirects them   If profile setup is complete, redirect to the role-specific Main Dashboard.
*   **Log Out:**
     to the landing page.

---

## 2. Main Dashboards & Navigation

*   **Role-Specific1.  User clicks a "Logout" button (usually in a user menu/avatar dropdown).
    2.  Frontend calls Supabase Auth `signOut`.
    3.  Session is cleared, and the user is redirected back to the landing Dashboards:** After login, users land on a dashboard tailored to their role:
    *   **Creator Dashboard:** page.

---

## 2. Main Dashboard / Home Page

*   **Access:** Reached after successful login Displays a summary of their posted jobs (counts by status: Open, Assigned, etc.), possibly recent activity, and features a prominent **"Post a New Job"** button.
    *   **Connector Dashboard:** Displays the **" (and profile completion). The view depends on the user's role.
*   **Creator Dashboard:**
    *   Displays a summary or list of jobs posted by the Creator ("My Jobs").
    *   Shows job statuses (OpenJob Feed"** – a list of currently 'Open' jobs presented as cards. Includes search and filtering controls (Skills, Assigned, InProgress, etc.).
    *   Features a prominent "Post a New Job" button.
    , Budget Range, Length).
*   **Navigation:** A persistent navigation element (e.g., sidebar or header*   Sidebar/Navigation includes links to: My Jobs, Applicants (potentially per job), Messages, Notifications, Profile, Settings. nav) provides access to key sections based on role:
    *   **Creator:** My Jobs, Applicants (possibly
*   **Connector Dashboard:**
    *   Displays the "Job Feed" - a list of currently 'Open' jobs per-job), Messages, Notifications, Profile, Settings.
    *   **Connector:** Job Feed, My Applications, Messages, Notifications, Profile, Settings.
    *   **Admin:** User List, Job List.
*   **Header Elements posted by Creators.
    *   Includes search functionality and filters (Skill Tags, Budget Min/Max, Job Length).
    :** Common header elements include:
    *   Application Logo/Name.
    *   Unread Notification Count (e*   Job listings are presented in a card format, showing key details.
    *   Pagination controls for navigating the job feed.g., bell icon with badge).
    *   User Avatar Dropdown: Links to Profile, Settings, Logout.
    *   Sidebar/Navigation includes links to: Job Feed, My Applications, Messages, Notifications, Profile, Settings.
*   **Admin Dashboard:**
    *   Displays links to "User List" and "Job List".
    *   .

---

## 3. Core Workflow: Job Lifecycle

### 3.1. Job Posting (Creator)Sidebar/Navigation includes these links, Profile, Settings, Logout.
    *   **Strictly read-only views.**


1.  **Initiate:** Creator clicks "Post a New Job" from their dashboard.
2.  **Form Page:** Redirected to a job creation form page.
3.  **Fill Form:** Creator enters job details: Title*   **Common Elements (All Roles):**
    *   Header/Navigation bar with site logo/name.
    *, Description, Length Category, **Budget Min/Max** (INR), Deadline (using date/time picker), Required Skill Tags   User avatar/menu with quick links to Profile and Logout.
    *   Notification indicator (e.g., bell icon) potentially showing an unread count.

---

## 3. Core Workflow: Job Posting to Payment

### (basic tag input), optionally uploads Attachments (briefs, assets – frontend uploads to Supabase Storage first, gets 3.1 Creator: Post a New Job

1.  From the Creator Dashboard, click "Post a New Job".
 URLs).
4.  **Submit:** Creator clicks "Submit Job".
5.  **API Call:** Frontend sends2.  User is navigated to the Job Posting Form page.
3.  Creator fills in the required fields: job data (including attachment URLs) via `POST /f/v1/jobs`.
6.  **Backend Processing Title, Description, Length Category, Budget Min, Budget Max, Deadline, Required Skills (basic tag input), optionally uploads Attach:** Edge function validates data, verifies user is a Creator, inserts record into `jobs` table with `status: 'Open'`,ments (frontend uploads to storage, collects URLs).
4.  Creator clicks "Submit Job".
5.  Frontend makes `creator_id` set.
7.  **Redirect & Feedback:** On success, Creator is redirected back to a `POST /f/v1/jobs` request with the form data (including attachment URLs).
6.   their "My Jobs" list page. A success toast message is displayed. The new job appears in the list.

### 3On success (201 Created response):
    *   Show a success notification/toast message.
    *.2. Job Discovery (Connector)

1.  **Navigate:** Connector accesses the "Job Feed" from their dashboard or   Redirect the Creator back to their "My Jobs" list on the dashboard, where the new job appears with status 'Open'. navigation.
2.  **API Call (Initial Load):** Frontend calls `GET /f/v1/

### 3.2 Connector: Discover and Apply for a Job

1.  From the Connector Dashboard (Job Feed), browsejobs` (with default pagination) to load initial 'Open' jobs.
3.  **Display Feed:** Job the list of 'Open' jobs.
2.  Use search and filters (skills, budget, length) to refine feed displays 'Open' jobs as cards, showing key info (Title, Budget Range, Skills, Creator info snippet). Pagination the list. Frontend makes `GET /f/v1/jobs` requests with relevant query parameters.
3. controls are visible.
4.  **Filter/Search (Optional):** Connector uses search bar or filter panel (  Click on a job card to view details. User is navigated to the Job Detail page (`/jobs/{jobId}`).
4.  The Job Detail page displays full job information (fetched via `GET /f/v1/jobs/{jobIdSkills, Budget Range, Length). Frontend makes new `GET /f/v1/jobs` calls with corresponding query parameters. Feed}`), including description, budget, deadline, skills, attachments, and Creator's public profile summary.
5. updates dynamically.
5.  **View Job Details:** Connector clicks on a job card.
6.  **Job  If the job status is 'Open' and the Connector has not already applied, an "Apply Now" button is visible Detail Page:** User is navigated to `/jobs/{jobId}`. Frontend calls `GET /f/v1/.
6.  Connector clicks "Apply Now".
7.  A modal or form appears to enter an optional Coverjobs/{jobId}`. Page displays full job details, description, attachments, deadline (potentially converted to local time with Letter (max 500 chars).
8.  Connector submits the application. Frontend makes a `POST /f/v1/jobs/{jobId}/applications` request with the cover letter.
9.  On success (201 Created response UTC label), Creator profile summary.
7.  **Apply Button:** If the job is 'Open' and the Connector):
    *   Show a success notification/toast.
    *   Close the modal/form.
    * hasn't applied yet, an "Apply Now" button is visible.

### 3.3. Job Application (Connector)

1.  **Initiate:** Connector clicks "Apply Now" on the Job Detail page.
2.  **   Update the Job Detail page UI to indicate application submitted (e.g., disable Apply button, show status).
    *Application Modal:** A modal dialog appears, allowing the Connector to enter an optional `cover_letter` (max 500   The application appears in the Connector's "My Applications" list.
    *   A notification is generated for the Creator (` chars).
3.  **Submit Application:** Connector clicks "Submit Application" in the modal.
4.  new_app`).

### 3.3 Creator: Review Applicants and Assign Job

1.  Creator receives a notification about**API Call:** Frontend sends application data via `POST /f/v1/jobs/{jobId}/applications`.
5. a new application or navigates to their "My Jobs" list.
2.  Creator clicks on a specific job  **Backend Processing:** Edge function validates data, verifies user is a Connector, checks job is 'Open', checks for duplicate application posting to view its details page (`/jobs/{jobId}`).
3.  Creator navigates to an "Applicants" tab, inserts record into `job_applications` table with `status: 'Submitted'`. Creates a notification for the Creator.
6.  **Feedback & Redirect:** Modal closes. A success toast message appears. The "Apply Now" button/section on the Job Detail page.
4.  Frontend fetches the list of applicants via `GET /f/v1/jobs/{jobId}/applications`.
5.  The list displays applicant cards showing Connector name, profile picture, skills, portfolio link (if available), cover letter, and application date.
6.  Creator reviews the applicants.
7. on the job detail page might change to "Application Submitted". User might be redirected to their "My Applications" page, where the new application is listed.

### 3.4. Applicant Review (Creator)

1.  **Navigate:** Creator goes to their "My Jobs" list and clicks on a specific job posting.
2.  **Job Detail View  Creator clicks the "Assign" button on the desired applicant's card.
8.  A confirmation modal appears ("Are you sure you want to assign this job to [Connector Name]?").
9.  Creator confirms. Frontend makes a `PUT /f/v1/jobs/{jobId}/status` request with payload `{ "status": "Assigned", "assigned_connector_id": "selected-connector-uuid" }`.
10. On success (200 OK response):
    *   Show a success notification/toast.
    *   Update the Job Detail page UI (Creator):** Navigated to `/jobs/{jobId}`. Page shows job details.
3.  **View Applicants:** Creator clicks on an "Applicants" tab or link associated with the job.
4.  **API Call:** Frontend calls `GET /f/v1/jobs/{jobId}/applications`.
5.  **Display Applicants:** A list or grid of applicant cards is displayed, showing each Connector's profile picture, name, skills, portfolio link (if to reflect the 'Assigned' status and show the assigned Connector.
    *   The "Applicants" list UI might change (e.g., highlighting assigned, disabling further assignment).
    *   Notifications are generated for the Creator and the assigned Connector (`job_assigned`).
    *   **A chat thread is automatically created** between the Creator and the assigned Connector provided), cover letter message, and application date.
6.  **Assign Button:** Each applicant card has an "Assign" button.

### 3.5. Job Assignment (Creator)

1.  **Initiate:** Creator reviews applicants and clicks the "Assign" button on the chosen Connector's card.
2.  **Confirmation Modal:** A confirmation modal appears by the backend.

### 3.4 Connector: Manage Assigned Job and Submit Work

1.  Connector receives a "Job Assigned" notification or sees the updated status in their "My Applications" list.
2.  Connector ("Are you sure you want to assign this job to [Connector Name]?").
3.  **Confirm Assignment:** Creator clicks "Confirm".
4.  **API Call:** Frontend calls `PUT /f/v1/jobs navigates to the Job Detail page (`/jobs/{jobId}`).
3.  The page now shows the status as/{jobId}/status` with payload `{ "status": "Assigned", "assigned_connector_id": "selected 'Assigned'. Buttons like "Start Work" might appear.
4.  Connector clicks "Start Work" (optional-connector-uuid" }`.
5.  **Backend Processing:** Edge function verifies user is the Creator owner, checks job is step, or assumed). Frontend calls `PUT /f/v1/jobs/{jobId}/status` with payload 'Open', updates the `jobs` record `status` to 'Assigned' and sets `assigned_connector_id`. `{ "status": "InProgress" }`. The job status updates.
5.  Connector performs the video editing work ** Creates notifications for both Creator and assigned Connector. **Crucially, it also triggers the automatic creation of a chat thread** between the Creator and the assigned Connector in the `chats` table.
6.  **Feedback & Update:** Modal closes. Successoff-platform**.
6.  Connector uploads the final deliverables to an external service (Google Drive, Dropbox, etc.) toast message. The job detail page updates to reflect the 'Assigned' status, potentially highlighting the assigned Connector. The Creator is and gets shareable links.
7.  Connector navigates to the automatically created Chat page (`/chat/{chatId}`) for this job/Creator.
8.  Connector sends messages in the chat, including the **external links** to likely still on the job detail page or applicant list view.

### 3.6. Job Execution & Submission (Ass the deliverables. Frontend uses `POST /f/v1/chats/{chatId}/messages`.
9.  Afterigned Connector)

1.  **Notification:** Assigned Connector receives an in-app/email notification about the assignment.
 sharing links, Connector navigates back to the Job Detail page (`/jobs/{jobId}`).
10. Connector clicks2.  **Navigate:** Connector goes to "My Applications" or directly to the `/jobs/{jobId}` page a dedicated **"Submit Work"** button.
11. Frontend makes a `PUT /f/v1/jobs/{jobId}/status` request with payload `{ "status": "AwaitingPayment" }`.
12 for the assigned job. The job status shows 'Assigned'.
3.  **Start Work (Optional Status Change):** Connector may optionally click a "Start Work" button.
    *   **API Call:** Frontend calls `PUT /. On success (200 OK response):
    *   Show a success notification/toast.
    *   Update the Job Detail page UI to reflect 'AwaitingPayment' status.
    *   A notification is generated for the Creator (`work_submitted`).

### 3.5 Creator: Review Work and Initiate Payment

1.  Creator receives a "Workf/v1/jobs/{jobId}/status` with payload `{ "status": "InProgress" }`.
    *   **Backend/UI:** Status updates to 'InProgress'.
4.  **Work Offline:** Connector performs the video editing work using their own tools, off-platform.
5.  **Share Deliverables:** Connector uploads final files Submitted" notification or sees the job status updated to 'AwaitingPayment' on their dashboard/job list.
2.  Creator navigates to the Chat page (`/chat/{chatId}`) to find the deliverable links shared by the Connector.
3.  Creator reviews the work using the external links.
4.  If satisfied, Creator navigates to the Job Detail page to an external service (Google Drive, Dropbox, etc.).
6.  **Communicate Links:** Connector navigates to the "Messages" section, finds the automatically created chat thread with the Creator for this job, and pastes the shareable links to (`/jobs/{jobId}`). The status is 'AwaitingPayment'.
5.  A "Pay Now" button is visible. Creator clicks it.
6.  Frontend makes a `POST /f/v1/payments/create- the deliverables in the chat. Sends the message (`POST /f/v1/chats/{chatId}/messages`).
7.  **Submit Work (Formal Action):** After sharing links, Connector navigates back to the job detail page (`razorpay-order` request with payload `{ "job_id": "job-uuid" }`.
7.  /jobs/{jobId}`).
8.  **Initiate Submission:** Connector clicks a dedicated **"Submit Work forOn success, the backend returns the `razorpay_order_id`, `amount` (in paisa), and internal Review"** button.
9.  **API Call:** Frontend calls `PUT /f/v1/jobs `payment_id`.
8.  Frontend initializes and opens the Razorpay Checkout widget using the received `razorpay/{jobId}/status` with payload `{ "status": "AwaitingPayment" }`.
10. **_order_id` and amount.
9.  Creator completes the payment steps within the Razorpay widget.

Backend Processing:** Edge function verifies user is the assigned Connector, checks job is 'InProgress' (or 'Assigned'### 3.6 Payment Completion and Verification

1.  Upon successful payment within Razorpay Checkout, Razorpay calls if 'InProgress' step is skipped), updates status to 'AwaitingPayment'. Creates notification for the Creator.
1 a success handler function provided by the frontend, passing `razorpay_payment_id`, `razorpay_order_id1. **Feedback:** Success toast. Job detail page updates status to 'AwaitingPayment'.

### 3.7`, and `razorpay_signature`.
2.  Frontend makes a `POST /f/v1/. Review and Payment (Creator)

1.  **Notification:** Creator receives an in-app/email notification thatpayments/verify-signature` request with these details, plus the internal `payment_id` stored earlier.
3. work has been submitted for review.
2.  **Navigate:** Creator goes to the relevant job detail page (`/jobs/{job  Backend verifies the signature using the Razorpay secret.
4.  If verification is successful:
    *   BackendId}`). Status shows 'AwaitingPayment'.
3.  **Review:** Creator accesses the chat, clicks the links provided by captures the payment via Razorpay API (if needed, depending on setup).
    *   Backend updates the `payments` record ( the Connector, and reviews the deliverables offline.
4.  **Initiate Payment:** Once satisfied, Creator clicks the **status `Captured`, adds IDs/signature, calculates fee/payout).
    *   Backend updates the `jobs` record status"Approve and Pay Now"** button on the job detail page.
5.  **API Call (Create Order):** Frontend calls `POST /f/v1/payments/create-razorpay-order` with `{ to `Paid` (within a DB transaction).
    *   Backend generates notifications for Creator and Connector (`payment_success`).
    *   Backend returns a success response (200 OK) to the frontend.
5.  Frontend receives "job_id": "job-uuid" }`.
6.  **Backend Processing:** Edge function validates job state the success response.
    *   Show a "Payment Successful" confirmation message/page.
    *   Update, user ownership, calculates amount (e.g., from `budget_max`), calls Razorpay Orders API, creates a `payments` record (status 'Created'), returns `razorpay_order_id` and amount.
7.  ** the Job Detail page UI to reflect 'Paid' status.
6.  (Asynchronously) Razorpay sends webhookRazorpay Checkout:** Frontend uses the `razorpay_order_id` to initialize and open the Razorpay Checkout widget/ events (e.g., `payment.captured`) to `POST /f/v1/webhooks/razormodal.
8.  **Complete Payment:** Creator enters payment details within the Razorpay widget.
9.  **Razorpay`. The backend verifies the webhook signature and handles the event idempotently (logging, potentially updating status if the primary flow failed for some reason).

### 3.7 Creator: Cancel Job (Alternative Flow)

1.  Creator navigpay Callback:** Upon successful payment within Razorpay, the widget invokes a success callback function in the frontend, providing `razorpay_payment_id`, `razorpay_order_id`, and `razorpay_signature`.
10ates to the detail page of a job they own that is in 'Open' or 'Assigned' status.
2.. **API Call (Verify):** Frontend immediately calls `POST /f/v1/payments/verify-signature` with  A "Cancel Job" button is visible. Creator clicks it.
3.  A confirmation modal appears ("Are you sure you want to cancel this job?").
4.  Creator confirms. Frontend makes a `PUT /f/v1/jobs/{ the details received from Razorpay callback.
11. **Backend Processing (Verify):** Edge function verifies the signaturejobId}/status` request with payload `{ "status": "Cancelled" }`.
5.  On success (, finds the corresponding 'Created' payment record, captures the payment via Razorpay API (if needed), updates the `payments` record200 OK response):
    *   Show success notification/toast.
    *   Update Job Detail UI (status 'Captured', adds IDs/signature, calculates fee/payout), updates the `jobs` record status to ' to show 'Cancelled' status. Buttons for further actions (Assign, Pay etc.) are hidden/disabled.
    *Paid'. This occurs within a database transaction. Creates notifications for both users.
12. **Feedback:** Payment widget   If the job was 'Assigned', a notification (`job_cancelled`) is sent to the previously assigned Connector.

 closes. Frontend displays a success confirmation message/page. Job detail page updates status to 'Paid'.

### 3.8---

## 4. Other Key Flows

### 4.1 Viewing/Sending Chat Messages

1.  User Job Cancellation (Creator)

1.  **Navigate:** Creator views their job on the "My Jobs" list or job clicks "Messages" in the sidebar/navigation.
2.  User is navigated to the Chat List page. Frontend calls `GET /f/v1/chats` to fetch the list of chats, potentially showing unread counts. detail page. Job status is 'Open' or 'Assigned'.
2.  **Initiate:** Creator finds
3.  User clicks on a specific chat thread in the list.
4.  User is navigated to the and clicks a "Cancel Job" button/option.
3.  **Confirmation Modal:** A confirmation ("Are you sure?") Chat Detail page (`/chat/{chatId}`).
5.  Frontend calls `GET /f/v1/ appears.
4.  **Confirm Cancellation:** Creator confirms.
5.  **API Call:** Frontend calls `chats/{chatId}/messages` to fetch the message history.
6.  Frontend subscribes to Supabase Realtime channelPUT /f/v1/jobs/{jobId}/status` with payload `{ "status": "Cancelled" } for this `chatId` to receive new messages live.
7.  User types a message in the input area`.
6.  **Backend Processing:** Edge function verifies user ownership and that status is 'Open' or 'Assigned'. Updates job status to 'Cancelled'. If job was 'Assigned', creates notification for the assigned Connector.
7. or clicks an "Attach File" button.
8.  If attaching:
    *   File picker opens. User  **Feedback:** Success toast. Job status updates in the UI.

---

## 4. Other Flows

*   ** selects file (max 25MB, allowed types checked by frontend ideally).
    *   Frontend uploads file directly to SupabaseViewing Messages:** User clicks "Messages" in navigation. Frontend calls `GET /f/v1/chats` to list Storage (using user's auth).
    *   On successful upload, frontend gets the file URL.
9 chat threads. Clicking a thread calls `GET /f/v1/chats/{chatId}/messages` to load history.  User sends the message/attachment. Frontend makes a `POST /f/v1/chats/{chatId. New messages sent via `POST` update UI and trigger Realtime updates for recipient.
*   **Viewing Notifications:**}/messages` request with either `content` or `attachment_url`.
10. On success, the new message appears optimistically in the UI and/or via the Realtime update.

### 4.2 Managing Notifications

1. User clicks Notification icon/link. Frontend calls `GET /f/v1/notifications`. List displays. User can click  User clicks the Notification icon/link.
2.  User is navigated to the Notifications page. Frontend calls `GET / "Mark All Read" or individual items, triggering `PUT /f/v1/notifications/mark-read`.f/v1/notifications`.
3.  Notifications are listed, newest first, indicating read/unread status.

*   **Settings & Profile Edit:** User navigates to "Settings" or "Profile". Can update fields via4.  User clicks on an individual notification (often navigates to the related entity - job, chat, etc.) forms. Saving triggers `PUT /f/v1/users/me/profile`.
*   **Admin Views or clicks a "Mark as Read" button on the notification. Frontend calls `PUT /f/v1/notifications/mark-:** Admin logs in, navigates to "User List" or "Job List". Frontend calls `GET /f/vread` with `{ "notification_ids": ["uuid"] }`.
5.  User clicks a "Mark All Read" button1/admin/users` or `GET /f/v1/admin/jobs` respectively. Paginated,. Frontend calls `PUT /f/v1/notifications/mark-read` with `{ "mark_all_as_ filterable read-only tables are displayed.

---

## 5. Error Handling Examples

*   **Invalid Actionread": true }`.
6.  UI updates to reflect the new read status.

### 4.3 Editing:** User tries an action not allowed by current state (e.g., applying to 'Assigned' job). API Profile / Settings

1.  User clicks "Profile" or "Settings" in the navigation/menu.
2. returns 400/409. Frontend shows informative error message (e.g., "This job is no longer  User is navigated to the Profile/Settings page.
3.  User modifies editable fields (e.g., Connector accepting applications.").
*   **Unauthorized:** Connector tries to access Creator's job list. API returns 403. Frontend redirects to dashboard or shows a "Permission Denied" message.
*   **Duplicate Application:** Connector updates skills, portfolio link; any user updates password - requiring current password).
4.  User uploads a new profile picture ( tries to apply twice. API returns 409. Frontend shows message "You have already applied to this job."
*   Connector).
5.  User clicks "Save Changes".
6.  Frontend makes relevant API calls:
    *   **Payment Failure:** Razorpay checkout fails or signature verification fails. API returns error (e.g., 400Profile changes: `PUT /f/v1/users/me/profile`
    *   Password change: Sup). Frontend shows message "Payment failed. Please try again or contact support." Job status remains 'AwaitingPayment'.
abase Auth `updateUser`
7.  On success, show confirmation message. User might stay on page or be redirected (*   **Network Error:** API call fails due to network. Frontend shows a generic "Network error, please check your connection ande.g., back to dashboard).

### 4.4 Admin Oversight

1.  User with 'Admin' role logs retry" message, potentially with a retry button.

---

This flow document outlines the primary user interactions and transitions for the MVP v in.
2.  Admin navigates to "User List" or "Job List" via dashboard links.
31.2.1, providing a narrative context for the technical components defined elsewhere.

Next, I will generate the `tech.  Frontend calls `GET /f/v1/admin/users` or `GET /f/v1/_stack.md` file. Shall I proceed?