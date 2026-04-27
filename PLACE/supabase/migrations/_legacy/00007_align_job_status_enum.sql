-- Add missing values to job_status enum
ALTER TYPE job_status ADD VALUE IF NOT EXISTS 'draft';
ALTER TYPE job_status ADD VALUE IF NOT EXISTS 'active';
ALTER TYPE job_status ADD VALUE IF NOT EXISTS 'paused';
ALTER TYPE job_status ADD VALUE IF NOT EXISTS 'assigned';
