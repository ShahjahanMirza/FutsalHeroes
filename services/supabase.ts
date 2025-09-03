import { createClient } from '@supabase/supabase-js';

// Supabase configuration from environment variables
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://wwrwndjurchvlymcvpja.supabase.co';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind3cnduZGp1cmNodmx5bWN2cGphIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQzMjg3OTYsImV4cCI6MjA2OTkwNDc5Nn0.WJI6PSUfx9I1k9qyuAXqsWv9_xBgKG0kLNhZl320ppg';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false
  },
  global: {
    headers: {
      'X-Client-Info': 'futheroes-app',
    },
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

// Types for database entities
export interface Player {
  id: string;
  user_id: string;
  name: string;
  username: string;
  team_id?: string;
  team_name?: string;
  position: string;
  level: number;
  win_rate: number;
  matches_played: number;
  goals: number;
  assists: number;
  clean_sheets?: number;
  skill_level?: string;
  age_group?: string;
  avatar_url?: string;
  is_premium: boolean;
  city?: string;
  country?: string;
  bio?: string;
  rank_position?: number;
  wins: number;
  losses: number;
  draws: number;
  current_rating: number;
  season_goals: number;
  season_assists: number;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'match_invitation' | 'team_invitation' | 'badge_unlocked' | 'match_result' | 'team_update' | 'system';
  read: boolean;
  data?: any;
  created_at: string;
  updated_at: string;
}

export interface NotificationPreferences {
  id: string;
  user_id: string;
  match_invitations: boolean;
  team_invitations: boolean;
  achievements: boolean;
  social_interactions: boolean;
  system_updates: boolean;
  push_notifications: boolean;
  email_notifications: boolean;
  created_at: string;
  updated_at: string;
}

export interface Team {
  id: string;
  name: string;
  captain_id?: string;
  captain_name?: string;
  level: number;
  rank: number;
  win_rate: number;
  matches: number;
  goals: number;
  location: string;
  description?: string;
  formation: string;
  wins: number;
  losses: number;
  draws: number;
  goals_scored: number;
  goals_conceded: number;
  player_count: number;
  shorts_color: string;
  avatar_url?: string;
  avatar_base64?: string;
  join_code?: string;
}

// User profile service functions
export const profileService = {

  // Check if a user is premium
  async checkPremiumStatus(userId: string): Promise<boolean> {
    const profile = await this.getUserProfile(userId);
    return profile?.is_premium || false;
  },


  async updateUserToPremium(userId: string) {
    const { data, error } = await supabase
      .from('profiles')
      .update({ is_premium: true })
      .eq('id', userId);

    if (error) {
      console.error('Error updating user to premium:', error);
      return null;
    }
    return data;
  },

  // Get user profile including premium status
  async getUserProfile(userId: string) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .order('created_at', { ascending: false })
      .limit(1);

    if (error) {
      console.error('Error fetching user profile:', error);
      return null;
    }

    return data && data.length > 0 ? data[0] : null;
  },

  // Create a new profile for a user (now only updates)
  async createProfile(userId: string, profileData: any = {}) {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .update(profileData)
        .eq('id', userId)
        .select();

      if (error) {
        console.error('Error updating profile:', error);
        return null;
      }

      return data && data.length > 0 ? data[0] : null;
    } catch (error) {
      console.error('Error in createProfile:', error);
      return null;
    }
  },

  // Get comprehensive user profile with all related data
  async getComprehensiveProfile(userId: string) {
    try {
      // Get basic profile
      const profile = await this.getUserProfile(userId);
      if (!profile) return null;

      // Get player data if exists
      const { data: playerDataArray } = await supabase
        .from('players')
        .select('*')
        .eq('user_id', userId);
      
      const playerData = playerDataArray && playerDataArray.length > 0 ? playerDataArray[0] : null;

      // Get team membership
      const { data: teamMembershipArray } = await supabase
        .from('team_members')
        .select(`
          id,
          role,
          joined_at,
          teams (
            id,
            name,
            level,
            wins,
            losses,
            draws,
            goals_scored,
            goals_conceded,
            matches,
            win_rate,
            location,
            avatar_url
          )
        `)
        .eq('user_id', userId);
      
      const teamMembership = teamMembershipArray && teamMembershipArray.length > 0 ? teamMembershipArray[0] : null;

      // Get recent activities (matches, achievements, etc.)
      const recentActivities = await this.getRecentActivities(userId);

      // Get user statistics
      const stats = await this.getUserStatistics(userId, playerData);

      return {
        profile,
        playerData,
        teamMembership,
        recentActivities,
        stats
      };
    } catch (error) {
      console.error('Error fetching comprehensive profile:', error);
      return null;
    }
  },

  // Get user statistics
  async getUserStatistics(userId: string, playerData: any) {
    try {
      const stats = {
        level: playerData?.level || 1,
        totalMatches: playerData?.matches_played || 0,
        totalGoals: playerData?.goals || 0,
        totalAssists: playerData?.assists || 0,
        totalSaves: playerData?.saves || 0,
        wins: playerData?.wins || 0,
        losses: playerData?.losses || 0,
        draws: playerData?.draws || 0,
        winRate: playerData?.win_rate || 0,
        currentRating: playerData?.current_rating || 0,
        seasonGoals: playerData?.season_goals || 0,
        seasonAssists: playerData?.season_assists || 0,
        position: playerData?.position || 'Not specified',
        city: playerData?.city || 'Not specified',
        country: playerData?.country || 'Not specified',
        bio: playerData?.bio || ''
      };

      return stats;
    } catch (error) {
      console.error('Error calculating user statistics:', error);
      return null;
    }
  },

  // Get recent activities for user
  async getRecentActivities(userId: string, limit: number = 10) {
    try {
      const activities: { id: string; type: string; description: string; time: string; timestamp: string; }[] = [];

      // Get recent matches
      const { data: matches } = await supabase
        .from('matches')
        .select(`
          id,
          status,
          team1_score,
          team2_score,
          created_at,
          scheduled_time,
          teams!team1_id(name),
          teams!team2_id(name),
          team_members!inner(user_id)
        `)
        .eq('team_members.user_id', userId)
        .order('created_at', { ascending: false })
        .limit(5);

      if (matches) {
        matches.forEach(match => {
          if (match.status === 'completed') {
            const team1Score = match.team1_score || 0;
            const team2Score = match.team2_score || 0;
            const result = team1Score > team2Score ? 'Won' : team1Score < team2Score ? 'Lost' : 'Drew';
            
            activities.push({
              id: `match-${match.id}`,
              type: 'match',
              description: `${result} match ${team1Score}-${team2Score}`,
              time: this.getTimeAgo(match.created_at),
              timestamp: match.created_at
            });
          }
        });
      }

      // Get recent notifications (achievements, team joins, etc.)
      const { data: notifications } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .in('type', ['badge_unlocked', 'team_invitation', 'achievement'])
        .order('created_at', { ascending: false })
        .limit(5);

      if (notifications) {
        notifications.forEach(notification => {
          let type = 'achievement';
          if (notification.type === 'team_invitation') type = 'team';
          if (notification.type === 'badge_unlocked') type = 'achievement';

          activities.push({
            id: `notification-${notification.id}`,
            type,
            description: notification.message,
            time: this.getTimeAgo(notification.created_at),
            timestamp: notification.created_at
          });
        });
      }

      // Sort all activities by timestamp and return limited results
      return activities
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        .slice(0, limit);

    } catch (error) {
      console.error('Error fetching recent activities:', error);
      return [];
    }
  },

  // Helper function to get time ago string
  getTimeAgo(dateString: string): string {
    const now = new Date();
    const date = new Date(dateString);
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`;
    return `${Math.floor(diffInSeconds / 604800)} weeks ago`;
  },

  

  // Update user premium status
  async updatePremiumStatus(userId: string, isPremium: boolean) {
    const { data, error } = await supabase
      .from('profiles')
      .update({ is_premium: isPremium })
      .eq('id', userId)
      .select();

    if (error) {
      console.error('Error updating premium status:', error);
      return null;
    }

    return data && data.length > 0 ? data[0] : null;
  },

  // Update user profile information
  async updateProfile(userId: string, updates: any) {
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId)
      .select();

    if (error) {
      console.error('Error updating profile:', error);
      return null;
    }

    return data && data.length > 0 ? data[0] : null;
  },

  // Update player information
  async updatePlayerData(userId: string, updates: any) {
    const { data, error } = await supabase
      .from('players')
      .upsert({
        user_id: userId,
        ...updates
      })
      .select();

    if (error) {
      console.error('Error updating player data:', error);
      return null;
    }

    return data && data.length > 0 ? data[0] : null;
  },

  // Get user achievements
  async getUserAchievements(userId: string) {
    try {
      // First, get all available achievements
      const { data: allAchievements, error: achievementsError } = await supabase
        .from('achievements')
        .select('*')
        .order('category', { ascending: true });

      if (achievementsError) {
        console.error('Error fetching all achievements:', achievementsError);
        return [];
      }

      // Then, get user's earned achievements
      const { data: earnedAchievements, error: earnedError } = await supabase
        .from('player_achievements')
        .select('achievement_id, earned_at')
        .eq('user_id', userId);

      if (earnedError) {
        console.error('Error fetching user earned achievements:', earnedError);
        // Continue with empty earned achievements array
      }

      // Create a map of earned achievements for quick lookup
      const earnedMap = new Map();
      earnedAchievements?.forEach(earned => {
        earnedMap.set(earned.achievement_id, earned.earned_at);
      });

      // Transform data to match the expected format
      return allAchievements?.map(achievement => ({
        id: achievement.id,
        name: achievement.name || 'Unknown Achievement', // Changed from 'title' to 'name'
        description: achievement.description || 'No description available',
        tier: achievement.tier || 'common', // Add missing 'tier' property with default
        requirement: achievement.requirement || achievement.description || 'Complete the challenge', // Add missing 'requirement' property
        earned: earnedMap.has(achievement.id),
        earnedAt: earnedMap.get(achievement.id) || null,
        icon: achievement.icon || 'trophy',
        category: achievement.category || 'general',
        points: achievement.points || 0
      })) || [];
    } catch (error) {
      console.error('Error in getUserAchievements:', error);
      return [];
    }
  },

  // Badge Awarding System
  async checkAndAwardBadges(userId: string, playerStats: any) {
    try {
      // Get all achievements from database
      const { data: achievements, error: achievementsError } = await supabase
        .from('achievements')
        .select('*');

      if (achievementsError) {
        console.error('Error fetching achievements:', achievementsError);
        return;
      }

      // Get user's current achievements
      const { data: userAchievements, error: userAchievementsError } = await supabase
        .from('player_achievements')
        .select('achievement_id')
        .eq('user_id', userId);

      if (userAchievementsError) {
        console.error('Error fetching user achievements:', userAchievementsError);
        return;
      }

      const earnedAchievementIds = new Set(userAchievements?.map(ua => ua.achievement_id) || []);
      const newlyEarnedBadges = [];

      // Check each achievement
      for (const achievement of achievements || []) {
        if (earnedAchievementIds.has(achievement.id)) {
          continue; // Already earned
        }

        const isEarned = await this.checkBadgeRequirement(userId, achievement, playerStats);
        if (isEarned) {
          // Award the badge
          const { error: awardError } = await supabase
            .from('player_achievements')
            .insert({
              user_id: userId,
              achievement_id: achievement.id,
              earned: true,
              earned_at: new Date().toISOString(),
              progress: achievement.requirement_value,
              max_progress: achievement.requirement_value
            });

          if (!awardError) {
            newlyEarnedBadges.push(achievement);
            // Send notification
            await this.sendBadgeNotification(userId, achievement);
          }
        }
      }

      return newlyEarnedBadges;
    } catch (error) {
      console.error('Error in checkAndAwardBadges:', error);
      return [];
    }
  },

  // Check if a specific badge requirement is met
  async checkBadgeRequirement(userId: string, achievement: any, playerStats: any): Promise<boolean> {
    const { requirement_type, requirement_value } = achievement;

    switch (requirement_type) {
      case 'goals':
        return (playerStats.totalGoals || 0) >= requirement_value;
      
      case 'goals_single_match':
        return await this.checkSingleMatchStat(userId, 'goal', requirement_value);
      
      case 'assists':
        return (playerStats.totalAssists || 0) >= requirement_value;
      
      case 'assists_single_match':
        return await this.checkSingleMatchStat(userId, 'assist', requirement_value);
      
      case 'saves':
        return (playerStats.totalSaves || 0) >= requirement_value;
      
      case 'saves_single_match':
        return await this.checkSingleMatchStat(userId, 'save', requirement_value);
      
      case 'clean_sheets':
        return await this.checkCleanSheets(userId, requirement_value);
      
      case 'matches_played':
        return (playerStats.totalMatches || 0) >= requirement_value;
      
      case 'team_matches':
        return await this.checkTeamMatches(userId, requirement_value);
      
      case 'join_team':
        return await this.checkTeamMembership(userId);
      
      case 'become_captain':
        return await this.checkCaptainRole(userId);
      
      case 'early_goal':
        return await this.checkEarlyGoal(userId, requirement_value);
      
      case 'early_adopter':
        return await this.checkEarlyAdopter(userId);
      
      case 'friends':
        return await this.checkFriendCount(userId, requirement_value);
      
      case 'videos_uploaded':
        return await this.checkVideosUploaded(userId, requirement_value);
      
      case 'video_likes':
        return await this.checkVideoLikes(userId, requirement_value);
      
      case 'leaderboard_rank':
        return await this.checkLeaderboardRank(userId, requirement_value);
      
      default:
        console.warn(`Unknown requirement type: ${requirement_type}`);
        return false;
    }
  },

  // Helper functions for specific badge checks
  async checkSingleMatchStat(userId: string, eventType: string, requiredCount: number): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('match_events')
        .select('match_id')
        .eq('player_id', userId)
        .eq('event_type', eventType);

      if (error || !data) return false;

      // Group by match and count events
      const matchCounts = new Map();
      data.forEach(event => {
        const count = matchCounts.get(event.match_id) || 0;
        matchCounts.set(event.match_id, count + 1);
      });

      // Check if any match has the required count
      return Array.from(matchCounts.values()).some(count => count >= requiredCount);
    } catch (error) {
      console.error(`Error checking single match ${eventType}:`, error);
      return false;
    }
  },

  async checkCleanSheets(userId: string, requiredCount: number): Promise<boolean> {
    try {
      // This would require tracking goalkeeper clean sheets
      // For now, return false as we need more complex logic
      return false;
    } catch (error) {
      console.error('Error checking clean sheets:', error);
      return false;
    }
  },

  async checkTeamMatches(userId: string, requiredCount: number): Promise<boolean> {
    try {
      const teamIds = await this.getUserTeamIds(userId);
      if (!teamIds) return false;

      const { data, error } = await supabase
        .from('matches')
        .select('id')
        .or(`home_team_id.in.(${teamIds}),away_team_id.in.(${teamIds})`)
        .eq('status', 'completed');

      return (data?.length || 0) >= requiredCount;
    } catch (error) {
      console.error('Error checking team matches:', error);
      return false;
    }
  },

  async checkTeamMembership(userId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('team_members')
        .select('id')
        .eq('user_id', userId)
        .limit(1);

      return (data?.length || 0) > 0;
    } catch (error) {
      console.error('Error checking team membership:', error);
      return false;
    }
  },

  async checkCaptainRole(userId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('team_members')
        .select('id')
        .eq('user_id', userId)
        .eq('role', 'captain')
        .limit(1);

      return (data?.length || 0) > 0;
    } catch (error) {
      console.error('Error checking captain role:', error);
      return false;
    }
  },

  async checkEarlyGoal(userId: string, seconds: number): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('match_events')
        .select('timestamp')
        .eq('player_id', userId)
        .eq('event_type', 'goal')
        .lte('timestamp', seconds);

      return (data?.length || 0) > 0;
    } catch (error) {
      console.error('Error checking early goal:', error);
      return false;
    }
  },

  async checkEarlyAdopter(userId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('created_at')
        .eq('id', userId)
        .single();

      if (error || !data) return false;

      // Check if user joined within first month of platform launch
      const joinDate = new Date(data.created_at);
      const platformLaunch = new Date('2024-01-01'); // Adjust this date
      const oneMonthLater = new Date(platformLaunch.getTime() + 30 * 24 * 60 * 60 * 1000);

      return joinDate <= oneMonthLater;
    } catch (error) {
      console.error('Error checking early adopter:', error);
      return false;
    }
  },

  async checkFriendCount(userId: string, requiredCount: number): Promise<boolean> {
    // This would require a friends/connections table
    // For now, return false as we need to implement friends system
    return false;
  },

  async checkVideosUploaded(userId: string, requiredCount: number): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('shorts')
        .select('id')
        .eq('user_id', userId)
        .eq('is_active', true);

      return (data?.length || 0) >= requiredCount;
    } catch (error) {
      console.error('Error checking videos uploaded:', error);
      return false;
    }
  },

  async checkVideoLikes(userId: string, requiredCount: number): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('video_likes')
        .select('id')
        .eq('user_id', userId);

      return (data?.length || 0) >= requiredCount;
    } catch (error) {
      console.error('Error checking video likes:', error);
      return false;
    }
  },

  async checkLeaderboardRank(userId: string, maxRank: number): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('leaderboard_entries')
        .select('rank')
        .eq('user_id', userId)
        .eq('is_active', true)
        .order('rank', { ascending: true })
        .limit(1);

      if (error || !data || data.length === 0) return false;

      return data[0].rank <= maxRank;
    } catch (error) {
      console.error('Error checking leaderboard rank:', error);
      return false;
    }
  },

  // Send notification when badge is earned
  async sendBadgeNotification(userId: string, achievement: any) {
    try {
      await supabase
        .from('notifications')
        .insert({
          user_id: userId,
          type: 'badge_unlocked',
          title: 'New Badge Unlocked!',
          message: `Congratulations! You've earned the "${achievement.title || achievement.name}" badge!`,
          data: {
            achievement_id: achievement.id,
            achievement_name: achievement.title || achievement.name,
            points: achievement.points
          }
        });
    } catch (error) {
      console.error('Error sending badge notification:', error);
    }
  },

  // Update player stats and check for new badges
  async updatePlayerStatsAndCheckBadges(userId: string, matchStats: any) {
    try {
      // First update player stats
      await this.updatePlayerData(userId, matchStats);
      
      // Get updated player stats
      const updatedStats = await this.getEnhancedUserStats(userId);
      
      // Check and award new badges
      const newBadges = await this.checkAndAwardBadges(userId, updatedStats);
      
      return newBadges;
    } catch (error) {
      console.error('Error updating stats and checking badges:', error);
      return [];
    }
  },

  // Helper function to get user's team IDs
  async getUserTeamIds(userId: string): Promise<string> {
    try {
      const { data, error } = await supabase
        .from('team_members')
        .select('team_id')
        .eq('user_id', userId);

      if (error || !data) {
        return '';
      }

      return data.map(item => item.team_id).join(',');
    } catch (error) {
      console.error('Error fetching user team IDs:', error);
      return '';
    }
  },

  // Get user teams with statistics
  async getUserTeams(userId: string) {
    try {
      const { data, error } = await supabase
        .from('team_members')
        .select(`
          id,
          role,
          joined_at,
          teams (
            id,
            name,
            level,
            wins,
            losses,
            draws,
            goals_scored,
            goals_conceded,
            matches,
            win_rate,
            location,
            avatar_url,
            rank
          )
        `)
        .eq('user_id', userId)
        .order('joined_at', { ascending: false });

      if (error) {
        console.error('Error fetching user teams:', error);
        return [];
      }

      // Transform data to match the expected format
      return data?.map(item => ({
        id: item.teams.id,
        name: item.teams.name,
        matches: item.teams.matches || 0,
        wins: item.teams.wins || 0,
        losses: item.teams.losses || 0,
        draws: item.teams.draws || 0,
        goals: item.teams.goals_scored || 0,
        winRate: item.teams.win_rate || 0,
        rank: item.teams.rank || 0,
        role: item.role,
        joinedAt: item.joined_at
      })) || [];
    } catch (error) {
      console.error('Error in getUserTeams:', error);
      return [];
    }
  },



  // Get user recent matches with performance and duration
  async getUserRecentMatches(userId: string, limit: number = 10) {
    try {
      // First get user's team IDs
      const teamIds = await this.getUserTeamIds(userId);
      
      if (!teamIds) {
        return [];
      }

      const { data, error } = await supabase
        .from('matches')
        .select(`
          id,
          home_score,
          away_score,
          status,
          started_at,
          ended_at,
          created_at,
          home_team_id,
          away_team_id,
          home_team_name,
          away_team_name
        `)
        .or(`home_team_id.in.(${teamIds}),away_team_id.in.(${teamIds})`)
        .eq('status', 'completed')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Error fetching user recent matches:', error);
        return [];
      }

      // Transform data to match the expected format
      return data?.map(match => {
        // Since we don't have match_events data, use default values
        const goals = 0;
        const assists = 0;
        
        // Calculate match duration in minutes
        let duration = 0;
        if (match.started_at && match.ended_at) {
          const startTime = new Date(match.started_at);
          const endTime = new Date(match.ended_at);
          duration = Math.round((endTime.getTime() - startTime.getTime()) / (1000 * 60)); // Convert to minutes
        }
        
        // Determine result based on user's team performance
        let result = 'draw';
        if (match.home_score > match.away_score) {
          result = 'win';
        } else if (match.home_score < match.away_score) {
          result = 'loss';
        }

        return {
          id: match.id,
          homeTeam: match.home_team_name || 'Unknown',
          awayTeam: match.away_team_name || 'Unknown',
          homeScore: match.home_score || 0,
          awayScore: match.away_score || 0,
          date: new Date(match.created_at).toISOString().split('T')[0],
          result,
          goals,
          assists,
          duration // Add duration in minutes
        };
      }) || [];
    } catch (error) {
      console.error('Error in getUserRecentMatches:', error);
      return [];
    }
  },

  // Get enhanced user statistics with XP calculation and time stats
  async getEnhancedUserStats(userId: string) {
    try {
      // Get basic player data
      const { data: playerData } = await supabase
        .from('players')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (!playerData) {
        return {
          matchesPlayed: 0,
          wins: 0,
          losses: 0,
          draws: 0,
          goals: 0,
          assists: 0,
          saves: 0,
          yellowCards: 0,
          redCards: 0,
          winRate: 0,
          level: 1,
          xp: 0,
          xpToNext: 100,
          totalTimePlayed: 0,
          avgTimePerMatch: 0,
          longestMatch: 0
        };
      }

      // Calculate XP based on level (simple formula)
      const level = playerData.level || 1;
      const baseXP = (level - 1) * 1000;
      const currentLevelXP = (playerData.goals || 0) * 10 + (playerData.assists || 0) * 5 + (playerData.wins || 0) * 20;
      const xp = baseXP + currentLevelXP;
      const xpToNext = (level * 1000) - currentLevelXP;

      // Get additional stats from match events
      const { data: matchEvents } = await supabase
        .from('match_events')
        .select('event_type')
        .eq('player_id', userId);

      const yellowCards = matchEvents?.filter(event => event.event_type === 'yellow_card').length || 0;
      const redCards = matchEvents?.filter(event => event.event_type === 'red_card').length || 0;
      const saves = matchEvents?.filter(event => event.event_type === 'save').length || 0;

      // Get time statistics from completed matches
      const { data: userMatches } = await supabase
        .from('matches')
        .select(`
          started_at,
          ended_at,
          match_events!inner(player_id)
        `)
        .eq('match_events.player_id', userId)
        .eq('status', 'completed')
        .not('started_at', 'is', null)
        .not('ended_at', 'is', null);

      let totalTimePlayed = 0;
      let longestMatch = 0;
      let matchCount = 0;

      if (userMatches && userMatches.length > 0) {
        userMatches.forEach(match => {
          if (match.started_at && match.ended_at) {
            const startTime = new Date(match.started_at);
            const endTime = new Date(match.ended_at);
            const duration = Math.round((endTime.getTime() - startTime.getTime()) / (1000 * 60)); // Convert to minutes
            
            if (duration > 0) {
              totalTimePlayed += duration;
              longestMatch = Math.max(longestMatch, duration);
              matchCount++;
            }
          }
        });
      }

      const avgTimePerMatch = matchCount > 0 ? Math.round(totalTimePlayed / matchCount) : 0;

      return {
        matchesPlayed: playerData.matches_played || 0,
        wins: playerData.wins || 0,
        losses: playerData.losses || 0,
        draws: playerData.draws || 0,
        goals: playerData.goals || 0,
        assists: playerData.assists || 0,
        saves,
        yellowCards,
        redCards,
        winRate: playerData.win_rate || 0,
        level,
        xp,
        xpToNext: Math.max(0, xpToNext),
        totalTimePlayed,
        avgTimePerMatch,
        longestMatch
      };
    } catch (error) {
      console.error('Error in getEnhancedUserStats:', error);
      return {
        matchesPlayed: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        goals: 0,
        assists: 0,
        saves: 0,
        yellowCards: 0,
        redCards: 0,
        winRate: 0,
        level: 1,
        xp: 0,
        xpToNext: 100,
        totalTimePlayed: 0,
        avgTimePerMatch: 0,
        longestMatch: 0
      };
    }
  }
};

// Authentication service functions
export const authService = {
  // Sign up with email and password
  async signUp(email: string, password: string, metadata?: { full_name?: string; username?: string; city?: string; position?: string }) {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: metadata || {},
        },
      });

      if (error) {
        return { user: null, error };
      }

      // The profile is created by a trigger. We can poll for it, but for now we'll just return the user.
      return { user: data.user, error: null };
    } catch (err) {
      console.error('Unexpected error during signup:', err);
      return { user: null, error: err as any };
    }
  },

  // Sign in with email and password
  async signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      console.error('Error signing in:', error);
      return { user: null, error };
    }

    return { user: data.user, error: null };
  },

  // Sign out
  async signOut() {
    const { error } = await supabase.auth.signOut();
    
    if (error) {
      console.error('Error signing out:', error);
      return { error };
    }

    return { error: null };
  },

  // Get current authenticated user
  async getCurrentUser() {
    try {
      // First try to get the session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        console.log('No active session found:', sessionError.message);
        return null;
      }

      if (!session) {
        console.log('No session available');
        return null;
      }

      // If we have a session, get the user
      const { data: { user }, error } = await supabase.auth.getUser();
      
      if (error) {
        console.error('Error getting current user:', error);
        return null;
      }

      return user;
    } catch (error) {
      console.log('Auth session missing or invalid:', error);
      return null;
    }
  },

  // Check if user is authenticated
  async isAuthenticated() {
    const user = await this.getCurrentUser();
    return !!user;
  },

  // Get user with profile data
  async getUserWithProfile() {
    const user = await this.getCurrentUser();
    if (!user) return null;

    const profile = await profileService.getUserProfile(user.id);
    return {
      ...user,
      profile
    };
  },

  // Check if user has a complete profile
  async hasCompleteProfile(userId: string) {
    const profile = await profileService.getUserProfile(userId);
    return !!profile;
  },

  // Check if current user is properly registered
  async isUserRegistered() {
    const user = await this.getCurrentUser();
    if (!user) return false;
    
    return await this.hasCompleteProfile(user.id);
  },

  // Listen to auth state changes
  onAuthStateChange(callback: (event: string, session: any) => void) {
    return supabase.auth.onAuthStateChange(callback);
  },

  // Get teams where user is a captain
  async getUserCaptainTeams(userId: string) {
    try {
      const { data, error } = await supabase
        .from('team_members')
        .select(`
          team_id,
          teams!inner (
            id,
            name,
            matches,
            wins,
            losses,
            draws,
            goals_for,
            goals_against,
            win_rate,
            rank
          )
        `)
        .eq('user_id', userId)
        .eq('role', 'Captain');

      if (error) {
        console.error('Error fetching captain teams:', error);
        return [];
      }

      // Transform the data to flatten the teams structure
      return data?.map(item => ({
        id: item.teams.id,
        name: item.teams.name,
        matches_played: item.teams.matches || 0,
        wins: item.teams.wins || 0,
        losses: item.teams.losses || 0,
        draws: item.teams.draws || 0,
        goals_for: item.teams.goals_for || 0,
        goals_against: item.teams.goals_against || 0,
        win_rate: item.teams.win_rate || 0,
        rank: item.teams.rank || 0
      })) || [];
    } catch (error) {
      console.error('Error in getUserCaptainTeams:', error);
      return [];
    }
  }
};

// Leaderboard service functions
export const leaderboardService = {
  // Get top teams sorted by level and win rate
  async getTopTeams(limit: number = 10, sortBy: 'level' | 'win_rate' | 'matches' | 'goals' | 'assists' | 'clean_sheets' | 'skill_level' | 'age_group' | 'city' = 'level') {
    // Query teams with member count
    let query = supabase
      .from('teams')
      .select(`
        *,
        team_members(count)
      `);

    // Apply sorting
    switch (sortBy) {
      case 'level':
        query = query.order('level', { ascending: false }).order('win_rate', { ascending: false });
        break;
      case 'win_rate':
        query = query.order('win_rate', { ascending: false }).order('level', { ascending: false });
        break;
      case 'matches':
        query = query.order('matches', { ascending: false }).order('level', { ascending: false });
        break;
      case 'goals':
        query = query.order('goals_scored', { ascending: false }).order('level', { ascending: false });
        break;
      case 'assists':
        // Teams don't typically have assists, fallback to goals
        query = query.order('goals_scored', { ascending: false }).order('level', { ascending: false });
        break;
      case 'clean_sheets':
        query = query.order('clean_sheets', { ascending: false }).order('level', { ascending: false });
        break;
      case 'skill_level':
        // Use level as skill level for teams
        query = query.order('level', { ascending: false }).order('win_rate', { ascending: false });
        break;
      case 'age_group':
        query = query.order('age_group', { ascending: true }).order('level', { ascending: false });
        break;
      case 'city':
        query = query.order('city', { ascending: true }).order('level', { ascending: false });
        break;
    }

    const { data, error } = await query.limit(limit);

    if (error) {
      console.error('Error fetching teams:', error);
      return [];
    }

    // For each team, try to get their captain's premium status and add member count
    const teamsWithCaptainPremium = await Promise.all(
      (data || []).map(async (team) => {
        try {
          if (team.captain_id) {
            const { data: profileArray } = await supabase
              .from('profiles')
              .select('is_premium')
              .eq('id', team.captain_id)
              .order('created_at', { ascending: false })
              .limit(1);
            
            const profile = profileArray && profileArray.length > 0 ? profileArray[0] : null;
            
            return {
              ...team,
              members_count: team.team_members?.[0]?.count || 0,
              captain: profile || { is_premium: false }
            };
          } else {
            return {
              ...team,
              members_count: team.team_members?.[0]?.count || 0,
              captain: { is_premium: false }
            };
          }
        } catch (profileError) {
          // If profile fetch fails, default to false
          return {
            ...team,
            members_count: team.team_members?.[0]?.count || 0,
            captain: { is_premium: false }
          };
        }
      })
    );

    return teamsWithCaptainPremium;
  },

  // Get top players sorted by level and win rate
  async getTopPlayers(limit: number = 10, sortBy: 'level' | 'win_rate' | 'matches' | 'goals' | 'assists' | 'clean_sheets' | 'skill_level' | 'age_group' | 'city' = 'level') {
    // Query players with team information
    let query = supabase
      .from('players')
      .select(`
        *,
        teams(name)
      `);

    // Apply sorting
    switch (sortBy) {
      case 'level':
        query = query.order('level', { ascending: false }).order('win_rate', { ascending: false });
        break;
      case 'win_rate':
        query = query.order('win_rate', { ascending: false }).order('level', { ascending: false });
        break;
      case 'matches':
        query = query.order('matches_played', { ascending: false }).order('level', { ascending: false });
        break;
      case 'goals':
        query = query.order('goals', { ascending: false }).order('level', { ascending: false });
        break;
      case 'assists':
        query = query.order('assists', { ascending: false }).order('level', { ascending: false });
        break;
      case 'clean_sheets':
        query = query.order('clean_sheets', { ascending: false }).order('level', { ascending: false });
        break;
      case 'skill_level':
        query = query.order('skill_level', { ascending: false }).order('level', { ascending: false });
        break;
      case 'age_group':
        query = query.order('age_group', { ascending: true }).order('level', { ascending: false });
        break;
      case 'city':
        query = query.order('city', { ascending: true }).order('level', { ascending: false });
        break;
    }

    const { data, error } = await query.limit(limit);

    if (error) {
      console.error('Error fetching players:', error);
      return [];
    }

    // For each player, try to get their profile premium status and add team name
    const playersWithPremium = await Promise.all(
      (data || []).map(async (player) => {
        try {
          const { data: profileArray } = await supabase
            .from('profiles')
            .select('is_premium')
            .eq('id', player.user_id)
            .order('created_at', { ascending: false })
            .limit(1);
          
          const profile = profileArray && profileArray.length > 0 ? profileArray[0] : null;
          
          return {
            ...player,
            team_name: player.teams?.name || 'No Team',
            profiles: profile || { is_premium: false }
          };
        } catch (profileError) {
          // If profile fetch fails, use player's own is_premium field
          return {
            ...player,
            team_name: player.teams?.name || 'No Team',
            profiles: { is_premium: player.is_premium || false }
          };
        }
      })
    );

    return playersWithPremium;
  },

  // Get leaderboard entries (if populated)
  async getLeaderboardEntries(category: string, limit: number = 10) {
    const { data, error } = await supabase
      .from('leaderboard_entries')
      .select('*')
      .eq('category', category)
      .eq('is_active', true)
      .order('rank_position', { ascending: true })
      .limit(limit);

    if (error) {
      console.error('Error fetching leaderboard entries:', error);
      return [];
    }

    return data || [];
  }
};

// Payment service functions
export const paymentService = {
  // Get user's payment history
  async getUserPayments(userId: string) {
    const { data, error } = await supabase
      .from('payments')
      .select('*')
      .eq('user_id', userId)
      .order('submitted_at', { ascending: false });

    if (error) {
      console.error('Error fetching user payments:', error);
      return [];
    }

    return data || [];
  },

  // Get all payments (admin only)
  async getAllPayments(limit: number = 50) {
    const { data, error } = await supabase
      .from('payments')
      .select(`
        *,
        profiles:user_id (
          username,
          email
        )
      `)
      .order('submitted_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching all payments:', error);
      return [];
    }

    return data || [];
  },

  // Update payment status (admin only)
  async updatePaymentStatus(paymentId: string, status: 'pending' | 'approved' | 'rejected', notes?: string) {
    const { data, error } = await supabase
      .from('payments')
      .update({
        status,
        notes,
        reviewed_at: new Date().toISOString()
      })
      .eq('id', paymentId)
      .select()
      .single();

    if (error) {
      console.error('Error updating payment status:', error);
      return null;
    }

    return data;
  },

  // Get pending payments count
  async getPendingPaymentsCount() {
    const { count, error } = await supabase
      .from('payments')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pending');

    if (error) {
      console.error('Error fetching pending payments count:', error);
      return 0;
    }

    return count || 0;
  },

  // Approve payment (admin function)
  async approvePayment(paymentId: string) {
    const { data, error } = await supabase
      .rpc('approve_payment', { payment_id: paymentId });

    if (error) {
      console.error('Error approving payment:', error);
      return { success: false, error: error.message };
    }

    return data;
  },

  // Reject payment (admin function)
  async rejectPayment(paymentId: string, notes?: string) {
    const { data, error } = await supabase
      .rpc('reject_payment', { 
        payment_id: paymentId, 
        rejection_notes: notes 
      });

    if (error) {
      console.error('Error rejecting payment:', error);
      return { success: false, error: error.message };
    }

    return data;
  }
};

// Video service functions
export const videoService = {
  // Get videos by user ID
  async getUserVideos(userId: string, limit: number = 10) {
    try {
      const { data, error } = await supabase
        .from('shorts')
        .select(`
          id,
          title,
          video_url,
          thumbnail_url,
          duration,
          likes_count,
          views_count,
          comments_count,
          upload_type,
          created_at
        `)
        .eq('user_id', userId)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Error fetching user videos:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Error in getUserVideos:', error);
      return [];
    }
  },

  // Get videos by team (uploaded by team members)
  async getTeamVideos(teamId: string, limit: number = 10) {
    try {
      // First get team member user IDs
      const { data: teamMembers, error: membersError } = await supabase
        .from('team_members')
        .select('user_id')
        .eq('team_id', teamId);

      if (membersError || !teamMembers) {
        console.error('Error fetching team members:', membersError);
        return [];
      }

      const userIds = teamMembers.map(member => member.user_id);

      if (userIds.length === 0) {
        return [];
      }

      // Get videos uploaded by team members with upload_type 'team'
      const { data, error } = await supabase
        .from('shorts')
        .select(`
          id,
          title,
          video_url,
          thumbnail_url,
          duration,
          likes_count,
          views_count,
          comments_count,
          upload_type,
          user_id,
          created_at
        `)
        .in('user_id', userIds)
        .eq('upload_type', 'team')
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Error fetching team videos:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Error in getTeamVideos:', error);
      return [];
    }
  },

  // Get video details by ID
  async getVideoById(videoId: string) {
    try {
      const { data, error } = await supabase
        .from('shorts')
        .select(`
          id,
          title,
          video_url,
          thumbnail_url,
          duration,
          likes_count,
          views_count,
          comments_count,
          upload_type,
          user_id,
          created_at
        `)
        .eq('id', videoId)
        .single();

      if (error) {
        console.error('Error fetching video:', error);
        return null;
      }

      return data;
    } catch (error) {
      console.error('Error in getVideoById:', error);
      return null;
    }
  }
};

// Notification service functions
export const notificationService = {
  // Get user notifications
  async getUserNotifications(userId: string, limit: number = 20) {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching notifications:', error);
      return [];
    }

    return data || [];
  },

  // Get unread notification count
  async getUnreadCount(userId: string) {
    const { data, error } = await supabase
      .rpc('get_unread_notification_count', { p_user_id: userId });

    if (error) {
      console.error('Error fetching unread count:', error);
      return 0;
    }

    return data || 0;
  },

  // Mark notification as read
  async markAsRead(notificationId: string) {
    const { data, error } = await supabase
      .rpc('mark_notification_read', { notification_id: notificationId });

    if (error) {
      console.error('Error marking notification as read:', error);
      return false;
    }

    return true;
  },

  // Mark all notifications as read
  async markAllAsRead(userId: string) {
    const { data, error } = await supabase
      .from('notifications')
      .update({ 
        is_read: true, 
        read_at: new Date().toISOString() 
      })
      .eq('user_id', userId)
      .eq('is_read', false);

    if (error) {
      console.error('Error marking all notifications as read:', error);
      return false;
    }

    return true;
  },

  // Create notification
  async createNotification(
    userId: string, 
    title: string, 
    message: string, 
    type: Notification['type'], 
    data?: any
  ) {
    const { data: result, error } = await supabase
      .rpc('create_notification', {
        p_user_id: userId,
        p_title: title,
        p_message: message,
        p_type: type,
        p_data: data || {}
      });

    if (error) {
      console.error('Error creating notification:', error);
      return null;
    }

    return result;
  },

  // Get notification preferences
  async getNotificationPreferences(userId: string) {
    const { data, error } = await supabase
      .from('notification_preferences')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error) {
      console.error('Error fetching notification preferences:', error);
      // Return default preferences if none exist
      return {
        match_invitations: true,
        team_invitations: true,
        achievements: true,
        social_interactions: true,
        system_updates: true,
        push_notifications: true,
        email_notifications: false
      };
    }

    return data;
  },

  // Update notification preferences
  async updateNotificationPreferences(userId: string, preferences: Partial<NotificationPreferences>) {
    const { data, error } = await supabase
      .from('notification_preferences')
      .upsert({
        user_id: userId,
        ...preferences,
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) {
      console.error('Error updating notification preferences:', error);
      return null;
    }

    return data;
  },

  // Subscribe to real-time notifications
  subscribeToNotifications(userId: string, callback: (notification: Notification) => void) {
    return supabase
      .channel('notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          callback(payload.new as Notification);
        }
      )
      .subscribe();
  }
};