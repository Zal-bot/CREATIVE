-- Migration: Drop the profiles table and all related triggers, functions, and policies

-- Drop triggers and functions related to profiles
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();
DROP FUNCTION IF EXISTS replicate_profile_to_user();
DROP TRIGGER IF EXISTS profiles_to_users_after_insert ON profiles;

-- Drop the profiles table
DROP TABLE IF EXISTS profiles CASCADE;

-- Drop any remaining policies on profiles
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Users can set their own role" ON profiles;
DROP POLICY IF EXISTS "Profiles are viewable by authenticated users" ON profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles; 