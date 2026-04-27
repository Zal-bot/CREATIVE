-- Filename: migrations/add_profile_replication_trigger.sql

-- ============================================================
-- Migration: Add/Update Trigger and Trigger Function for Replicating
--            Data from 'profiles' to 'users' Table
--
-- Purpose:
--   - Ensure that every new row inserted into the 'profiles' table
--     is automatically replicated into the 'users' table.
--   - Prevent duplicate entries in 'users' using ON CONFLICT DO NOTHING.
--   - This migration creates or replaces both the trigger function
--     and the trigger itself.
--
-- Assumptions:
--   - The 'profiles' table has only: id, email, role
--   - The 'users' table has at least: id, email, role (role is of type user_role)
--   - Data types for id and email are compatible between the two tables.
--   - The 'id' field is the primary key in both tables.
--   - If your schema differs, adjust the field list accordingly.
-- ============================================================

-- 1. Create or replace the trigger function that replicates data
CREATE OR REPLACE FUNCTION replicate_profile_to_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Insert the relevant fields from the new 'profiles' row into 'users'
  -- Explicitly cast NEW.role to user_role to match the users table type
  -- ON CONFLICT DO NOTHING prevents duplicate entries if the user already exists
  INSERT INTO users (
    id,
    email,
    role
  )
  VALUES (
    NEW.id,
    NEW.email,
    NEW.role::user_role
  )
  ON CONFLICT (id) DO NOTHING;

  -- Return the new row for further processing (standard for AFTER triggers)
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. Drop the existing trigger if it exists to avoid duplicates
DROP TRIGGER IF EXISTS profiles_to_users_after_insert ON profiles;

-- 3. Create the trigger to call the function after each insert on 'profiles'
CREATE TRIGGER profiles_to_users_after_insert
AFTER INSERT ON profiles
FOR EACH ROW
EXECUTE FUNCTION replicate_profile_to_user();

-- ============================================================
-- Notes:
-- - This migration ensures that every new user onboarded via 'profiles'
--   is also present in the 'users' table, supporting downstream features
--   such as job assignment.
-- - Only the fields present in 'profiles' (id, email, role) are replicated.
-- - The role field is explicitly cast to user_role to match the users table.
-- - If you add more fields to 'profiles' in the future, update this function
--   to replicate those fields as needed.
-- ============================================================ 