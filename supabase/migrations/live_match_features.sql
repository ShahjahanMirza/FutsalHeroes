-- Live Match Features Migration
-- Add tables and features for real-time match functionality

-- Add live match state table
CREATE TABLE IF NOT EXISTS live_matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'active', 'paused', 'ended')),
  current_half INTEGER DEFAULT 1 CHECK (current_half IN (1, 2)),
  elapsed_time INTEGER DEFAULT 0, -- in seconds
  home_formation TEXT DEFAULT '2-2',
  away_formation TEXT DEFAULT '2-2',
  home_lineup JSONB DEFAULT '[]',
  away_lineup JSONB DEFAULT '[]',
  field_events JSONB DEFAULT '[]', -- real-time field events
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add match confirmations table
CREATE TABLE IF NOT EXISTS match_confirmations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  confirmed_score_home INTEGER NOT NULL,
  confirmed_score_away INTEGER NOT NULL,
  confirmed_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(match_id, team_id)
);

-- Add player positions table for real-time tracking
CREATE TABLE IF NOT EXISTS player_positions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  live_match_id UUID NOT NULL REFERENCES live_matches(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  position_x DECIMAL(5,2) DEFAULT 0, -- field position coordinates
  position_y DECIMAL(5,2) DEFAULT 0,
  is_on_field BOOLEAN DEFAULT true,
  is_goalkeeper BOOLEAN DEFAULT false,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(live_match_id, player_id)
);

-- Add team selections table
CREATE TABLE IF NOT EXISTS team_selections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  selected_team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  selected_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(match_id, user_id)
);

-- Add enhanced match events table for real-time events
CREATE TABLE IF NOT EXISTS live_match_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  live_match_id UUID NOT NULL REFERENCES live_matches(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN ('goal', 'assist', 'save', 'conceded', 'substitution', 'formation_change', 'player_move')),
  player_id UUID REFERENCES players(id) ON DELETE SET NULL,
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  event_data JSONB DEFAULT '{}', -- flexible data for different event types
  timestamp_in_match INTEGER NOT NULL, -- seconds from match start
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_live_matches_match_id ON live_matches(match_id);
CREATE INDEX IF NOT EXISTS idx_live_matches_status ON live_matches(status);
CREATE INDEX IF NOT EXISTS idx_player_positions_live_match ON player_positions(live_match_id);
CREATE INDEX IF NOT EXISTS idx_player_positions_player ON player_positions(player_id);
CREATE INDEX IF NOT EXISTS idx_live_match_events_live_match ON live_match_events(live_match_id);
CREATE INDEX IF NOT EXISTS idx_live_match_events_timestamp ON live_match_events(timestamp_in_match);
CREATE INDEX IF NOT EXISTS idx_team_selections_match ON team_selections(match_id);
CREATE INDEX IF NOT EXISTS idx_team_selections_user ON team_selections(user_id);
CREATE INDEX IF NOT EXISTS idx_match_confirmations_match ON match_confirmations(match_id);

-- Enable RLS on all tables
ALTER TABLE live_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_confirmations ENABLE ROW LEVEL SECURITY;
ALTER TABLE player_positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_selections ENABLE ROW LEVEL SECURITY;
ALTER TABLE live_match_events ENABLE ROW LEVEL SECURITY;

-- RLS Policies for live_matches
CREATE POLICY "Users can view live matches they participate in" ON live_matches
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM matches m
      JOIN team_members tm ON (tm.team_id = m.home_team_id OR tm.team_id = m.away_team_id)
      WHERE m.id = match_id AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update live matches they participate in" ON live_matches
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM matches m
      JOIN team_members tm ON (tm.team_id = m.home_team_id OR tm.team_id = m.away_team_id)
      WHERE m.id = match_id AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert live matches for their matches" ON live_matches
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM matches m
      JOIN team_members tm ON (tm.team_id = m.home_team_id OR tm.team_id = m.away_team_id)
      WHERE m.id = match_id AND tm.user_id = auth.uid()
    )
  );

-- RLS Policies for player_positions
CREATE POLICY "Users can view player positions in their matches" ON player_positions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM live_matches lm
      JOIN matches m ON m.id = lm.match_id
      JOIN team_members tm ON (tm.team_id = m.home_team_id OR tm.team_id = m.away_team_id)
      WHERE lm.id = live_match_id AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update player positions in their matches" ON player_positions
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM live_matches lm
      JOIN matches m ON m.id = lm.match_id
      JOIN team_members tm ON (tm.team_id = m.home_team_id OR tm.team_id = m.away_team_id)
      WHERE lm.id = live_match_id AND tm.user_id = auth.uid()
    )
  );

-- RLS Policies for live_match_events
CREATE POLICY "Users can view events in their matches" ON live_match_events
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM live_matches lm
      JOIN matches m ON m.id = lm.match_id
      JOIN team_members tm ON (tm.team_id = m.home_team_id OR tm.team_id = m.away_team_id)
      WHERE lm.id = live_match_id AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert events in their matches" ON live_match_events
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM live_matches lm
      JOIN matches m ON m.id = lm.match_id
      JOIN team_members tm ON (tm.team_id = m.home_team_id OR tm.team_id = m.away_team_id)
      WHERE lm.id = live_match_id AND tm.user_id = auth.uid()
    )
  );

-- RLS Policies for team_selections
CREATE POLICY "Users can manage their own team selections" ON team_selections
  FOR ALL USING (user_id = auth.uid());

-- RLS Policies for match_confirmations
CREATE POLICY "Users can view confirmations for their matches" ON match_confirmations
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM matches m
      JOIN team_members tm ON (tm.team_id = m.home_team_id OR tm.team_id = m.away_team_id)
      WHERE m.id = match_id AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert confirmations for their matches" ON match_confirmations
  FOR INSERT WITH CHECK (
    user_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM matches m
      JOIN team_members tm ON (tm.team_id = m.home_team_id OR tm.team_id = m.away_team_id)
      WHERE m.id = match_id AND tm.user_id = auth.uid() AND tm.team_id = team_id
    )
  );

-- Grant permissions to authenticated users
GRANT ALL PRIVILEGES ON live_matches TO authenticated;
GRANT ALL PRIVILEGES ON match_confirmations TO authenticated;
GRANT ALL PRIVILEGES ON player_positions TO authenticated;
GRANT ALL PRIVILEGES ON team_selections TO authenticated;
GRANT ALL PRIVILEGES ON live_match_events TO authenticated;

-- Grant read access to anon users for public data
GRANT SELECT ON live_matches TO anon;
GRANT SELECT ON player_positions TO anon;
GRANT SELECT ON live_match_events TO anon;

-- Create function to update live match timestamp
CREATE OR REPLACE FUNCTION update_live_match_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for live_matches
CREATE TRIGGER update_live_matches_updated_at
  BEFORE UPDATE ON live_matches
  FOR EACH ROW
  EXECUTE FUNCTION update_live_match_updated_at();

-- Create trigger for player_positions
CREATE TRIGGER update_player_positions_updated_at
  BEFORE UPDATE ON player_positions
  FOR EACH ROW
  EXECUTE FUNCTION update_live_match_updated_at();