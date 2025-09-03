-- Create achievements table if it doesn't exist
CREATE TABLE IF NOT EXISTS achievements (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  icon TEXT,
  category TEXT DEFAULT 'general',
  points INTEGER DEFAULT 0,
  rarity TEXT DEFAULT 'common' CHECK (rarity IN ('common', 'rare', 'epic', 'legendary')),
  requirements JSONB,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create player_achievements table with created_at column
CREATE TABLE IF NOT EXISTS player_achievements (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  player_id UUID REFERENCES players(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_id UUID REFERENCES achievements(id) ON DELETE CASCADE,
  progress INTEGER DEFAULT 0,
  is_completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(player_id, achievement_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_achievements_category ON achievements(category);
CREATE INDEX IF NOT EXISTS idx_achievements_rarity ON achievements(rarity);
CREATE INDEX IF NOT EXISTS idx_achievements_is_active ON achievements(is_active);

CREATE INDEX IF NOT EXISTS idx_player_achievements_player_id ON player_achievements(player_id);
CREATE INDEX IF NOT EXISTS idx_player_achievements_user_id ON player_achievements(user_id);
CREATE INDEX IF NOT EXISTS idx_player_achievements_achievement_id ON player_achievements(achievement_id);
CREATE INDEX IF NOT EXISTS idx_player_achievements_is_completed ON player_achievements(is_completed);
CREATE INDEX IF NOT EXISTS idx_player_achievements_created_at ON player_achievements(created_at);

-- Create triggers for updated_at timestamps
DROP TRIGGER IF EXISTS update_achievements_updated_at ON achievements;
CREATE TRIGGER update_achievements_updated_at
  BEFORE UPDATE ON achievements
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_player_achievements_updated_at ON player_achievements;
CREATE TRIGGER update_player_achievements_updated_at
  BEFORE UPDATE ON player_achievements
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert some default achievements
INSERT INTO achievements (name, description, icon, category, points, rarity, requirements) VALUES
('First Goal', 'Score your first goal', '⚽', 'scoring', 10, 'common', '{"goals": 1}'),
('Hat Trick', 'Score 3 goals in a single match', '🎩', 'scoring', 50, 'rare', '{"goals_in_match": 3}'),
('Team Player', 'Get your first assist', '🤝', 'teamwork', 15, 'common', '{"assists": 1}'),
('Playmaker', 'Get 10 assists', '🎯', 'teamwork', 100, 'epic', '{"assists": 10}'),
('Clean Sheet', 'Keep a clean sheet as goalkeeper', '🧤', 'defending', 25, 'common', '{"saves_without_conceding": 1}'),
('Wall', 'Make 10 saves in a single match', '🧱', 'defending', 75, 'rare', '{"saves_in_match": 10}'),
('Winner', 'Win your first match', '🏆', 'general', 20, 'common', '{"wins": 1}'),
('Champion', 'Win 10 matches', '👑', 'general', 200, 'epic', '{"wins": 10}'),
('Veteran', 'Play 50 matches', '🎖️', 'general', 150, 'rare', '{"matches_played": 50}'),
('Legend', 'Reach level 10', '⭐', 'progression', 500, 'legendary', '{"level": 10}')
ON CONFLICT (name) DO NOTHING;