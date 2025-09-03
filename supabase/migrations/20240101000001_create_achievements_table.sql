-- Create achievements table to store badge definitions
CREATE TABLE achievements (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('scoring', 'assists', 'goalkeeper', 'teamwork', 'special')),
  tier TEXT NOT NULL CHECK (tier IN ('common', 'rare', 'epic', 'legendary')),
  icon TEXT NOT NULL,
  requirement JSONB NOT NULL, -- Store requirement criteria as JSON
  max_progress INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster queries
CREATE INDEX idx_achievements_category ON achievements(category);
CREATE INDEX idx_achievements_tier ON achievements(tier);

-- Enable RLS
ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;

-- Create policy to allow read access to all users
CREATE POLICY "Allow read access to achievements" ON achievements
  FOR SELECT USING (true);

-- Grant permissions
GRANT SELECT ON achievements TO anon;
GRANT SELECT ON achievements TO authenticated;
GRANT ALL PRIVILEGES ON achievements TO service_role;

-- Add trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_achievements_updated_at
  BEFORE UPDATE ON achievements
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();