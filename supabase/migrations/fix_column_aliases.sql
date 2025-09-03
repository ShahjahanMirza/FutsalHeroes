-- Migration to fix column name issues and create compatibility views
-- This addresses the teams_1.image_url and player_achievements.created_at errors

-- First, let's ensure the correct column names exist
-- teams table should have avatar_url (confirmed)
-- player_achievements table should have unlocked_at (confirmed)

-- Create a compatibility view for teams that maps avatar_url to image_url for legacy compatibility
CREATE OR REPLACE VIEW teams_compatibility AS
SELECT 
    id,
    name,
    avatar_url AS image_url,  -- Map avatar_url to image_url for legacy compatibility
    level,
    win_rate,
    matches,
    captain_id,
    created_at,
    updated_at,
    is_active,
    team_code,
    description,
    location
FROM teams;

-- Create a compatibility view for player_achievements that maps unlocked_at to created_at
CREATE OR REPLACE VIEW player_achievements_compatibility AS
SELECT 
    id,
    player_id,
    achievement_id,
    unlocked_at AS created_at,  -- Map unlocked_at to created_at for legacy compatibility
    progress,
    is_completed,
    earned
FROM player_achievements;

-- Grant appropriate permissions on the views
GRANT SELECT ON teams_compatibility TO anon, authenticated;
GRANT SELECT ON player_achievements_compatibility TO anon, authenticated;

-- Create RLS policies for the compatibility views (they inherit from base tables)
-- No additional policies needed as views inherit RLS from base tables