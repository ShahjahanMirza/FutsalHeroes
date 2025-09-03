const { createClient } = require('@supabase/supabase-js');

// Supabase configuration
const supabaseUrl = 'https://wwrwndjurchvlymcvpja.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind3cnduZGp1cmNodmx5bWN2cGphIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQzMjg3OTYsImV4cCI6MjA2OTkwNDc5Nn0.WJI6PSUfx9I1k9qyuAXqsWv9_xBgKG0kLNhZl320ppg';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Sample teams data
const sampleTeams = [
  {
    id: '550e8400-e29b-41d4-a716-446655440001',
    name: 'Thunder Bolts',
    captain_id: '550e8400-e29b-41d4-a716-446655440011',
    captain_name: 'Alex Rodriguez',
    level: 15,
    rank: 1,
    win_rate: 85.5,
    matches: 47,
    goals: 142,
    location: 'New York',
    description: 'Elite futsal team with championship aspirations',
    formation: '2-2',
    wins: 40,
    losses: 5,
    draws: 2,
    goals_scored: 142,
    goals_conceded: 68,
    player_count: 8,
    shorts_color: '#FF6B35'
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440002',
    name: 'Fire Dragons',
    captain_id: '550e8400-e29b-41d4-a716-446655440012',
    captain_name: 'Maria Santos',
    level: 12,
    rank: 2,
    win_rate: 78.2,
    matches: 39,
    goals: 118,
    location: 'Los Angeles',
    description: 'Fast-paced attacking team',
    formation: '1-2-1',
    wins: 30,
    losses: 7,
    draws: 2,
    goals_scored: 118,
    goals_conceded: 82,
    player_count: 7,
    shorts_color: '#E74C3C'
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440003',
    name: 'Ice Wolves',
    captain_id: '550e8400-e29b-41d4-a716-446655440013',
    captain_name: 'David Kim',
    level: 10,
    rank: 3,
    win_rate: 72.1,
    matches: 43,
    goals: 95,
    location: 'Chicago',
    description: 'Defensive specialists with tactical prowess',
    formation: '2-2',
    wins: 31,
    losses: 10,
    draws: 2,
    goals_scored: 95,
    goals_conceded: 71,
    player_count: 9,
    shorts_color: '#3498DB'
  }
];

// Sample players data
const samplePlayers = [
  {
    id: '550e8400-e29b-41d4-a716-446655440021',
    user_id: '550e8400-e29b-41d4-a716-446655440011',
    name: 'Alex Rodriguez',
    username: 'alex_rod',
    team_id: '550e8400-e29b-41d4-a716-446655440001',
    team_name: 'Thunder Bolts',
    position: 'Forward',
    level: 18,
    win_rate: 87.3,
    matches_played: 45,
    goals: 32,
    assists: 18,
    wins: 39,
    losses: 4,
    draws: 2,
    current_rating: 1850,
    season_goals: 32,
    season_assists: 18,
    city: 'New York',
    country: 'USA',
    bio: 'Professional futsal player and team captain'
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440022',
    user_id: '550e8400-e29b-41d4-a716-446655440012',
    name: 'Maria Santos',
    username: 'maria_s',
    team_id: '550e8400-e29b-41d4-a716-446655440002',
    team_name: 'Fire Dragons',
    position: 'Midfielder',
    level: 16,
    win_rate: 79.5,
    matches_played: 39,
    goals: 24,
    assists: 22,
    wins: 31,
    losses: 6,
    draws: 2,
    current_rating: 1720,
    season_goals: 24,
    season_assists: 22,
    city: 'Los Angeles',
    country: 'USA',
    bio: 'Creative midfielder with excellent vision'
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440023',
    user_id: '550e8400-e29b-41d4-a716-446655440013',
    name: 'David Kim',
    username: 'david_k',
    team_id: '550e8400-e29b-41d4-a716-446655440003',
    team_name: 'Ice Wolves',
    position: 'Defender',
    level: 14,
    win_rate: 74.4,
    matches_played: 43,
    goals: 8,
    assists: 15,
    wins: 32,
    losses: 9,
    draws: 2,
    current_rating: 1580,
    season_goals: 8,
    season_assists: 15,
    city: 'Chicago',
    country: 'USA',
    bio: 'Solid defender with leadership qualities'
  }
];

// Sample profiles data (for premium status)
const sampleProfiles = [
  {
    id: '550e8400-e29b-41d4-a716-446655440011',
    username: 'alex_rod',
    email: 'alex@example.com',
    is_premium: true,
    created_at: new Date().toISOString()
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440012',
    username: 'maria_s',
    email: 'maria@example.com',
    is_premium: true,
    created_at: new Date().toISOString()
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440013',
    username: 'david_k',
    email: 'david@example.com',
    is_premium: false,
    created_at: new Date().toISOString()
  }
];

async function populateSampleData() {
  try {
    console.log('Starting to populate sample data...');

    // Insert profiles first (needed for foreign key relationships)
    console.log('Inserting sample profiles...');
    const { data: profilesData, error: profilesError } = await supabase
      .from('profiles')
      .upsert(sampleProfiles, { onConflict: 'id' });

    if (profilesError) {
      console.error('Error inserting profiles:', profilesError);
    } else {
      console.log('Profiles inserted successfully');
    }

    // Insert teams
    console.log('Inserting sample teams...');
    const { data: teamsData, error: teamsError } = await supabase
      .from('teams')
      .upsert(sampleTeams, { onConflict: 'id' });

    if (teamsError) {
      console.error('Error inserting teams:', teamsError);
    } else {
      console.log('Teams inserted successfully');
    }

    // Insert players
    console.log('Inserting sample players...');
    const { data: playersData, error: playersError } = await supabase
      .from('players')
      .upsert(samplePlayers, { onConflict: 'id' });

    if (playersError) {
      console.error('Error inserting players:', playersError);
    } else {
      console.log('Players inserted successfully');
    }

    console.log('Sample data population completed!');

    // Verify the data
    const { data: teams, error: teamsCheckError } = await supabase
      .from('teams')
      .select('*')
      .limit(5);

    const { data: players, error: playersCheckError } = await supabase
      .from('players')
      .select('*')
      .limit(5);

    console.log('Verification:');
    console.log('Teams count:', teams?.length || 0);
    console.log('Players count:', players?.length || 0);

  } catch (error) {
    console.error('Error populating sample data:', error);
  }
}

// Run the script
populateSampleData();