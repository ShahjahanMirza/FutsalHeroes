-- Migration to fix match_invitations table schema
-- Add missing from_team_id and to_team_id columns

-- Add the missing columns to match_invitations table
ALTER TABLE match_invitations 
ADD COLUMN IF NOT EXISTS from_team_id UUID REFERENCES teams(id) ON DELETE CASCADE,
ADD COLUMN IF NOT EXISTS to_team_id UUID REFERENCES teams(id) ON DELETE CASCADE;

-- Create indexes for the new columns
CREATE INDEX IF NOT EXISTS idx_match_invitations_from_team_id ON match_invitations(from_team_id);
CREATE INDEX IF NOT EXISTS idx_match_invitations_to_team_id ON match_invitations(to_team_id);

-- Update RLS policies to use the new columns (they already exist in add_rls_policies.sql)
-- The policies in add_rls_policies.sql already reference from_team_id and to_team_id
-- so they will work once these columns are added

-- Note: The existing team_id column can be kept for backward compatibility
-- or removed in a future migration if no longer needed