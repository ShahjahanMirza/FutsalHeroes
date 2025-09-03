-- Populate achievements table with badge data from badgeData.ts

-- Clear existing data first (optional, remove if you want to keep existing data)
DELETE FROM achievements;

-- Insert all badge definitions
INSERT INTO achievements (name, title, description, category, tier, icon, requirement_type, requirement_value, points) VALUES
-- SCORING BADGES
('first_goal', 'First Goal', 'Score your first goal in any match', 'scoring', 'common', 'football', 'goals', 1, 10),
('goal_machine', 'Goal Machine', 'Score 10 goals in total', 'scoring', 'rare', 'target', 'goals', 10, 20),
('hat_trick_hero', 'Hat Trick Hero', 'Score 3 goals in a single match', 'scoring', 'epic', 'flame', 'goals_single_match', 3, 30),
('sharpshooter', 'Sharpshooter', 'Score 50 goals with high accuracy', 'scoring', 'epic', 'eye', 'goals', 50, 40),
('legendary_striker', 'Legendary Striker', 'Score 100 goals and maintain 80%+ win rate', 'scoring', 'legendary', 'flame', 'goals', 100, 50),
('quick_strike', 'Quick Strike', 'Score within the first 30 seconds of a match', 'scoring', 'rare', 'flash', 'early_goal', 1, 25),

-- ASSIST BADGES
('first_assist', 'First Assist', 'Get your first assist in any match', 'assists', 'common', 'hand-left', 'assists', 1, 10),
('team_player', 'Team Player', 'Get 5 assists in total', 'assists', 'rare', 'people', 'assists', 5, 15),
('playmaker', 'Playmaker', 'Get 25 assists in total', 'assists', 'epic', 'eye', 'assists', 25, 30),
('assist_master', 'Assist Master', 'Get 50 assists with 2+ assists per match average', 'assists', 'legendary', 'diamond', 'assists_with_average', 50, 50),

-- GOALKEEPER BADGES
('first_save', 'First Save', 'Make your first save as goalkeeper', 'goalkeeper', 'common', 'shield', 'saves', 1, 10),
('safe_hands', 'Safe Hands', 'Make 10 saves in total', 'goalkeeper', 'rare', 'hand', 'saves', 10, 20),
('wall', 'The Wall', 'Make 5 saves in a single match', 'goalkeeper', 'epic', 'shield-check', 'saves_single_match', 5, 30),
('clean_sheet', 'Clean Sheet', 'Keep a clean sheet (no goals conceded)', 'goalkeeper', 'rare', 'award', 'clean_sheets', 1, 15),
('fortress', 'Fortress', 'Keep 5 clean sheets', 'goalkeeper', 'epic', 'castle', 'clean_sheets', 5, 35),
('legendary_keeper', 'Legendary Keeper', 'Make 100 saves with 80%+ save rate', 'goalkeeper', 'legendary', 'crown', 'saves_with_rate', 100, 50),

-- TEAMWORK BADGES
('team_debut', 'Team Debut', 'Join your first team', 'teamwork', 'common', 'people-outline', 'join_team', 1, 10),
('team_captain', 'Team Captain', 'Become captain of a team', 'teamwork', 'rare', 'ribbon', 'become_captain', 1, 20),
('veteran', 'Veteran', 'Play 50 matches with the same team', 'teamwork', 'epic', 'time', 'team_matches', 50, 30),
('loyal_player', 'Loyal Player', 'Stay with the same team for 6 months', 'teamwork', 'epic', 'heart', 'team_loyalty', 6, 40),
('team_legend', 'Team Legend', 'Play 100 matches and win 80% with same team', 'teamwork', 'legendary', 'star', 'team_legend', 100, 50),

-- SPECIAL BADGES
('early_bird', 'Early Bird', 'Join the platform in the first month', 'special', 'rare', 'sunrise', 'early_adopter', 1, 25),
('social_butterfly', 'Social Butterfly', 'Add 10 friends', 'special', 'rare', 'users', 'friends', 10, 20),
('content_creator', 'Content Creator', 'Upload 5 match videos', 'special', 'epic', 'video', 'videos_uploaded', 5, 30),
('influencer', 'Influencer', 'Get 100 likes on your videos', 'special', 'epic', 'thumbs-up', 'video_likes', 100, 40),
('hall_of_fame', 'Hall of Fame', 'Reach top 10 in global leaderboard', 'special', 'legendary', 'trophy', 'leaderboard_rank', 10, 50);

-- Verify the data was inserted
SELECT COUNT(*) as total_achievements FROM achievements;
SELECT category, COUNT(*) as count FROM achievements GROUP BY category ORDER BY category;