Okay, generating the `db_schema.md` file based strictly on the provided `project_requirements.md` (v1.2.1).

```markdown
# Creative/Connect Marketplace - Database Schema (MVP v1.2.1)

This document outlines the PostgreSQL database schema used by the Creative/Connect Marketplace application (MVP v1.2.1), designed for use with Supabase. It is generated based *only* on the features and constraints defined in `project_requirements.md` (v1.2.1).

## Schema Version: 1.2.1

**Key Design Principles Reflected:**
*   **Requirement Alignment:** Every table, column, and constraint directly supports a feature specified in the requirements document v1.2.1.
*   **Relationships:** Foreign keys enforce data integrity (e.g., linking jobs to creators, applications to jobs/connectors, payments to jobs/users).
*   **Data Types:** Uses standard PostgreSQL types suitable for the data (e.g., `uuid`, `text`, `numeric`, `timestamptz`, custom `ENUM`s).
*   **Constraints:** Includes `PRIMARY KEY`, `FOREIGN KEY`, `NOT NULL`, `DEFAULT`, `CHECK`, and `UNIQUE` constraints as derived from requirements.
*   **Supabase Context:** Assumes integration with Supabase Auth via the `auth.users` table.

---

## SQL Schema Definition

```sql
--------------------------------------------------------------------------------
-- ENUMERATED TYPES (Enums)
-- Ensures consistency for status, role, and category fields.
--------------------------------------------------------------------------------

-- Drop existing types if they exist (for script idempotency)
DROP TYPE IF EXISTS public.role_enum CASCADE;
DROP TYPE IF EXISTS public.job_length_enum CASCADE;
DROP TYPE IF EXISTS public.job_status_enum CASCADE;
DROP TYPE IF EXISTS public.application_status_enum CASCADE;
DROP TYPE IF EXISTS public.payment_status_enum CASCADE;
DROP TYPE IF EXISTS public.notification_type_enum CASCADE;
DROP TYPE IF EXISTS public.notification_entity_type_enum CASCADE;

-- Defines the possible roles a user can have. Required for authorization.
CREATE TYPE public.role_enum AS ENUM ('Creator', 'Connector', 'Admin');

-- Defines the categories for estimated job duration/complexity. Used in job posting/filtering.
CREATE TYPE public.job_length_enum AS ENUM ('Short', 'Medium', 'Long');

-- Defines the lifecycle states of a job posting. Critical for workflow management.
CREATE TYPE public.job_status_enum AS ENUM (
    'Open',           -- Accepting applications.
    'Assigned',       -- Connector selected, work pending start.
    'InProgress',     -- Work actively being done.
    'AwaitingPayment',-- Work submitted, awaiting Creator payment.
    'Paid',           -- Payment completed.
    'Cancelled'       -- Job cancelled by Creator (only from Open/Assigned).
);

-- Defines the states of a job application. Simplified for MVP v1.2.1.
-- NOTE: Per requirements v1.2.1, status remains 'Submitted'. Other values reserved for future use.
CREATE TYPE public.application_status_enum AS ENUM (
    'Submitted'      -- Initial state upon application.
    -- 'Accepted',    -- Not explicitly used in MVP 1.2.1 logic
    -- 'Rejected'     -- Not explicitly used in MVP 1.2.1 logic
);

-- Defines the states of a payment transaction via Razorpay.
CREATE TYPE public.payment_status_enum AS ENUM (
    'Created',        -- Initial state when Razorpay order is generated.
    'Captured',       -- Payment successful and confirmed by Razorpay.
    'Failed'          -- Payment attempt failed.
);

-- Defines the types of events that trigger in-app/email notifications.
CREATE TYPE public.notification_type_enum AS ENUM (
    'new_msg',        -- New chat message received.
    'new_app',        -- New job application received (Creator).
    'job_assigned',   -- Job assigned (Creator & Connector).
    'job_cancelled',  -- Assigned job cancelled (Connector).
    'work_submitted', -- Work submitted (Creator).
    'payment_success',-- Payment completed (Creator & Connector).
    'payment_failed'  -- Payment attempt failed (Creator).
);

-- Used to link notifications to the specific entity they relate to.
CREATE TYPE public.notification_entity_type_enum AS ENUM (
    'job',
    'application',
    'message',
    'payment',
    'chat'
    -- 'user' -- Not explicitly required by v1.2.1 notifications
);

--------------------------------------------------------------------------------
-- TABLES
--------------------------------------------------------------------------------

-- Drop existing tables if they exist (for script idempotency)
DROP TABLE IF EXISTS public.notifications CASCADE;
DROP TABLE IF EXISTS public.payments CASCADE;
DROP TABLE IF EXISTS public.messages CASCADE;
DROP TABLE IF EXISTS public.chats CASCADE;
DROP TABLE IF EXISTS public.job_applications CASCADE;
DROP TABLE IF EXISTS public.jobs CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- 1. Profiles Table
-- Stores public and role-specific information about registered users.
CREATE TABLE public.profiles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Links profile to a unique Supabase authentication user. Cascade delete ensures profile is removed if auth user deleted.
    user_id uuid UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    -- User's role, assigned at signup. Critical for RLS.
    role role_enum NOT NULL,
    -- Array of skills (Connector-specific). Input via basic tag component/text.
    skill_tags text[] DEFAULT '{}',
    -- Link to external portfolio (Connector-specific).
    portfolio_external_link text CHECK (portfolio_external_link IS NULL OR portfolio_external_link ~ '^https?://.+'), -- Basic URL check
    -- URL of profile picture stored in Supabase Storage (max 2MB enforced elsewhere).
    avatar_url text,
    -- Timestamps for record creation and last update.
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.profiles IS 'v1.2.1: Stores user profile information, extending Supabase auth users.';
-- Index for efficient lookup based on Supabase user ID.
CREATE INDEX idx_profiles_user_id ON public.profiles(user_id);

-- 2. Jobs Table
-- Stores details of job postings by Creators.
CREATE TABLE public.jobs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    -- ID of the Creator who posted the job. If Creator profile deleted, job remains (SET NULL).
    creator_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
    title text NOT NULL CHECK (length(title) > 0), -- Ensure title is not empty
    description text,
    -- Estimated job length category.
    job_length_category job_length_enum NOT NULL,
    -- Budget range in INR. Ensures min <= max and both >= 0.
    budget_min numeric NOT NULL CHECK (budget_min >= 0),
    budget_max numeric NOT NULL CHECK (budget_max >= budget_min),
    -- Currency fixed to INR for MVP.
    currency text NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
    -- Job completion deadline.
    deadline timestamptz NOT NULL,
    -- Skills required for the job. Used for filtering.
    required_skill_tags text[] DEFAULT '{}',
    -- Current status in the job lifecycle. Defaults to Open.
    job_status job_status_enum NOT NULL DEFAULT 'Open',
    -- ID of the Connector assigned to the job (NULL if not assigned). If Connector profile deleted, job assignment is cleared (SET NULL).
    assigned_connector_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
    -- Timestamps.
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.jobs IS 'v1.2.1: Stores details of job postings created by Creators.';
-- Indexes for common queries.
CREATE INDEX idx_jobs_creator_id ON public.jobs(creator_id);
CREATE INDEX idx_jobs_status ON public.jobs(job_status);
CREATE INDEX idx_jobs_assigned_connector_id ON public.jobs(assigned_connector_id);
CREATE INDEX idx_jobs_deadline ON public.jobs(deadline); -- Might be useful for sorting/filtering

-- 3. Job Applications Table
-- Records applications submitted by Connectors for jobs.
CREATE TABLE public.job_applications (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Link to the job being applied for. Cascade delete removes application if job deleted.
    job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
    -- Link to the Connector applying. Cascade delete removes application if connector deleted.
    connector_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    -- Optional message from Connector (max 500 chars).
    cover_letter text CHECK (length(cover_letter) <= 500),
    -- Status is fixed to 'Submitted' for MVP v1.2.1 logic.
    application_status application_status_enum NOT NULL DEFAULT 'Submitted',
    -- Timestamps.
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    -- Ensures a Connector can only apply once per job.
    UNIQUE (job_id, connector_id)
);
COMMENT ON TABLE public.job_applications IS 'v1.2.1: Records applications by Connectors. Status fixed to Submitted for MVP logic.';
-- Indexes for common queries.
CREATE INDEX idx_job_applications_job_id ON public.job_applications(job_id);
CREATE INDEX idx_job_applications_connector_id ON public.job_applications(connector_id);

-- 4. Chats Table
-- Represents a unique communication thread between two users, created upon job assignment.
CREATE TABLE public.chats (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Links to the two participants. Cascade delete removes chat if either user profile deleted.
    user_one_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    user_two_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    -- Timestamp of the last message sent, used for sorting chat lists. Null if no messages yet.
    last_message_at timestamptz,
    -- Timestamp when the chat thread was created (upon job assignment).
    created_at timestamptz NOT NULL DEFAULT now(),
    -- Ensures users are distinct.
    CHECK (user_one_id <> user_two_id),
    -- Ensures only one chat thread exists per unique pair of users, regardless of order.
    UNIQUE (least(user_one_id, user_two_id), greatest(user_one_id, user_two_id))
);
COMMENT ON TABLE public.chats IS 'v1.2.1: Represents a unique chat thread between two users, created upon job assignment.';
-- Index to efficiently find chats involving a specific user.
CREATE INDEX idx_chats_user_one ON public.chats(user_one_id);
CREATE INDEX idx_chats_user_two ON public.chats(user_two_id);

-- 5. Messages Table
-- Stores individual messages within a chat thread.
CREATE TABLE public.messages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Link to the parent chat thread. Cascade delete removes messages if chat deleted.
    chat_id uuid NOT NULL REFERENCES public.chats(id) ON DELETE CASCADE,
    -- Link to the message sender. If sender profile deleted, message kept with null sender (SET NULL).
    sender_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
    -- Text content of the message (optional if attachment exists).
    content text,
    -- URL of an attached file stored in Supabase Storage (optional if text content exists).
    attachment_url text CHECK (attachment_url IS NULL OR attachment_url ~ '^https?://.+'), -- Basic URL check
    -- Ensures a message has either text or an attachment URL.
    CHECK (content IS NOT NULL OR attachment_url IS NOT NULL),
    -- Timestamp when the message was sent.
    created_at timestamptz NOT NULL DEFAULT now()
    -- `updated_at` is omitted as messages are generally considered immutable once sent.
);
COMMENT ON TABLE public.messages IS 'v1.2.1: Stores individual messages within a chat thread.';
-- Index for efficiently retrieving messages for a chat, ordered chronologically.
CREATE INDEX idx_messages_chat_id_created_at ON public.messages(chat_id, created_at DESC);
CREATE INDEX idx_messages_sender_id ON public.messages(sender_id);

-- 6. Payments Table
-- Records payment transactions processed via Razorpay for completed jobs.
CREATE TABLE public.payments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Link to the job being paid for. Restrict delete prevents job deletion if payment exists.
    job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE RESTRICT,
    -- Link to the Creator making the payment. Restrict delete prevents profile deletion if payment exists.
    creator_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    -- Link to the Connector receiving payment. Restrict delete prevents profile deletion if payment exists.
    connector_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    -- Gross amount paid by Creator via Razorpay. Must be positive.
    total_amount numeric NOT NULL CHECK (total_amount > 0),
    -- Platform fee (5%) calculated by the backend. Must be non-negative.
    platform_fee numeric NOT NULL CHECK (platform_fee >= 0),
    -- Net amount for the Connector (total_amount - platform_fee). Must be non-negative.
    connector_payout numeric NOT NULL CHECK (connector_payout >= 0),
    -- Currency fixed to INR for MVP.
    currency text NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
    -- Unique Razorpay Order ID associated with this transaction. Essential for tracking.
    razorpay_order_id text UNIQUE NOT NULL,
    -- Razorpay Payment ID captured upon successful payment. NULL until captured.
    razorpay_payment_id text,
    -- Signature from Razorpay callback for verification. NULL until callback.
    razorpay_signature text,
    -- Current status of the payment transaction.
    status payment_status_enum NOT NULL DEFAULT 'Created',
    -- Timestamps.
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.payments IS 'v1.2.1: Records payment transactions for jobs via Razorpay, including fee calculations.';
-- Indexes for common queries.
CREATE INDEX idx_payments_job_id ON public.payments(job_id);
CREATE INDEX idx_payments_creator_id ON public.payments(creator_id);
CREATE INDEX idx_payments_connector_id ON public.payments(connector_id);
CREATE INDEX idx_payments_status ON public.payments(status);

-- 7. Notifications Table
-- Stores notifications generated for users based on platform events.
CREATE TABLE public.notifications (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Link to the user receiving the notification. Cascade delete removes notifications if user profile deleted.
    user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    -- Type of event that triggered the notification.
    type notification_type_enum NOT NULL,
    -- Optional human-readable message content.
    content text,
    -- Type of the entity this notification relates to (e.g., 'job', 'chat').
    entity_type notification_entity_type_enum,
    -- UUID of the related entity (e.g., the specific job ID or chat ID). NULL if not applicable.
    entity_id uuid,
    -- Flag indicating if the user has marked the notification as read.
    is_read boolean NOT NULL DEFAULT false,
    -- Timestamp when the notification was created.
    created_at timestamptz NOT NULL DEFAULT now()
    -- `updated_at` is omitted as notifications are generally immutable once created (only read status changes).
);
COMMENT ON TABLE public.notifications IS 'v1.2.1: Stores notifications generated for users based on platform events.';
-- Index for efficiently fetching a user's notifications, ordered by time.
CREATE INDEX idx_notifications_user_id_created_at ON public.notifications(user_id, created_at DESC);
-- Index to efficiently filter notifications by read status.
CREATE INDEX idx_notifications_user_id_is_read ON public.notifications(user_id, is_read);

--------------------------------------------------------------------------------
-- Optional: Add Triggers for `updated_at` columns here if not handled by Supabase defaults
--------------------------------------------------------------------------------
-- Example Trigger Function (if needed)
-- CREATE OR REPLACE FUNCTION public.trigger_set_timestamp()
-- RETURNS TRIGGER AS $$
-- BEGIN
--   NEW.updated_at = NOW();
--   RETURN NEW;
-- END;
-- $$ LANGUAGE plpgsql;

-- Example Trigger Application (if needed)
-- CREATE TRIGGER set_timestamp_profiles BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.trigger_set_timestamp();
-- CREATE TRIGGER set_timestamp_jobs BEFORE UPDATE ON public.jobs FOR EACH ROW EXECUTE FUNCTION public.trigger_set_timestamp();
-- CREATE TRIGGER set_timestamp_job_applications BEFORE UPDATE ON public.job_applications FOR EACH ROW EXECUTE FUNCTION public.trigger_set_timestamp();
-- CREATE TRIGGER set_timestamp_payments BEFORE UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.trigger_set_timestamp();


```

---

This schema definition file reflects the refined requirements (v1.2.1) accurately. It includes the necessary tables, columns, types, constraints, and indexes.

Next, I will generate the `api_endpoints.md` file, which will detail the backend API based on these requirements and this schema. Shall I proceed?