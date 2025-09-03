-- Fix live_matches table schema to include missing columns
-- This migration adds the missing columns that the application expects

-- Add missing columns to live_matches table
ALTER TABLE live_matches 
ADD COLUMN IF NOT EXISTS home_team_id UUID REFERENCES teams(id),
ADD COLUMN IF NOT EXISTS away_team_id UUID REFERENCES teams(id),
ADD COLUMN IF NOT EXISTS home_score INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS away_score INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS match_time INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS is_timer_running BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS current_goalkeeper_home UUID REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS current_goalkeeper_away UUID REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS home_team_confirmed BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS away_team_confirmed BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id);

-- Update the status check constraint to include all expected values
ALTER TABLE live_matches DROP CONSTRAINT IF EXISTS live_matches_status_check;
ALTER TABLE live_matches ADD CONSTRAINT live_matches_status_check 
  CHECK (status IN ('waiting', 'active', 'paused', 'ended', 'confirmed'));

-- Create indexes for the new columns
CREATE INDEX IF NOT EXISTS idx_live_matches_home_team ON live_matches(home_team_id);
CREATE INDEX IF NOT EXISTS idx_live_matches_away_team ON live_matches(away_team_id);
CREATE INDEX IF NOT EXISTS idx_live_matches_created_by ON live_matches(created_by);

-- Update RLS policies to include the new columns
DROP POLICY IF EXISTS "Users can view live matches they participate in" ON live_matches;
DROP POLICY IF EXISTS "Users can insert live matches for their matches" ON live_matches;
DROP POLICY IF EXISTS "Users can update live matches they participate in" ON live_matches;

-- Create updated RLS policies
CREATE POLICY "Users can view live matches they participate in" ON live_matches
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM team_members tm
      WHERE (tm.team_id = live_matches.home_team_id OR tm.team_id = live_matches.away_team_id)
      AND tm.user_id = auth.uid()
    )
    OR created_by = auth.uid()
  );

CREATE POLICY "Users can insert live matches for their teams" ON live_matches
  FOR INSERT WITH CHECK (
    created_by = auth.uid() AND
    (
      EXISTS (
        SELECT 1 FROM team_members tm
        WHERE (tm.team_id = live_matches.home_team_id OR tm.team_id = live_matches.away_team_id)
        AND tm.user_id = auth.uid()
      )
      OR (home_team_id IS NULL AND away_team_id IS NULL) -- Allow for unregistered team matches
    )
  );

CREATE POLICY "Users can update live matches they participate in" ON live_matches
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM team_members tm
      WHERE (tm.team_id = live_matches.home_team_id OR tm.team_id = live_matches.away_team_id)
      AND tm.user_id = auth.uid()
    )
    OR created_by = auth.uid()
  );