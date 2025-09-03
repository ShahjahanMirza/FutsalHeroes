-- Create player_achievements table to track individual player badge progress
CREATE TABLE player_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_id TEXT NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
  progress INTEGER NOT NULL DEFAULT 0,
  max_progress INTEGER NOT NULL DEFAULT 1,
  earned BOOLEAN NOT NULL DEFAULT FALSE,
  earned_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Ensure unique combination of user and achievement
  UNIQUE(user_id, achievement_id)
);

-- Create indexes for faster queries
CREATE INDEX idx_player_achievements_user_id ON player_achievements(user_id);
CREATE INDEX idx_player_achievements_achievement_id ON player_achievements(achievement_id);
CREATE INDEX idx_player_achievements_earned ON player_achievements(earned);
CREATE INDEX idx_player_achievements_user_earned ON player_achievements(user_id, earned);

-- Enable RLS
ALTER TABLE player_achievements ENABLE ROW LEVEL SECURITY;

-- Create policy to allow users to read their own achievements
CREATE POLICY "Users can read their own achievements" ON player_achievements
  FOR SELECT USING (auth.uid() = user_id);

-- Create policy to allow users to update their own achievements (for progress tracking)
CREATE POLICY "Users can update their own achievements" ON player_achievements
  FOR UPDATE USING (auth.uid() = user_id);

-- Create policy to allow inserting new achievement records
CREATE POLICY "Allow inserting player achievements" ON player_achievements
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Grant permissions
GRANT SELECT, INSERT, UPDATE ON player_achievements TO authenticated;
GRANT ALL PRIVILEGES ON player_achievements TO service_role;

-- Add trigger to update updated_at timestamp
CREATE TRIGGER update_player_achievements_updated_at
  BEFORE UPDATE ON player_achievements
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Add trigger to set earned_at when earned becomes true
CREATE OR REPLACE FUNCTION set_earned_at()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.earned = TRUE AND OLD.earned = FALSE THEN
    NEW.earned_at = NOW();
  END IF;
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER set_player_achievement_earned_at
  BEFORE UPDATE ON player_achievements
  FOR EACH ROW
  EXECUTE FUNCTION set_earned_at();