# Creative/Connect Marketplace - API Endpoints (MVP v1.2.1)

This document defines the RESTful API endpoints provided by the Supabase Edge Functions for the Creative/Connect Marketplace application (MVP v1.2.1).

**Base Path:** All endpoints are prefixed with `/functions/v1` (standard Supabase Edge Function routing). For brevity, examples below use `/f/v1/`.

**Authentication:** All endpoints, unless otherwise specified (like webhooks), require a valid JWT Bearer token obtained via Supabase Auth in the `Authorization` header. Edge Functions must verify the token and extract user ID (`auth.uid()`) and role (`metadata.role`).

**Validation:** Input data (request bodies, query parameters) is validated using Zod schemas on the backend. Validation errors typically return a `400 Bad Request` with details.

**Authorization:** Role-based access and resource ownership are enforced via Supabase Row-Level Security (RLS) policies and/or explicit checks within the Edge Functions. Unauthorized access attempts typically return `401 Unauthorized` (if token invalid/missing) or `403 Forbidden` (if token valid but user lacks permission).

**General Errors:**
*   `404 Not Found`: Resource (e.g., specific job, user) doesn't exist.
*   `500 Internal Server Error`: Unexpected backend error (database issue, unhandled exception).

---

## 1. User & Profile Endpoints

### `PUT /f/v1/users/me/profile`

*   **Description:** Creates or updates the calling user's profile information. Called after signup during onboarding, and later for edits.
*   **Authorization:** Authenticated User (Creator or Connector). Must match `auth.uid()` to the profile's `user_id`.
*   **Request Body:** `application/json`
    ```json
    // Example for Connector
    {
      "skill_tags": ["Video Editing", "Color Grading", "Motion Graphics"], // Optional, text[]
      "portfolio_external_link": "https://myportfolio.com", // Optional, text (valid URL)
      "avatar_url": "https://<supabase-storage-url>/avatar.jpg" // Optional, text (URL from storage upload)
      // Creator fields TBD based on profile details needed
    }
    ```
    *   _Validation:_ Ensures `skill_tags` is array of text, `portfolio_external_link` is a valid URL format, `avatar_url` is a valid URL format. Fields are optional for update.
*   **Response Body (200 OK):** `application/json` - The updated profile object.
    ```json
    {
      "id": "uuid",
      "user_id": "auth.uid",
      "role": "Connector | Creator",
      "skill_tags": ["Video Editing", ...],
      "portfolio_external_link": "https://myportfolio.com",
      "avatar_url": "https://...",
      "created_at": "timestamp",
      "updated_at": "timestamp"
    }
    ```
*   **Errors:** 400 (Validation), 401/403.

---

## 2. Job Endpoints

### `POST /f/v1/jobs`

*   **Description:** Allows a Creator to post a new job.
*   **Authorization:** Role: `Creator`.
*   **Request Body:** `application/json`
    ```json
    {
      "title": "Urgent YouTube Video Edit", // Required, text, non-empty
      "description": "Need editing for a 10-min vlog...", // Optional, text
      "job_length_category": "Medium", // Required, Enum: 'Short', 'Medium', 'Long'
      "budget_min": 5000, // Required, numeric >= 0
      "budget_max": 8000, // Required, numeric >= budget_min
      // currency defaults to 'INR' on backend
      "deadline": "ISO8601 Timestamp string", // Required, valid future timestamp
      "required_skill_tags": ["Adobe Premiere Pro", "Fast Turnaround"], // Optional, text[]
      "attachment_urls": ["https://<storage-url>/brief.pdf"] // Optional, text[] (URLs from pre-upload to storage)
    }
    ```
    *   _Validation:_ Enforces required fields, types, budget logic, valid deadline.
*   **Response Body (201 Created):** `application/json` - The newly created job object.
    ```json
    {
      "id": "new-job-uuid",
      "creator_id": "creator-profile-uuid",
      "title": "Urgent YouTube Video Edit",
      "description": "...",
      "job_length_category": "Medium",
      "budget_min": 5000,
      "budget_max": 8000,
      "currency": "INR",
      "deadline": "timestamp",
      "required_skill_tags": ["Adobe Premiere Pro", ...],
      // attachment_urls likely stored elsewhere or retrieved via join, confirm structure
      "job_status": "Open", // Initial status
      "assigned_connector_id": null,
      "created_at": "timestamp",
      "updated_at": "timestamp"
    }
    ```
*   **Errors:** 400 (Validation), 401/403.

### `GET /f/v1/jobs`

*   **Description:** Lists available jobs for Connectors, supporting filtering and pagination. Only returns jobs with status `Open`.
*   **Authorization:** Role: `Connector`.
*   **Query Parameters:**
    *   `page`: `integer` (default 1) - Page number for pagination.
    *   `limit`: `integer` (default 10) - Items per page.
    *   `search`: `string` (optional) - Keyword search (e.g., on title/description).
    *   `skills`: `string` (optional) - Comma-separated list of skill tags to filter by (match any).
    *   `length`: `string` (optional) - Filter by `job_length_category` ('Short', 'Medium', 'Long').
    *   `min_budget`: `integer` (optional) - Minimum budget the connector is willing to accept (job's `budget_max` must be >= this).
    *   `max_budget`: `integer` (optional) - Maximum budget the connector is willing to accept (job's `budget_min` must be <= this).
*   **Response Body (200 OK):** `application/json`
    ```json
    {
      "data": [ // Array of job objects (subset of fields for list view)
        {
          "id": "job-uuid",
          "title": "...",
          "job_length_category": "Medium",
          "budget_min": 5000,
          "budget_max": 8000,
          "currency": "INR",
          "deadline": "timestamp",
          "required_skill_tags": ["Tag1", "Tag2"],
          "creator_profile": { // Basic creator info
             "id": "creator-uuid",
             "avatar_url": "..."
             // Add other public creator fields if needed
          },
          "created_at": "timestamp"
        },
        // ... more jobs
      ],
      "pagination": {
        "currentPage": 1,
        "totalPages": 5,
        "totalItems": 48,
        "limit": 10
      }
    }
    ```
*   **Errors:** 400 (Invalid query params), 401/403.

### `GET /f/v1/jobs/{jobId}`

*   **Description:** Retrieves the full details of a specific job.
*   **Authorization:** Authenticated User. RLS policies control access:
    *   Creator: Can access their own jobs.
    *   Connector: Can access any 'Open' job, or any job they applied to, or any job assigned to them.
    *   Admin: Can access any job (read-only).
*   **Path Parameters:**
    *   `jobId`: `uuid` - The ID of the job to retrieve.
*   **Response Body (200 OK):** `application/json` - Full job object, potentially joined with creator profile details.
    ```json
    {
      "id": "job-uuid",
      "creator_id": "creator-profile-uuid",
      "title": "...",
      // ... all job fields from schema ...
      "job_status": "Open | Assigned | ...",
      "assigned_connector_id": "connector-uuid | null",
      "creator_profile": { /* Full public creator profile */ },
      // Optionally include application status for the calling connector if applicable
      "my_application_status": "Submitted | null"
    }
    ```
*   **Errors:** 401/403, 404.

### `PUT /f/v1/jobs/{jobId}/status`

*   **Description:** Updates the status of a job according to workflow rules. Used for Assign, Start Work (InProgress), Submit Work (AwaitingPayment), Cancel.
*   **Authorization:** Authenticated User. Specific role/ownership checks apply based on the desired status transition:
    *   `Assigned`: Creator who owns the job. Job must be 'Open'.
    *   `InProgress`: Assigned Connector. Job must be 'Assigned'.
    *   `AwaitingPayment`: Assigned Connector. Job must be 'InProgress'. (Triggered by "Submit Work" action).
    *   `Cancelled`: Creator who owns the job. Job must be 'Open' or 'Assigned'.
    *   `Paid`: Transition handled internally by payment verification endpoint, not directly via this API.
*   **Path Parameters:**
    *   `jobId`: `uuid` - The ID of the job to update.
*   **Request Body:** `application/json`
    ```json
    // Example: Assigning a job
    {
      "status": "Assigned", // Required, Enum matching target job_status_enum
      "assigned_connector_id": "connector-profile-uuid" // Required *only* when status is 'Assigned'
    }

    // Example: Submitting work
    {
      "status": "AwaitingPayment" // Required
    }

    // Example: Cancelling
    {
       "status": "Cancelled" // Required
    }
    ```
    *   _Validation:_ Ensures status is a valid target state based on current state and user role. Requires `assigned_connector_id` when setting status to `Assigned`.
*   **Response Body (200 OK):** `application/json` - The updated job object.
*   **Errors:** 400 (Invalid status transition, missing required field), 401/403 (Permission denied), 404 (Job not found), 409 (Conflict - e.g., trying to cancel already paid job).

---

## 3. Job Application Endpoints

### `POST /f/v1/jobs/{jobId}/applications`

*   **Description:** Allows a Connector to apply for an 'Open' job.
*   **Authorization:** Role: `Connector`. Connector must not have already applied to this job. Job status must be 'Open'.
*   **Path Parameters:**
    *   `jobId`: `uuid` - The ID of the job to apply for.
*   **Request Body:** `application/json`
    ```json
    {
      "cover_letter": "I am highly skilled in..." // Optional, text, max 500 chars
    }
    ```
    *   _Validation:_ Checks cover letter length.
*   **Response Body (201 Created):** `application/json` - The newly created application object.
    ```json
    {
      "id": "new-application-uuid",
      "job_id": "job-uuid",
      "connector_id": "connector-profile-uuid",
      "cover_letter": "...",
      "application_status": "Submitted", // Initial status
      "created_at": "timestamp",
      "updated_at": "timestamp"
    }
    ```
*   **Errors:** 400 (Validation, Job not open), 401/403, 404 (Job not found), 409 (Conflict - Already applied).

### `GET /f/v1/jobs/{jobId}/applications`

*   **Description:** Allows a Creator to view all applications submitted for one of their jobs.
*   **Authorization:** Role: `Creator`. Must be the owner of the specified `jobId`.
*   **Path Parameters:**
    *   `jobId`: `uuid` - The ID of the job whose applications are to be retrieved.
*   **Query Parameters:** (Optional pagination if list can be long)
    *   `page`: `integer` (default 1)
    *   `limit`: `integer` (default 20)
*   **Response Body (200 OK):** `application/json`
    ```json
    {
      "data": [ // Array of application objects, joined with connector profile info
        {
          "id": "application-uuid",
          "job_id": "job-uuid",
          "connector_id": "connector-profile-uuid",
          "cover_letter": "...",
          "application_status": "Submitted",
          "created_at": "timestamp",
          "connector_profile": {
             "id": "connector-profile-uuid",
             "user_id": "auth.uid",
             "skill_tags": ["Editing", ...],
             "portfolio_external_link": "...",
             "avatar_url": "..."
             // Other public profile fields
          }
        },
        // ... more applications
      ],
      "pagination": { /* ... pagination info ... */ }
    }
    ```
*   **Errors:** 401/403, 404 (Job not found).

---

## 4. Chat & Message Endpoints

### `POST /f/v1/chats`

*   **Description:** Creates a chat thread between two users. **NOTE:** As per requirements v1.2.1, chats are created *automatically* upon job assignment. This endpoint might be reserved for future use or internal triggering, rather than direct user invocation in MVP. If invoked, it must check if a chat already exists.
*   **Authorization:** Authenticated User (Logic TBD based on trigger).
*   **Request Body:** `application/json`
    ```json
    {
      "recipient_profile_id": "other-user-profile-uuid" // ID of the user to chat with
    }
    ```
*   **Response Body (201 Created or 200 OK if exists):** `application/json` - The chat object.
    ```json
    {
      "id": "chat-uuid",
      "user_one_id": "uuid",
      "user_two_id": "uuid",
      "last_message_at": null,
      "created_at": "timestamp"
    }
    ```
*   **Errors:** 400 (Cannot chat with self), 401/403, 404 (Recipient not found), 409 (Chat already exists).

### `GET /f/v1/chats`

*   **Description:** Lists all chat threads the calling user is a participant in.
*   **Authorization:** Authenticated User.
*   **Query Parameters:** (Optional pagination)
    *   `page`: `integer` (default 1)
    *   `limit`: `integer` (default 20)
*   **Response Body (200 OK):** `application/json`
    ```json
    {
       "data": [
          {
             "id": "chat-uuid",
             "last_message_at": "timestamp | null",
             "created_at": "timestamp",
             "other_participant": { // Info about the other user in the chat
                "id": "profile-uuid",
                "avatar_url": "...",
                "display_name": "..." // Need display name in profiles?
             },
             "unread_count": 3 // Optional: Count of unread messages for the caller
          },
          // ... more chats ordered by last_message_at DESC
       ],
       "pagination": { /* ... pagination info ... */ }
    }
    ```
*   **Errors:** 401/403.

### `GET /f/v1/chats/{chatId}/messages`

*   **Description:** Retrieves the message history for a specific chat thread.
*   **Authorization:** Authenticated User. Must be a participant (`user_one_id` or `user_two_id`) in the specified `chatId`.
*   **Path Parameters:**
    *   `chatId`: `uuid` - The ID of the chat thread.
*   **Query Parameters:** (For pagination/loading older messages)
    *   `cursor`: `timestamp | id` (optional) - For cursor-based pagination (e.g., load messages before this timestamp/ID).
    *   `limit`: `integer` (default 30) - Max messages per request.
*   **Response Body (200 OK):** `application/json`
    ```json
    {
       "data": [ // Array of message objects, ordered oldest to newest or newest to oldest
          {
             "id": "message-uuid",
             "chat_id": "chat-uuid",
             "sender_id": "sender-profile-uuid",
             "content": "Hello!",
             "attachment_url": null,
             "created_at": "timestamp",
             "sender_profile": { // Basic sender info
                "id": "sender-profile-uuid",
                "avatar_url": "..."
             }
          },
          // ... more messages
       ],
       "next_cursor": "timestamp | id | null" // Cursor for loading next page
    }
    ```
*   **Errors:** 401/403, 404 (Chat not found).

### `POST /f/v1/chats/{chatId}/messages`

*   **Description:** Sends a new message (text or attachment) to a specific chat thread.
*   **Authorization:** Authenticated User. Must be a participant in the specified `chatId`.
*   **Path Parameters:**
    *   `chatId`: `uuid` - The ID of the chat thread to send the message to.
*   **Request Body:** `application/json`
    ```json
    // Example: Text message
    {
      "content": "Here is the update." // Required if no attachment_url
    }

    // Example: Attachment message
    {
      "attachment_url": "https://<storage-url>/file.zip" // Required if no content, URL from pre-upload
    }
    ```
    *   _Validation:_ Requires `content` OR `attachment_url`. Checks `attachment_url` format. Content length limits?
*   **Response Body (201 Created):** `application/json` - The newly created message object.
    ```json
    {
      "id": "new-message-uuid",
      "chat_id": "chat-uuid",
      "sender_id": "sender-profile-uuid",
      "content": "...",
      "attachment_url": "...",
      "created_at": "timestamp"
    }
    ```
    *   _Side Effects:_ Updates `chats.last_message_at`, triggers Supabase Realtime event, creates notification for recipient.
*   **Errors:** 400 (Validation), 401/403, 404 (Chat not found).

---

## 5. Payment Endpoints (Razorpay)

### `POST /f/v1/payments/create-razorpay-order`

*   **Description:** Initiates the payment process for a job by creating a Razorpay Order.
*   **Authorization:** Role: `Creator`. Must be the owner of the job being paid for. Job status must be `AwaitingPayment`.
*   **Request Body:** `application/json`
    ```json
    {
      "job_id": "job-uuid" // Required, UUID of the job to pay for
    }
    ```
*   **Response Body (200 OK):** `application/json`
    ```json
    {
      "razorpay_order_id": "order_abc123xyz", // The ID from Razorpay API
      "amount": 750000, // Amount in paisa (e.g., Job budget_max * 100)
      "currency": "INR",
      "payment_id": "internal-payment-record-uuid" // ID of the payment record created in our DB (status: Created)
    }
    ```
    *   _Side Effects:_ Creates a record in the `payments` table with status `Created`.
*   **Errors:** 400 (Job not in correct status), 401/403, 404 (Job not found).

### `POST /f/v1/payments/verify-signature`

*   **Description:** Verifies the payment signature returned by Razorpay checkout upon successful payment. If valid, captures payment, updates job status, calculates fees.
*   **Authorization:** Role: `Creator` (typically called by frontend after Razorpay success callback).
*   **Request Body:** `application/json`
    ```json
    {
       "razorpay_order_id": "order_abc123xyz", // Required
       "razorpay_payment_id": "pay_abc123xyz", // Required
       "razorpay_signature": "razorpay-generated-signature", // Required
       "payment_id": "internal-payment-record-uuid" // Required (ID from create-order response)
    }
    ```
*   **Response Body (200 OK):** `application/json`
    ```json
    {
      "status": "success",
      "job_id": "job-uuid",
      "payment_status": "Captured",
      "job_status": "Paid"
    }
    ```
    *   _Side Effects:_ Verifies signature using Razorpay secret. If valid: updates `payments` record (status `Captured`, adds payment_id, signature), calculates `platform_fee` & `connector_payout`, updates `jobs` status to `Paid`. Uses DB Transaction. Creates notifications.
*   **Errors:** 400 (Invalid signature, Payment record mismatch), 401/403, 404 (Payment record not found), 500 (Razorpay API error during capture if applicable).

### `POST /f/v1/webhooks/razorpay`

*   **Description:** Public endpoint to receive asynchronous webhook events from Razorpay (e.g., `payment.captured`, `payment.failed`).
*   **Authorization:** None (Public). Security relies on verifying the `X-Razorpay-Signature` header using the configured webhook secret.
*   **Request Body:** `application/json` - Payload structure defined by Razorpay webhook events.
*   **Response Body (200 OK):** `application/json`
    ```json
    { "status": "received" }
    ```
    *   _Side Effects:_ Verifies signature. If valid, processes the event idempotently (e.g., updates payment/job status if not already updated by the verify-signature flow). Logs errors for invalid signatures or event processing issues.
*   **Errors:** 400 (Invalid signature), 500 (Processing error). Returns 200 even on processing error to acknowledge receipt to Razorpay.

### `GET /f/v1/payments/history`

*   **Description:** Retrieves the payment history for the calling user (payments initiated if Creator, payments received if Connector).
*   **Authorization:** Authenticated User (Creator or Connector).
*   **Query Parameters:** (Optional pagination)
    *   `page`: `integer` (default 1)
    *   `limit`: `integer` (default 20)
*   **Response Body (200 OK):** `application/json`
    ```json
    {
      "data": [ // Array of payment objects
        {
          "id": "payment-uuid",
          "job_id": "job-uuid",
          "job_title": "Associated Job Title", // Joined field
          "creator_id": "creator-uuid",
          "connector_id": "connector-uuid",
          "total_amount": 7500.00, // Displayed amount
          "platform_fee": 375.00,
          "connector_payout": 7125.00,
          "currency": "INR",
          "status": "Captured | Failed",
          "created_at": "timestamp",
          "updated_at": "timestamp"
          // Include other relevant fields
        },
        // ... more payments
      ],
      "pagination": { /* ... pagination info ... */ }
    }
    ```
*   **Errors:** 401/403.

---

## 6. Notification Endpoints

### `GET /f/v1/notifications`

*   **Description:** Retrieves the list of notifications for the calling user.
*   **Authorization:** Authenticated User.
*   **Query Parameters:**
    *   `page`: `integer` (default 1)
    *   `limit`: `integer` (default 20)
    *   `filter`: `string` (optional, e.g., 'unread')
*   **Response Body (200 OK):** `application/json`
    ```json
    {
      "data": [
        {
          "id": "notification-uuid",
          "user_id": "user-profile-uuid",
          "type": "new_app | job_assigned | ...",
          "content": "You received a new application for 'Job Title'.", // Generated text
          "entity_type": "job | application | message | ...",
          "entity_id": "related-entity-uuid",
          "is_read": false,
          "created_at": "timestamp"
        },
        // ... more notifications ordered by created_at DESC
      ],
      "pagination": { /* ... pagination info ... */ },
      "unread_count": 5 // Optional: Total unread count
    }
    ```
*   **Errors:** 400 (Invalid filter), 401/403.

### `PUT /f/v1/notifications/mark-read`

*   **Description:** Marks specific notifications or all notifications as read for the calling user.
*   **Authorization:** Authenticated User.
*   **Request Body:** `application/json`
    ```json
    // Mark specific notifications as read
    {
      "notification_ids": ["uuid1", "uuid2"] // Required if not marking all
    }

    // Mark all notifications as read
    {
      "mark_all_as_read": true // Required if not providing IDs
    }
    ```
    *   _Validation:_ Requires either `notification_ids` (array of UUIDs) or `mark_all_as_read: true`.
*   **Response Body (200 OK):** `application/json`
    ```json
    { "status": "success", "updated_count": 2 }
    ```
*   **Errors:** 400 (Validation), 401/403.

---

## 7. Admin Endpoints (Read-Only)

### `GET /f/v1/admin/users`

*   **Description:** Retrieves a list of all users on the platform. (Read-Only).
*   **Authorization:** Role: `Admin`.
*   **Query Parameters:** (For filtering and pagination)
    *   `page`: `integer` (default 1)
    *   `limit`: `integer` (default 20)
    *   `search`: `string` (optional) - Search by email, potentially profile name if added.
    *   `role`: `string` (optional) - Filter by 'Creator', 'Connector'.
*   **Response Body (200 OK):** `application/json`
    ```json
    {
       "data": [ // Array of user profile objects (may include linked auth email)
          {
             "id": "profile-uuid",
             "user_id": "auth-uuid",
             "role": "Creator | Connector",
             "email": "user@example.com", // Joined from auth.users
             // Include other relevant profile fields
             "created_at": "timestamp"
          },
          // ... more users
       ],
       "pagination": { /* ... pagination info ... */ }
    }
    ```
*   **Errors:** 401/403.

### `GET /f/v1/admin/jobs`

*   **Description:** Retrieves a list of all jobs on the platform. (Read-Only).
*   **Authorization:** Role: `Admin`.
*   **Query Parameters:** (For filtering and pagination)
    *   `page`: `integer` (default 1)
    *   `limit`: `integer` (default 20)
    *   `search`: `string` (optional) - Search by job title.
    *   `status`: `string` (optional) - Filter by `job_status_enum`.
    *   `creator_id`: `uuid` (optional) - Filter by creator.
    *   `connector_id`: `uuid` (optional) - Filter by assigned connector.
*   **Response Body (200 OK):** `application/json`
    ```json
    {
       "data": [ // Array of full job objects (potentially joined with creator/connector names)
          {
             "id": "job-uuid",
             "title": "...",
             "job_status": "Paid",
             "creator_profile": { "id": "uuid", "email": "..." },
             "assigned_connector_profile": { "id": "uuid", "email": "..." } | null,
             // ... all other job fields ...
             "created_at": "timestamp"
          },
          // ... more jobs
       ],
       "pagination": { /* ... pagination info ... */ }
    }
    ```
*   **Errors:** 401/403.

---