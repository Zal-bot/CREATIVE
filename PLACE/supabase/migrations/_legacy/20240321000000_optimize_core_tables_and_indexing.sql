-- Optimize core tables and add necessary indexes
BEGIN;

-- 1. Add soft delete functionality to users table
ALTER TABLE users 
ADD COLUMN deleted_at TIMESTAMPTZ,
ADD COLUMN is_deleted BOOLEAN GENERATED ALWAYS AS (deleted_at IS NOT NULL) STORED;

-- 2. Add profile completion tracking
ALTER TABLE users 
ADD COLUMN profile_completion_status JSONB DEFAULT '{
    "basic_info": false,
    "skills": false,
    "portfolio": false,
    "verification": false
}'::jsonb,
ADD COLUMN profile_completion_percentage INT GENERATED ALWAYS AS (
    (CASE WHEN display_name IS NOT NULL AND bio IS NOT NULL THEN 25 ELSE 0 END +
     CASE WHEN EXISTS (SELECT 1 FROM user_skills WHERE user_id = users.id LIMIT 1) THEN 25 ELSE 0 END +
     CASE WHEN portfolio_url IS NOT NULL THEN 25 ELSE 0 END +
     CASE WHEN email_verified = true THEN 25 ELSE 0 END)
) STORED;

-- 3. Add email verification enforcement
ALTER TABLE users 
ADD COLUMN email_verified BOOLEAN DEFAULT FALSE,
ADD COLUMN email_verification_token UUID,
ADD COLUMN email_verification_sent_at TIMESTAMPTZ;

-- 4. Add rate limiting support for authentication
CREATE TABLE auth_rate_limits (
    ip_address INET PRIMARY KEY,
    attempt_count INT DEFAULT 1,
    first_attempt_at TIMESTAMPTZ DEFAULT NOW(),
    last_attempt_at TIMESTAMPTZ DEFAULT NOW(),
    is_blocked BOOLEAN DEFAULT FALSE,
    blocked_until TIMESTAMPTZ
);

-- 5. Add critical indexes for performance
-- Users table indexes
CREATE INDEX IF NOT EXISTS idx_users_auth_id ON users(auth_id);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_email_verified ON users(email_verified) WHERE email_verified = TRUE;
CREATE INDEX IF NOT EXISTS idx_users_deleted_at ON users(deleted_at) WHERE deleted_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_users_experience_level ON users(experience_level);
CREATE INDEX IF NOT EXISTS idx_users_rating ON users(rating);

-- User skills indexes
CREATE INDEX IF NOT EXISTS idx_user_skills_user_id ON user_skills(user_id);
CREATE INDEX IF NOT EXISTS idx_user_skills_skill_id ON user_skills(skill_id);
CREATE INDEX IF NOT EXISTS idx_user_skills_composite ON user_skills(user_id, skill_id);

-- Skills table index
CREATE INDEX IF NOT EXISTS idx_skills_name ON skills(name);

-- 6. Add constraints and validations
ALTER TABLE users
ADD CONSTRAINT valid_portfolio_url 
CHECK (portfolio_url IS NULL OR portfolio_url ~* '^https?://.*$');

-- 7. Update RLS policies for soft delete
DROP POLICY IF EXISTS "Users can view all profiles" ON users;
CREATE POLICY "Users can view all active profiles"
    ON users FOR SELECT
    TO authenticated
    USING (deleted_at IS NULL);

-- 8. Create functions for soft delete management
CREATE OR REPLACE FUNCTION soft_delete_user(user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    UPDATE users
    SET deleted_at = NOW()
    WHERE id = user_id
    AND deleted_at IS NULL;
    RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 9. Create function to track profile completion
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
        to_jsonb(NEW.email_verified)
    );
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_profile_completion_status
    BEFORE INSERT OR UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_profile_completion_status();

-- 10. Add caching support via materialized view for frequently accessed profile data
CREATE MATERIALIZED VIEW cached_user_profiles AS
SELECT 
    u.id,
    u.display_name,
    u.role,
    u.experience_level,
    u.rating,
    u.completed_jobs_count,
    array_agg(s.name) as skills
FROM users u
LEFT JOIN user_skills us ON u.id = us.user_id
LEFT JOIN skills s ON us.skill_id = s.id
WHERE u.deleted_at IS NULL
GROUP BY u.id, u.display_name, u.role, u.experience_level, u.rating, u.completed_jobs_count;

CREATE UNIQUE INDEX ON cached_user_profiles(id);

-- Function to refresh cached profiles
CREATE OR REPLACE FUNCTION refresh_cached_profiles()
RETURNS TRIGGER AS $$
BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY cached_user_profiles;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_refresh_cached_profiles
    AFTER INSERT OR UPDATE OR DELETE ON users
    FOR EACH STATEMENT
    EXECUTE FUNCTION refresh_cached_profiles();

COMMIT; 