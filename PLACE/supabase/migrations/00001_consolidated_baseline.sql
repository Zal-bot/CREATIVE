-- =============================================================================
-- CREATIVE CONNECT — CONSOLIDATED BASELINE SCHEMA
-- Migration: 00001_consolidated_baseline.sql
-- Purpose:   Bootstrap the schema on a clean Supabase instance.
--            Consolidates all legacy migrations into one idempotent script.
--            This is the authoritative schema (S8 enum alignment + S12 consolidation).
-- =============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enum Types
-- ---------------------------------------------------------------------------

-- user_role
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('creator', 'connector', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- connection_status
DO $$ BEGIN
  CREATE TYPE connection_status AS ENUM ('pending', 'accepted', 'rejected', 'completed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- experience_level
DO $$ BEGIN
  CREATE TYPE experience_level AS ENUM ('beginner', 'intermediate', 'expert', 'professional');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- video_length
DO $$ BEGIN
  CREATE TYPE video_length AS ENUM ('short', 'medium', 'long');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- application_status
DO $$ BEGIN
  CREATE TYPE application_status AS ENUM (
    'pending', 'under_review', 'accepted', 'rejected', 'withdrawn', 'expired'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- job_status — all S8 values + 'deleted' for soft-delete support
DO $$ BEGIN
  CREATE TYPE job_status AS ENUM (
    'draft',
    'open',
    'active',
    'paused',
    'assigned',
    'in_progress',
    'completed',
    'cancelled',
    'deleted'
  );
EXCEPTION WHEN duplicate_object THEN
  -- Ensure all values exist (idempotent adds for S8 alignment)
  BEGIN
    ALTER TYPE job_status ADD VALUE IF NOT EXISTS 'draft';
  EXCEPTION WHEN others THEN NULL; END;
  BEGIN
    ALTER TYPE job_status ADD VALUE IF NOT EXISTS 'open';
  EXCEPTION WHEN others THEN NULL; END;
  BEGIN
    ALTER TYPE job_status ADD VALUE IF NOT EXISTS 'active';
  EXCEPTION WHEN others THEN NULL; END;
  BEGIN
    ALTER TYPE job_status ADD VALUE IF NOT EXISTS 'paused';
  EXCEPTION WHEN others THEN NULL; END;
  BEGIN
    ALTER TYPE job_status ADD VALUE IF NOT EXISTS 'assigned';
  EXCEPTION WHEN others THEN NULL; END;
  BEGIN
    ALTER TYPE job_status ADD VALUE IF NOT EXISTS 'in_progress';
  EXCEPTION WHEN others THEN NULL; END;
  BEGIN
    ALTER TYPE job_status ADD VALUE IF NOT EXISTS 'completed';
  EXCEPTION WHEN others THEN NULL; END;
  BEGIN
    ALTER TYPE job_status ADD VALUE IF NOT EXISTS 'cancelled';
  EXCEPTION WHEN others THEN NULL; END;
  BEGIN
    ALTER TYPE job_status ADD VALUE IF NOT EXISTS 'deleted';
  EXCEPTION WHEN others THEN NULL; END;
END $$;

-- ---------------------------------------------------------------------------
-- Core Tables
-- ---------------------------------------------------------------------------

-- skills
CREATE TABLE IF NOT EXISTS skills (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- users
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  auth_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  role user_role NOT NULL,
  bio TEXT,
  portfolio_url TEXT,
  experience_level experience_level,
  profile_image_url TEXT,
  completed_jobs_count INT DEFAULT 0,
  rating DECIMAL(2,1) DEFAULT 0.0,
  member_since TIMESTAMPTZ DEFAULT NOW(),
  -- Soft delete
  deleted_at TIMESTAMPTZ,
  is_deleted BOOLEAN GENERATED ALWAYS AS (deleted_at IS NOT NULL) STORED,
  -- Profile completion
  profile_completion_status JSONB DEFAULT '{"basic_info":false,"skills":false,"portfolio":false,"verification":false}'::jsonb,
  -- Email verification
  email_verified BOOLEAN DEFAULT FALSE,
  email_verification_token UUID,
  email_verification_sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT valid_portfolio_url CHECK (portfolio_url IS NULL OR portfolio_url ~* '^https?://.*$')
);

-- user_skills
CREATE TABLE IF NOT EXISTS user_skills (
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  skill_id UUID REFERENCES skills(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, skill_id)
);

-- job_skills
CREATE TABLE IF NOT EXISTS job_skills (
  job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
  skill_id UUID REFERENCES skills(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (job_id, skill_id)
);

-- jobs
CREATE TABLE IF NOT EXISTS jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  creator_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  video_length video_length,
  min_budget DECIMAL(10,2) NOT NULL,
  max_budget DECIMAL(10,2) NOT NULL,
  deadline TIMESTAMPTZ NOT NULL,
  status job_status DEFAULT 'draft' NOT NULL,
  assigned_to UUID REFERENCES users(id),
  deleted_at TIMESTAMPTZ,
  last_edited_at TIMESTAMPTZ,
  job_length TEXT,
  requirements TEXT,
  location TEXT,
  skills TEXT[] DEFAULT ARRAY[]::TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- job_attachments
CREATE TABLE IF NOT EXISTS job_attachments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_size INT NOT NULL, -- in bytes
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- job_applications
CREATE TABLE IF NOT EXISTS job_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID REFERENCES jobs(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  status application_status DEFAULT 'pending' NOT NULL,
  proposed_rate DECIMAL(10,2),
  cover_letter TEXT,
  portfolio_links TEXT[] DEFAULT ARRAY[]::TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(job_id, user_id)
);

-- job_status_history
CREATE TABLE IF NOT EXISTS job_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID REFERENCES jobs(id) ON DELETE CASCADE NOT NULL,
  old_status job_status,
  new_status job_status NOT NULL,
  changed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- application_status_history
CREATE TABLE IF NOT EXISTS application_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID REFERENCES job_applications(id) ON DELETE CASCADE NOT NULL,
  old_status application_status,
  new_status application_status NOT NULL,
  changed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- job_edit_history
CREATE TABLE IF NOT EXISTS job_edit_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID REFERENCES jobs(id) ON DELETE CASCADE NOT NULL,
  field_name TEXT NOT NULL,
  old_value TEXT,
  new_value TEXT,
  edited_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- connections
CREATE TABLE IF NOT EXISTS connections (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  connector_id UUID REFERENCES users(id) NOT NULL,
  creator_id UUID REFERENCES users(id) NOT NULL,
  status connection_status DEFAULT 'pending',
  message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  CONSTRAINT different_users CHECK (connector_id != creator_id)
);

-- messages
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sender_id UUID REFERENCES users(id) ON DELETE CASCADE,
  receiver_id UUID REFERENCES users(id) ON DELETE CASCADE,
  job_id UUID REFERENCES jobs(id) ON DELETE SET NULL,
  content TEXT NOT NULL,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- products
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  creator_id UUID REFERENCES users(id) NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  availability INTEGER NOT NULL DEFAULT 0,
  images TEXT[] DEFAULT ARRAY[]::TEXT[],
  category TEXT,
  status TEXT DEFAULT 'active',
  tags TEXT[] DEFAULT ARRAY[]::TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- reviews
CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  creator_id UUID REFERENCES users(id) NOT NULL,
  connector_id UUID REFERENCES users(id) NOT NULL,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5) NOT NULL,
  comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  CONSTRAINT different_reviewers CHECK (creator_id != connector_id)
);

-- notifications
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  data JSONB DEFAULT '{}',
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- auth_rate_limits
CREATE TABLE IF NOT EXISTS auth_rate_limits (
  ip_address INET PRIMARY KEY,
  attempt_count INT DEFAULT 1,
  first_attempt_at TIMESTAMPTZ DEFAULT NOW(),
  last_attempt_at TIMESTAMPTZ DEFAULT NOW(),
  is_blocked BOOLEAN DEFAULT FALSE,
  blocked_until TIMESTAMPTZ
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_users_auth_id ON users(auth_id);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_email_verified ON users(email_verified) WHERE email_verified = TRUE;
CREATE INDEX IF NOT EXISTS idx_users_deleted_at ON users(deleted_at) WHERE deleted_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_user_skills_user_id ON user_skills(user_id);
CREATE INDEX IF NOT EXISTS idx_user_skills_skill_id ON user_skills(skill_id);
CREATE INDEX IF NOT EXISTS idx_skills_name ON skills(name);

CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_creator_id ON jobs(creator_id);
CREATE INDEX IF NOT EXISTS idx_jobs_assigned_to ON jobs(assigned_to);
CREATE INDEX IF NOT EXISTS idx_jobs_created_at ON jobs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_deleted_at ON jobs(deleted_at) WHERE deleted_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_jobs_last_edited_at ON jobs(last_edited_at DESC);

CREATE INDEX IF NOT EXISTS idx_job_applications_job_id ON job_applications(job_id);
CREATE INDEX IF NOT EXISTS idx_job_applications_user_id ON job_applications(user_id);
CREATE INDEX IF NOT EXISTS idx_job_applications_status ON job_applications(status);
CREATE INDEX IF NOT EXISTS idx_job_applications_created_at ON job_applications(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_job_status_history_job_id ON job_status_history(job_id);
CREATE INDEX IF NOT EXISTS idx_job_status_history_created_at ON job_status_history(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_application_status_history_application_id ON application_status_history(application_id);
CREATE INDEX IF NOT EXISTS idx_application_status_history_created_at ON application_status_history(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_job_edit_history_job_id ON job_edit_history(job_id);
CREATE INDEX IF NOT EXISTS idx_job_edit_history_created_at ON job_edit_history(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read_at ON notifications(read_at) WHERE read_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE application_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_edit_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_attachments ENABLE ROW LEVEL SECURITY;

-- Users policies
DROP POLICY IF EXISTS "Users can view all active profiles" ON users;
CREATE POLICY "Users can view all active profiles"
  ON users FOR SELECT TO authenticated
  USING (deleted_at IS NULL);

DROP POLICY IF EXISTS "Users can update their own profile" ON users;
CREATE POLICY "Users can update their own profile"
  ON users FOR UPDATE TO authenticated
  USING (auth.uid() = auth_id);

DROP POLICY IF EXISTS "Users can insert their own profile" ON users;
CREATE POLICY "Users can insert their own profile"
  ON users FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = auth_id);

-- Skills policies
DROP POLICY IF EXISTS "Skills are viewable by everyone" ON skills;
CREATE POLICY "Skills are viewable by everyone"
  ON skills FOR SELECT TO authenticated USING (true);

-- Jobs policies
DROP POLICY IF EXISTS "Anyone can view active jobs" ON jobs;
CREATE POLICY "Anyone can view active jobs"
  ON jobs FOR SELECT TO authenticated
  USING (deleted_at IS NULL);

DROP POLICY IF EXISTS "Creators can create jobs" ON jobs;
CREATE POLICY "Creators can create jobs"
  ON jobs FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM users WHERE auth_id = auth.uid() AND role = 'creator')
  );

DROP POLICY IF EXISTS "Creators can update their own jobs" ON jobs;
CREATE POLICY "Creators can update their own jobs"
  ON jobs FOR UPDATE TO authenticated
  USING (creator_id IN (SELECT id FROM users WHERE auth_id = auth.uid()));

-- Job applications policies
DROP POLICY IF EXISTS "Users can view relevant applications" ON job_applications;
CREATE POLICY "Users can view relevant applications"
  ON job_applications FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM jobs
      WHERE jobs.id = job_applications.job_id
      AND jobs.creator_id IN (SELECT id FROM users WHERE auth_id = auth.uid())
    )
    OR user_id IN (SELECT id FROM users WHERE auth_id = auth.uid())
  );

DROP POLICY IF EXISTS "Connectors can create applications" ON job_applications;
CREATE POLICY "Connectors can create applications"
  ON job_applications FOR INSERT TO authenticated
  WITH CHECK (
    user_id IN (SELECT id FROM users WHERE auth_id = auth.uid() AND role = 'connector')
    AND EXISTS (
      SELECT 1 FROM jobs
      WHERE jobs.id = job_applications.job_id
      AND jobs.status = 'active'
      AND jobs.deleted_at IS NULL
    )
  );

DROP POLICY IF EXISTS "Users can update their own applications" ON job_applications;
CREATE POLICY "Users can update their own applications"
  ON job_applications FOR UPDATE TO authenticated
  USING (
    user_id IN (SELECT id FROM users WHERE auth_id = auth.uid())
    AND status IN ('pending', 'under_review')
  );

-- Job status history policies
DROP POLICY IF EXISTS "Users can view status history for their jobs" ON job_status_history;
CREATE POLICY "Users can view status history for their jobs"
  ON job_status_history FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM jobs
      WHERE jobs.id = job_status_history.job_id
      AND (
        jobs.creator_id IN (SELECT id FROM users WHERE auth_id = auth.uid())
        OR jobs.assigned_to IN (SELECT id FROM users WHERE auth_id = auth.uid())
      )
    )
  );

-- Application status history policies
DROP POLICY IF EXISTS "Users can view their application history" ON application_status_history;
CREATE POLICY "Users can view their application history"
  ON application_status_history FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM job_applications ja
      JOIN jobs j ON ja.job_id = j.id
      WHERE ja.id = application_status_history.application_id
      AND (
        ja.user_id IN (SELECT id FROM users WHERE auth_id = auth.uid())
        OR j.creator_id IN (SELECT id FROM users WHERE auth_id = auth.uid())
      )
    )
  );

-- Job edit history policies
DROP POLICY IF EXISTS "Creators can view edit history for their jobs" ON job_edit_history;
CREATE POLICY "Creators can view edit history for their jobs"
  ON job_edit_history FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM jobs
      WHERE jobs.id = job_edit_history.job_id
      AND jobs.creator_id IN (SELECT id FROM users WHERE auth_id = auth.uid())
    )
  );

-- Messages policies
DROP POLICY IF EXISTS "Users can view their own messages" ON messages;
CREATE POLICY "Users can view their own messages"
  ON messages FOR SELECT TO authenticated
  USING (
    sender_id IN (SELECT id FROM users WHERE auth_id = auth.uid())
    OR receiver_id IN (SELECT id FROM users WHERE auth_id = auth.uid())
  );

DROP POLICY IF EXISTS "Users can send messages" ON messages;
CREATE POLICY "Users can send messages"
  ON messages FOR INSERT TO authenticated
  WITH CHECK (
    sender_id IN (SELECT id FROM users WHERE auth_id = auth.uid())
  );

-- Job attachments policies
DROP POLICY IF EXISTS "Anyone can view job attachments" ON job_attachments;
CREATE POLICY "Anyone can view job attachments"
  ON job_attachments FOR SELECT TO authenticated USING (true);

-- Job skills policies
DROP POLICY IF EXISTS "Anyone can view job skills" ON job_skills;
CREATE POLICY "Anyone can view job skills"
  ON job_skills FOR SELECT TO authenticated USING (true);

-- Connections policies
DROP POLICY IF EXISTS "Users can view their own connections" ON connections;
CREATE POLICY "Users can view their own connections"
  ON connections FOR SELECT TO authenticated
  USING (auth.uid() = connector_id OR auth.uid() = creator_id);

-- Products policies
DROP POLICY IF EXISTS "Products are viewable by everyone" ON products;
CREATE POLICY "Products are viewable by everyone"
  ON products FOR SELECT USING (status = 'active');

DROP POLICY IF EXISTS "Creators can manage their products" ON products;
CREATE POLICY "Creators can manage their products"
  ON products FOR ALL TO authenticated
  USING (
    auth.uid() = creator_id
    AND EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'creator')
  );

-- Notifications policies
DROP POLICY IF EXISTS "Users can view their own notifications" ON notifications;
CREATE POLICY "Users can view their own notifications"
  ON notifications FOR SELECT TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE auth_id = auth.uid()));

DROP POLICY IF EXISTS "Users can update their own notifications" ON notifications;
CREATE POLICY "Users can update their own notifications"
  ON notifications FOR UPDATE TO authenticated
  USING (user_id IN (SELECT id FROM users WHERE auth_id = auth.uid()));

-- ---------------------------------------------------------------------------
-- Functions
-- ---------------------------------------------------------------------------

-- Generic updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Auth handler: create user record on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (auth_id, display_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'creator')
  )
  ON CONFLICT (auth_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Job status change logger
CREATE OR REPLACE FUNCTION log_job_status_change()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO job_status_history (job_id, old_status, new_status, changed_by, reason)
    VALUES (
      NEW.id,
      OLD.status,
      NEW.status,
      (SELECT id FROM users WHERE auth_id = auth.uid()),
      'Status updated'
    );
    NEW.last_edited_at = NOW();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Application status change logger
CREATE OR REPLACE FUNCTION log_application_status_change()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO application_status_history (application_id, old_status, new_status, changed_by, reason)
    VALUES (
      NEW.id,
      OLD.status,
      NEW.status,
      (SELECT id FROM users WHERE auth_id = auth.uid()),
      'Status updated'
    );
    NEW.updated_at = NOW();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Job status transition validator
CREATE OR REPLACE FUNCTION validate_job_status_transition(
  p_job_id UUID,
  p_old_status job_status,
  p_new_status job_status
) RETURNS BOOLEAN AS $$
BEGIN
  CASE p_old_status
    WHEN 'draft'       THEN RETURN p_new_status IN ('active', 'deleted');
    WHEN 'active'      THEN RETURN p_new_status IN ('paused', 'assigned', 'cancelled', 'deleted');
    WHEN 'paused'      THEN RETURN p_new_status IN ('active', 'cancelled', 'deleted');
    WHEN 'assigned'    THEN RETURN p_new_status IN ('in_progress', 'cancelled');
    WHEN 'in_progress' THEN RETURN p_new_status IN ('completed', 'cancelled');
    WHEN 'completed'   THEN RETURN FALSE;
    WHEN 'cancelled'   THEN RETURN FALSE;
    WHEN 'deleted'     THEN RETURN FALSE;
    ELSE RETURN FALSE;
  END CASE;
END;
$$ LANGUAGE plpgsql;

-- Job assignment function
CREATE OR REPLACE FUNCTION assign_job_to_user(
  p_job_id UUID,
  p_application_id UUID
) RETURNS BOOLEAN AS $$
DECLARE
  v_user_id UUID;
  v_job_status job_status;
BEGIN
  SELECT user_id INTO v_user_id
  FROM job_applications WHERE id = p_application_id AND job_id = p_job_id;
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Application not found'; END IF;

  SELECT status INTO v_job_status FROM jobs WHERE id = p_job_id;
  IF v_job_status != 'active' THEN RAISE EXCEPTION 'Job must be active to assign'; END IF;

  UPDATE jobs SET status = 'assigned', assigned_to = v_user_id, updated_at = NOW()
  WHERE id = p_job_id;

  UPDATE job_applications SET status = 'accepted', updated_at = NOW()
  WHERE id = p_application_id;

  UPDATE job_applications SET status = 'rejected', updated_at = NOW()
  WHERE job_id = p_job_id AND id != p_application_id AND status IN ('pending', 'under_review');

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- Safe job deletion
CREATE OR REPLACE FUNCTION delete_job_safely(p_job_id UUID) RETURNS BOOLEAN AS $$
DECLARE
  v_application_count INTEGER;
  v_job_status job_status;
BEGIN
  SELECT status INTO v_job_status FROM jobs WHERE id = p_job_id AND deleted_at IS NULL;
  IF v_job_status IS NULL THEN RAISE EXCEPTION 'Job not found or already deleted'; END IF;

  SELECT COUNT(*) INTO v_application_count
  FROM job_applications WHERE job_id = p_job_id AND status IN ('pending', 'under_review', 'accepted');
  IF v_application_count > 0 THEN
    RAISE EXCEPTION 'Cannot delete job with active applications';
  END IF;

  UPDATE jobs SET status = 'deleted', deleted_at = NOW(), updated_at = NOW() WHERE id = p_job_id;

  UPDATE job_applications SET status = 'expired', updated_at = NOW()
  WHERE job_id = p_job_id AND status IN ('pending', 'under_review', 'rejected');

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- Profile completion updater
CREATE OR REPLACE FUNCTION update_profile_completion_status()
RETURNS TRIGGER AS $$
BEGIN
  NEW.profile_completion_status = jsonb_set(
    NEW.profile_completion_status,
    '{basic_info}',
    to_jsonb(NEW.display_name IS NOT NULL AND NEW.bio IS NOT NULL)
  );
  NEW.profile_completion_status = jsonb_set(
    NEW.profile_completion_status,
    '{portfolio}',
    to_jsonb(NEW.portfolio_url IS NOT NULL)
  );
  NEW.profile_completion_status = jsonb_set(
    NEW.profile_completion_status,
    '{verification}',
    to_jsonb(COALESCE(NEW.email_verified, FALSE))
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_jobs_updated_at ON jobs;
CREATE TRIGGER update_jobs_updated_at
  BEFORE UPDATE ON jobs FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_job_applications_updated_at ON job_applications;
CREATE TRIGGER update_job_applications_updated_at
  BEFORE UPDATE ON job_applications FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS job_status_change_trigger ON jobs;
CREATE TRIGGER job_status_change_trigger
  BEFORE UPDATE ON jobs FOR EACH ROW EXECUTE FUNCTION log_job_status_change();

DROP TRIGGER IF EXISTS application_status_change_trigger ON job_applications;
CREATE TRIGGER application_status_change_trigger
  BEFORE UPDATE ON job_applications FOR EACH ROW EXECUTE FUNCTION log_application_status_change();

DROP TRIGGER IF EXISTS trigger_update_profile_completion_status ON users;
CREATE TRIGGER trigger_update_profile_completion_status
  BEFORE INSERT OR UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_profile_completion_status();

-- ---------------------------------------------------------------------------
-- Seed: Common Skills
-- ---------------------------------------------------------------------------
INSERT INTO skills (name) VALUES
  ('Premiere Pro'), ('After Effects'), ('Gaming'), ('Color Grading'),
  ('Corporate'), ('Final Cut Pro'), ('Wedding'), ('Storytelling'),
  ('Social Media'), ('Fashion'), ('Short Form'), ('Documentary'), ('Long Form')
ON CONFLICT (name) DO NOTHING;

COMMIT;
