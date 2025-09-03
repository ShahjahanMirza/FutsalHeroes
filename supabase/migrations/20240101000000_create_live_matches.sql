-- Create live_matches table for real-time match functionality
CREATE TABLE live_matches (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  match_id UUID REFERENCES matches(id) ON DELETE CASCADE,
  home_team_id UUID REFERENCES teams(id),
  away_team_id UUID REFERENCES teams(id),
  home_score INTEGER DEFAULT 0,
  away_score INTEGER DEFAULT 0,
  match_time INTEGER DEFAULT 0, -- in seconds
  is_timer_running BOOLEAN DEFAULT false,
  status TEXT DEFAULT 'waiting' CHECK (status IN ('waiting', 'active', 'paused', 'ended', 'confirmed')),
  home_formation JSONB DEFAULT '{"formation": "2-2", "positions": []}',
  away_formation JSONB DEFAULT '{"formation": "2-2", "positions": []}',
  current_goalkeeper_home UUID REFERENCES users(id),
  current_goalkeeper_away UUID REFERENCES users(id),
  home_team_confirmed BOOLEAN DEFAULT false,
  away_team_confirmed BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create live_match_events table for real-time event tracking
CREATE TABLE live_match_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  live_match_id UUID REFERENCES live_matches(id) ON DELETE CASCADE,
  player_id UUID REFERENCES users(id),
  team_id UUID REFERENCES teams(id),
  event_type TEXT NOT NULL CHECK (event_type IN ('goal', 'assist', 'save', 'conceded', 'substitution', 'yellow_card', 'red_card')),
  event_time INTEGER NOT NULL, -- match time in seconds
  event_data JSONB DEFAULT '{}', -- additional event data
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create live_match_players table for tracking player positions and stats
CREATE TABLE live_match_players (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  live_match_id UUID REFERENCES live_matches(id) ON DELETE CASCADE,
  player_id UUID REFERENCES users(id),
  team_id UUID REFERENCES teams(id),
  position JSONB DEFAULT '{"x": 0, "y": 0}', -- field position
  is_on_field BOOLEAN DEFAULT true,
  is_goalkeeper BOOLEAN DEFAULT false,
  time_played INTEGER DEFAULT 0, -- in seconds
  goals INTEGER DEFAULT 0,
  assists INTEGER DEFAULT 0,
  saves INTEGER DEFAULT 0,
  conceded INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE live_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE live_match_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE live_match_players ENABLE ROW LEVEL SECURITY;

-- RLS Policies for live_matches
CREATE POLICY "Users can view live matches they are part of" ON live_matches
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM team_members tm
      WHERE (tm.team_id = live_matches.home_team_id OR tm.team_id = live_matches.away_team_id)
      AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update live matches they are part of" ON live_matches
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM team_members tm
      WHERE (tm.team_id = live_matches.home_team_id OR tm.team_id = live_matches.away_team_id)
      AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert live matches for their teams" ON live_matches
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM team_members tm
      WHERE (tm.team_id = live_matches.home_team_id OR tm.team_id = live_matches.away_team_id)
      AND tm.user_id = auth.uid()
    )
  );

-- RLS Policies for live_match_events
CREATE POLICY "Users can view events for matches they are part of" ON live_match_events
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM live_matches lm
      JOIN team_members tm ON (tm.team_id = lm.home_team_id OR tm.team_id = lm.away_team_id)
      WHERE lm.id = live_match_events.live_match_id
      AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert events for matches they are part of" ON live_match_events
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM live_matches lm
      JOIN team_members tm ON (tm.team_id = lm.home_team_id OR tm.team_id = lm.away_team_id)
      WHERE lm.id = live_match_events.live_match_id
      AND tm.user_id = auth.uid()
    )
  );

-- RLS Policies for live_match_players
CREATE POLICY "Users can view players for matches they are part of" ON live_match_players
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM live_matches lm
      JOIN team_members tm ON (tm.team_id = lm.home_team_id OR tm.team_id = lm.away_team_id)
      WHERE lm.id = live_match_players.live_match_id
      AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update players for matches they are part of" ON live_match_players
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM live_matches lm
      JOIN team_members tm ON (tm.team_id = lm.home_team_id OR tm.team_id = lm.away_team_id)
      WHERE lm.id = live_match_players.live_match_id
      AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert players for matches they are part of" ON live_match_players
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM live_matches lm
      JOIN team_members tm ON (tm.team_id = lm.home_team_id OR tm.team_id = lm.away_team_id)
      WHERE lm.id = live_match_players.live_match_id
      AND tm.user_id = auth.uid()
    )
  );

-- Grant permissions
GRANT ALL PRIVILEGES ON live_matches TO authenticated;
GRANT ALL PRIVILEGES ON live_match_events TO authenticated;
GRANT ALL PRIVILEGES ON live_match_players TO authenticated;
GRANT SELECT ON live_matches TO anon;
GRANT SELECT ON live_match_events TO anon;
GRANT SELECT ON live_match_players TO anon;

-- Create indexes for better performance
CREATE INDEX idx_live_matches_match_id ON live_matches(match_id);
CREATE INDEX idx_live_matches_teams ON live_matches(home_team_id, away_team_id);
CREATE INDEX idx_live_match_events_live_match_id ON live_match_events(live_match_id);
CREATE INDEX idx_live_match_events_player_id ON live_match_events(player_id);
CREATE INDEX idx_live_match_players_live_match_id ON live_match_players(live_match_id);
CREATE INDEX idx_live_match_players_player_id ON live_match_players(player_id);

-- Create updated_at trigger for live_matches
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_live_matches_updated_at BEFORE UPDATE ON live_matches
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_live_match_players_updated_at BEFORE UPDATE ON live_match_players
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();