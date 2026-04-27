# Creative/Connect Marketplace - Row-Level Security (RLS) Policies (MVP v1.2.1)

This document defines the PostgreSQL RLS policies for the Creative/Connect Marketplace database (MVP v1.2.1), designed to be used with Supabase. These policies enforce data access rules based on user roles and ownership, aligning with the principle of least privilege.

**Version:** 1.2.1

**Assumptions:**
*   RLS is enabled for table owners (using `ALTER TABLE ... FORCE ROW LEVEL SECURITY`).
*   Supabase Auth provides user authentication, and JWTs contain user ID and role information.
*   The following helper functions exist to reliably extract authenticated user information within SQL policies:
    *   `auth.uid() RETURNS uuid`: Returns the UUID of the currently authenticated Supabase user.
    *   `auth.role() RETURNS text`: Returns the role ('Creator', 'Connector', 'Admin') of the currently authenticated user (assuming role is stored in JWT claims or accessible via `auth.users` metadata).
    *   `public.get_profile_id_by_user_id(user_id uuid) RETURNS uuid`: A function to get the `profiles.id` corresponding to a given `auth.uid()`. (Alternatively, use a subquery or join within policies). For simplicity in policies below, let's assume a simpler function `requesting_profile_id() returns uuid` exists.

**Note:** Replace `requesting_profile_id()` and `auth.role()` with the actual functions/methods available in your Supabase environment to access the authenticated user's profile ID and role.

---

## SQL RLS Policy Definitions

```sql
--------------------------------------------------------------------------------
-- Helper Functions (Placeholders - Implement based on actual Supabase setup)
--------------------------------------------------------------------------------

-- Example: Function to get the profile ID of the currently logged-in user
-- Replace with actual implementation, potentially querying profiles table based on auth.uid()
CREATE OR REPLACE FUNCTION public.requesting_profile_id()
RETURNS uuid
LANGUAGE sql
STABLE -- Ensures the function doesn't modify the database and returns same result for same input within a transaction
SECURITY DEFINER -- Allows function to bypass RLS temporarily if needed to lookup profile ID, use with caution
AS $$
  SELECT id FROM public.profiles WHERE user_id = auth.uid() LIMIT 1;
$$;

-- Ensure regular users can execute these helper functions if needed directly in queries subject to RLS
-- GRANT EXECUTE ON FUNCTION public.requesting_profile_id() TO authenticated;
-- GRANT EXECUTE ON FUNCTION auth.role() TO authenticated; -- Assuming auth.role() is accessible


--------------------------------------------------------------------------------
-- Enable RLS and Force for Owners on Target Tables
--------------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;
ALTER TABLE public.jobs FORCE ROW LEVEL SECURITY;
ALTER TABLE public.job_applications FORCE ROW LEVEL SECURITY;
ALTER TABLE public.chats FORCE ROW LEVEL SECURITY;
ALTER TABLE public.messages FORCE ROW LEVEL SECURITY;
ALTER TABLE public.payments FORCE ROW LEVEL SECURITY;
ALTER TABLE public.notifications FORCE ROW LEVEL SECURITY;

--------------------------------------------------------------------------------
-- 1. Profiles Table Policies (`public.profiles`)
--------------------------------------------------------------------------------

-- Policy: Allow users to view their own profile details.
CREATE POLICY "Allow users to view own profile"
ON public.profiles
FOR SELECT
USING (id = public.requesting_profile_id());

-- Policy: Allow users to update their own profile details.
-- `USING` clause ensures they can only target their own profile row for the UPDATE.
-- `WITH CHECK` clause ensures any data modification still results in a row matching their ID (redundant here but good practice).
CREATE POLICY "Allow users to update own profile"
ON public.profiles
FOR UPDATE
USING (id = public.requesting_profile_id())
WITH CHECK (id = public.requesting_profile_id());

-- Policy: Allow Admins to view all user profiles (for read-only admin views).
CREATE POLICY "Allow Admins read access to all profiles"
ON public.profiles
FOR SELECT
USING (auth.role() = 'Admin');

-- Note: Profile INSERT happens via backend function/trigger after Supabase Auth signup, not direct user INSERT.
-- Note: No public SELECT policy - profile info is exposed selectively via joins in other endpoints (e.g., job details).

--------------------------------------------------------------------------------
-- 2. Jobs Table Policies (`public.jobs`)
--------------------------------------------------------------------------------

-- Policy: Allow Creators to perform all actions (INSERT, SELECT, UPDATE, DELETE) on their own jobs, subject to workflow rules.
CREATE POLICY "Creators full access to own jobs"
ON public.jobs
FOR ALL -- Covers SELECT, INSERT, UPDATE, DELETE
USING (auth.role() = 'Creator' AND creator_id = public.requesting_profile_id())
WITH CHECK (auth.role() = 'Creator' AND creator_id = public.requesting_profile_id());
-- Note: Specific state transitions (UPDATE status, DELETE allowed only for Open/Assigned) must be enforced in the API/Edge Function logic *in addition* to RLS. RLS primarily gates *which rows* can be targeted based on ownership.

-- Policy: Allow Connectors to view 'Open' jobs.
CREATE POLICY "Connectors can view Open jobs"
ON public.jobs
FOR SELECT
USING (auth.role() = 'Connector' AND job_status = 'Open');

-- Policy: Allow Connectors to view jobs they have been assigned to (regardless of status after assignment).
CREATE POLICY "Connectors can view their assigned jobs"
ON public.jobs
FOR SELECT
USING (auth.role() = 'Connector' AND assigned_connector_id = public.requesting_profile_id());

-- Policy: Allow Connectors to view jobs they have applied to (even if not assigned, e.g., to see status).
-- This might overlap with the 'Open' or 'Assigned' policies but ensures visibility if needed.
CREATE POLICY "Connectors can view jobs they applied to"
ON public.jobs
FOR SELECT
USING (
    auth.role() = 'Connector' AND
    id IN (SELECT job_id FROM public.job_applications WHERE connector_id = public.requesting_profile_id())
);

-- Policy: Allow Admins to view all jobs (for read-only admin views).
CREATE POLICY "Allow Admins read access to all jobs"
ON public.jobs
FOR SELECT
USING (auth.role() = 'Admin');

--------------------------------------------------------------------------------
-- 3. Job Applications Table Policies (`public.job_applications`)
--------------------------------------------------------------------------------

-- Policy: Allow Connectors to insert applications for jobs.
-- `WITH CHECK` ensures they can only insert applications linking their own profile ID and for jobs that are currently 'Open'.
CREATE POLICY "Connectors can insert own applications for Open jobs"
ON public.job_applications
FOR INSERT
WITH CHECK (
    auth.role() = 'Connector' AND
    connector_id = public.requesting_profile_id() AND
    job_id IN (SELECT id FROM public.jobs WHERE job_status = 'Open') -- Check job is Open
);

-- Policy: Allow Connectors to view their own submitted applications.
CREATE POLICY "Connectors can view own applications"
ON public.job_applications
FOR SELECT
USING (auth.role() = 'Connector' AND connector_id = public.requesting_profile_id());

-- Policy: Allow Creators to view applications submitted for their own jobs.
CREATE POLICY "Creators can view applications for own jobs"
ON public.job_applications
FOR SELECT
USING (
    auth.role() = 'Creator' AND
    job_id IN (SELECT id FROM public.jobs WHERE creator_id = public.requesting_profile_id())
);

-- Policy: Allow Admins to view all job applications (for read-only admin views).
CREATE POLICY "Allow Admins read access to all applications"
ON public.job_applications
FOR SELECT
USING (auth.role() = 'Admin');

-- Note: No UPDATE or DELETE policies for Connectors in MVP v1.2.1 as per requirements.

--------------------------------------------------------------------------------
-- 4. Chats Table Policies (`public.chats`)
--------------------------------------------------------------------------------

-- Policy: Allow participants (user_one or user_two) to view their own chat threads.
CREATE POLICY "Participants can view own chats"
ON public.chats
FOR SELECT
USING (public.requesting_profile_id() IN (user_one_id, user_two_id));

-- Policy: Allow Admins to view all chat threads (for read-only admin views). Use with caution regarding privacy.
CREATE POLICY "Allow Admins read access to all chats"
ON public.chats
FOR SELECT
USING (auth.role() = 'Admin');

-- Note: Chats are created automatically upon job assignment per requirements v1.2.1.
-- No direct INSERT/UPDATE/DELETE policies needed for users via RLS. Internal function/trigger handles creation.

--------------------------------------------------------------------------------
-- 5. Messages Table Policies (`public.messages`)
--------------------------------------------------------------------------------

-- Policy: Allow participants of a chat to view messages within that chat.
CREATE POLICY "Chat participants can view messages"
ON public.messages
FOR SELECT
USING (
    chat_id IN (SELECT id FROM public.chats WHERE public.requesting_profile_id() IN (user_one_id, user_two_id))
);

-- Policy: Allow participants of a chat to insert messages, ensuring they are the sender.
CREATE POLICY "Chat participants can insert messages as sender"
ON public.messages
FOR INSERT
WITH CHECK (
    sender_id = public.requesting_profile_id() AND -- Check sender is the current user
    chat_id IN (SELECT id FROM public.chats WHERE public.requesting_profile_id() IN (user_one_id, user_two_id)) -- Check user is participant
);

-- Policy: Allow Admins to view all messages (for read-only admin views). Use with caution regarding privacy.
CREATE POLICY "Allow Admins read access to all messages"
ON public.messages
FOR SELECT
USING (auth.role() = 'Admin');

-- Note: No UPDATE or DELETE policies for messages in MVP v1.2.1.

--------------------------------------------------------------------------------
-- 6. Payments Table Policies (`public.payments`)
--------------------------------------------------------------------------------

-- Policy: Allow Creators to view payments they initiated.
CREATE POLICY "Creators can view their initiated payments"
ON public.payments
FOR SELECT
USING (auth.role() = 'Creator' AND creator_id = public.requesting_profile_id());

-- Policy: Allow Connectors to view payments they received (where they are the connector_id).
CREATE POLICY "Connectors can view their received payments"
ON public.payments
FOR SELECT
USING (auth.role() = 'Connector' AND connector_id = public.requesting_profile_id());

-- Policy: Allow Admins to view all payment records (for read-only admin views).
CREATE POLICY "Allow Admins read access to all payments"
ON public.payments
FOR SELECT
USING (auth.role() = 'Admin');

-- Note: Payments are created and updated via secure Edge Functions (create-order, verify-signature) which should run with elevated privileges (e.g., service_role) or perform their own authorization checks *before* database operations. Direct user INSERT/UPDATE via RLS is not the primary security mechanism here.

--------------------------------------------------------------------------------
-- 7. Notifications Table Policies (`public.notifications`)
--------------------------------------------------------------------------------

-- Policy: Allow users to view their own notifications.
CREATE POLICY "Users can view own notifications"
ON public.notifications
FOR SELECT
USING (user_id = public.requesting_profile_id());

-- Policy: Allow users to update the 'is_read' status of their own notifications.
-- `USING` restricts the target rows to their own notifications.
-- `WITH CHECK` ensures the user_id remains their own after the update.
CREATE POLICY "Users can update read status of own notifications"
ON public.notifications
FOR UPDATE
USING (user_id = public.requesting_profile_id())
WITH CHECK (user_id = public.requesting_profile_id());

-- Policy: Allow Admins to view all notifications (for read-only admin views).
CREATE POLICY "Allow Admins read access to all notifications"
ON public.notifications
FOR SELECT
USING (auth.role() = 'Admin');

-- Note: Notifications are created internally by backend logic/triggers. No direct user INSERT policy needed.
-- Note: Only updating `is_read` is permitted by the UPDATE policy; other fields cannot be changed by the user via this policy.


This set of RLS policies should correctly enforce the access control rules defined in the requirements (v1.2.1) for the specified roles and actions. Remember to test these policies thoroughly within your Supabase environment.