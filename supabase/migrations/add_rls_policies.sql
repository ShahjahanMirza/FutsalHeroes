-- Add Row Level Security policies for existing tables

-- Enable RLS on existing tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE shorts ENABLE ROW LEVEL SECURITY;
ALTER TABLE shorts_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE shorts_views ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view all profiles" ON profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can update their own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Players policies
CREATE POLICY "Users can view all players" ON players
  FOR SELECT USING (true);

CREATE POLICY "Users can update their own player data" ON players
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own player data" ON players
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Teams policies
CREATE POLICY "Users can view all teams" ON teams
  FOR SELECT USING (true);

CREATE POLICY "Team captains can update team data" ON teams
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM team_members 
      WHERE team_members.team_id = teams.id 
      AND team_members.user_id = auth.uid() 
      AND team_members.role = 'Captain'
    )
  );

CREATE POLICY "Authenticated users can create teams" ON teams
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- Team members policies
CREATE POLICY "Users can view team members of teams they belong to" ON team_members
  FOR SELECT USING (
    auth.uid() = user_id OR
    EXISTS (
      SELECT 1 FROM team_members tm 
      WHERE tm.team_id = team_members.team_id 
      AND tm.user_id = auth.uid()
    )
  );

CREATE POLICY "Team captains can manage team members" ON team_members
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM team_members 
      WHERE team_members.team_id = team_members.team_id 
      AND team_members.user_id = auth.uid() 
      AND team_members.role = 'Captain'
    )
  );

CREATE POLICY "Users can join teams" ON team_members
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Team invitations policies
CREATE POLICY "Users can view invitations for their teams" ON team_invitations
  FOR SELECT USING (
    auth.uid() = invited_user_id OR
    EXISTS (
      SELECT 1 FROM team_members 
      WHERE team_members.team_id = team_invitations.team_id 
      AND team_members.user_id = auth.uid() 
      AND team_members.role = 'Captain'
    )
  );

CREATE POLICY "Team captains can create invitations" ON team_invitations
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM team_members 
      WHERE team_members.team_id = team_invitations.team_id 
      AND team_members.user_id = auth.uid() 
      AND team_members.role = 'Captain'
    )
  );

CREATE POLICY "Users can update their own invitations" ON team_invitations
  FOR UPDATE USING (auth.uid() = invited_user_id);

-- Matches policies
CREATE POLICY "Users can view matches involving their teams" ON matches
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM team_members 
      WHERE (team_members.team_id = matches.home_team_id OR team_members.team_id = matches.away_team_id)
      AND team_members.user_id = auth.uid()
    ) OR
    matches.home_team_id IS NULL OR matches.away_team_id IS NULL -- Allow viewing matches vs unregistered teams
  );

CREATE POLICY "Team members can create matches" ON matches
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL AND (
      EXISTS (
        SELECT 1 FROM team_members 
        WHERE team_members.team_id = matches.home_team_id 
        AND team_members.user_id = auth.uid()
      ) OR
      matches.home_team_id IS NULL -- Allow creating matches vs unregistered teams
    )
  );

CREATE POLICY "Team members can update their matches" ON matches
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM team_members 
      WHERE (team_members.team_id = matches.home_team_id OR team_members.team_id = matches.away_team_id)
      AND team_members.user_id = auth.uid()
    )
  );

-- Match invitations policies
CREATE POLICY "Users can view match invitations for their teams" ON match_invitations
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM team_members 
      WHERE (team_members.team_id = match_invitations.from_team_id OR team_members.team_id = match_invitations.to_team_id)
      AND team_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Team members can create match invitations" ON match_invitations
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM team_members 
      WHERE team_members.team_id = match_invitations.from_team_id 
      AND team_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Team members can update match invitations" ON match_invitations
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM team_members 
      WHERE (team_members.team_id = match_invitations.from_team_id OR team_members.team_id = match_invitations.to_team_id)
      AND team_members.user_id = auth.uid()
    )
  );

-- Shorts policies
CREATE POLICY "Users can view all shorts" ON shorts
  FOR SELECT USING (true);

CREATE POLICY "Users can update their own shorts" ON shorts
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Authenticated users can create shorts" ON shorts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own shorts" ON shorts
  FOR DELETE USING (auth.uid() = user_id);

-- Shorts likes policies
CREATE POLICY "Users can view all shorts likes" ON shorts_likes
  FOR SELECT USING (true);

CREATE POLICY "Users can manage their own likes" ON shorts_likes
  FOR ALL USING (auth.uid() = user_id);

-- Shorts views policies
CREATE POLICY "Users can view shorts views" ON shorts_views
  FOR SELECT USING (true);

CREATE POLICY "Anyone can insert shorts views" ON shorts_views
  FOR INSERT WITH CHECK (true);

-- Create function to check team membership
CREATE OR REPLACE FUNCTION is_team_member(team_uuid UUID, user_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM team_members 
    WHERE team_id = team_uuid AND user_id = user_uuid
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to check team captain
CREATE OR REPLACE FUNCTION is_team_captain(team_uuid UUID, user_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM team_members 
    WHERE team_id = team_uuid AND user_id = user_uuid AND role = 'Captain'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;