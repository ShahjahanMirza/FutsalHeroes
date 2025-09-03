import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  Dimensions,
  Share,
  FlatList,
  TextInput,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { supabase, Team, profileService, authService, videoService } from '../services/supabase';
import Header from '../components/Header';
import VideoPlayer from '../components/VideoPlayer';

const { width } = Dimensions.get('window');

interface TeamStats {
  wins: number;
  losses: number;
  draws: number;
  goals_scored: number;
  goals_conceded: number;
  matches: number;
  win_rate: number;
  player_count: number;
  level: number;
}

interface TeamMember {
  id: string;
  user_id: string;
  role: string;
  joined_at: string;
  profiles: {
    id: string;
    username: string;
    full_name?: string;
    avatar_url?: string;
    is_premium: boolean;
  };
  players?: {
    position: string;
    goals: number;
    assists: number;
    level: number;
  };
}

interface TeamAchievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  achieved: boolean;
  achieved_at?: string;
}



const TeamDetailsScreen = () => {
  const { teamId } = useLocalSearchParams();
  const router = useRouter();
  const [team, setTeam] = useState<Team | null>(null);
  const [teamStats, setTeamStats] = useState<TeamStats | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [teamAchievements, setTeamAchievements] = useState<TeamAchievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isPremium, setIsPremium] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'members' | 'achievements' | 'videos'>('overview');
  const [isEditing, setIsEditing] = useState(false);
  const [editedTeam, setEditedTeam] = useState<Team | null>(null);

  useEffect(() => {
    if (isEditing && team) {
      setEditedTeam({ ...team });
    }
  }, [isEditing, team]);

  const handleSaveEdits = async () => {
    if (!editedTeam) return;
    try {
      const { error } = await supabase.from('teams').update({
        name: editedTeam.name,
        description: editedTeam.description,
        location: editedTeam.location,
        // Add other editable fields
      }).eq('id', teamId);
      if (error) throw error;
      setIsEditing(false);
      loadTeamData();
      Alert.alert('Success', 'Team details updated');
    } catch (error) {
      Alert.alert('Error', 'Failed to update team');
    }
  };
  const [teamVideos, setTeamVideos] = useState<any[]>([]);
  const [videosLoading, setVideosLoading] = useState(false);
  const [activeVideoIndex, setActiveVideoIndex] = useState(0);

  useEffect(() => {
    loadTeamData();
    loadCurrentUser();
  }, [teamId]);

  const loadCurrentUser = async () => {
    try {
      const user = await authService.getCurrentUser();
      if (user) {
        setCurrentUser(user);
        const premium = await profileService.checkPremiumStatus(user.id);
        setIsPremium(premium);
      }
    } catch (error) {
      console.error('Error loading current user:', error);
    }
  };

  const isCaptain = currentUser?.id === team?.captain_id;

  // ... inside loadTeamData, after setTeamMembers
  // Ensure captain is in members if not
  if (team && currentUser && isCaptain && !teamMembers.some(m => m.user_id === team.captain_id)) {
    const captainMember = {
      id: 'captain',
      user_id: team.captain_id,
      role: 'Captain',
      joined_at: team.created_at,
      profiles: {
        id: team.captain_id,
        username: team.captain?.username || '',
        full_name: team.captain?.full_name,
        avatar_url: undefined,
        is_premium: team.captain?.is_premium || false
      },
      players: { position: 'Captain', goals: 0, assists: 0, level: 1 }
    };
    setTeamMembers([captainMember, ...teamMembers]);
  }

// ...
const loadTeamData = async () => {
    if (!teamId) return;

    try {
      setLoading(true);

      // Fetch team basic info
      const { data: teamData, error: teamError } = await supabase
        .from('teams')
        .select(`
          *,
          captain:captain_id(username, full_name, is_premium)
        `)
        .eq('id', teamId)
        .limit(1);

      if (teamError) {
        console.error('Error fetching team:', teamError);
        Alert.alert('Error', 'Failed to load team details');
        return;
      }

      if (!teamData || teamData.length === 0) {
        Alert.alert('Team Not Found', 'The requested team could not be found.');
        router.back();
        return;
      }

      const team = teamData[0];

      setTeam(team);

      // Fetch team members
      const { data: membersData, error: membersError } = await supabase
        .from('team_members')
        .select(`
          *,
          profiles!inner(id, username, full_name, avatar_url, is_premium),
          players(position, goals, assists, level)
        `)
        .eq('team_id', teamId);

      if (!membersError && membersData) {
        setTeamMembers(membersData);
      }

      // Fetch team achievements (mock data for now)
      const achievements: TeamAchievement[] = [
        {
          id: '1',
          name: 'First Victory',
          description: 'Win your first match',
          icon: 'trophy',
          achieved: (team.wins || 0) > 0,
          achieved_at: (team.wins || 0) > 0 ? '2024-01-15' : undefined,
        },
        {
          id: '2',
          name: 'Team Builder',
          description: 'Recruit 5 team members',
          icon: 'people',
          achieved: (team.player_count || 0) >= 5,
          achieved_at: (team.player_count || 0) >= 5 ? '2024-01-20' : undefined,
        },
        {
          id: '3',
          name: 'Goal Machine',
          description: 'Score 50 goals as a team',
          icon: 'football',
          achieved: (team.goals_scored || 0) >= 50,
          achieved_at: (team.goals_scored || 0) >= 50 ? '2024-02-01' : undefined,
        },
        {
          id: '4',
          name: 'Winning Streak',
          description: 'Win 5 matches in a row',
          icon: 'flame',
          achieved: false,
        },
        {
          id: '5',
          name: 'Championship',
          description: 'Win a tournament',
          icon: 'medal',
          achieved: false,
        },
      ];

      setTeamAchievements(achievements);

      // Set team stats
      const stats: TeamStats = {
        wins: team.wins || 0,
        losses: team.losses || 0,
        draws: team.draws || 0,
        goals_scored: team.goals_scored || 0,
        goals_conceded: team.goals_conceded || 0,
        matches: team.matches || 0,
        win_rate: team.win_rate || 0,
        player_count: team.player_count || 0,
        level: team.level || 1,
      };

      setTeamStats(stats);
    } catch (error) {
      console.error('Error loading team data:', error);
      Alert.alert('Error', 'Failed to load team details');
    } finally {
      setLoading(false);
    }
  };

  const loadTeamVideos = async () => {
    if (!teamId) return;
    
    setVideosLoading(true);
    try {
      const videos = await videoService.getTeamVideos(teamId as string);
      setTeamVideos(videos || []);
    } catch (error) {
      console.error('Error loading team videos:', error);
    } finally {
      setVideosLoading(false);
    }
  };

  useEffect(() => {
    if (teamId) {
      loadTeamVideos();
    }
  }, [teamId]);



  const handleShareTeam = async () => {
    if (!team) return;
    try {
      const shareContent = `Check out ${team.name} on FutsalHeroes!\n\nLevel: ${team.level}\nWin Rate: ${Math.round((team.win_rate || 0) * 100)}%\nMatches: ${team.matches || 0}\nLocation: ${team.location}\n\nJoin the game and compete!`;
      
      await Share.share({
        message: shareContent,
        title: `${team.name} - FutsalHeroes`,
      });
    } catch (error) {
      console.error('Error sharing team:', error);
    }
  };

  const handleJoinTeam = () => {
    if (!isPremium) {
      Alert.alert(
        'Premium Feature',
        'Joining teams is a premium feature. Upgrade to unlock this functionality.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Upgrade', onPress: () => router.push('/payment') }
        ]
      );
      return;
    }
    // Implement join team functionality
    Alert.alert('Coming Soon', 'Team joining feature will be available soon!');
  };

  const renderTeamAvatar = () => {
    if (team?.avatar_base64) {
      return (
        <Image 
          source={{ uri: `data:image/jpeg;base64,${team.avatar_base64}` }} 
          style={styles.teamAvatar}
        />
      );
    }
    if (team?.avatar_url) {
      return (
        <Image 
          source={{ uri: team.avatar_url }} 
          style={styles.teamAvatar}
        />
      );
    }
    return (
      <View style={[styles.teamAvatar, styles.defaultAvatar]}>
        <Ionicons name="people" size={40} color="#FFFFFF" />
      </View>
    );
  };

  const renderOverviewTab = () => (
    <View style={styles.tabContent}>
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{teamStats?.wins}</Text>
          <Text style={styles.statLabel}>Wins</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{teamStats?.losses}</Text>
          <Text style={styles.statLabel}>Losses</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{teamStats?.draws}</Text>
          <Text style={styles.statLabel}>Draws</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{Math.round((teamStats?.win_rate || 0) * 100)}%</Text>
          <Text style={styles.statLabel}>Win Rate</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{teamStats?.goals_scored}</Text>
          <Text style={styles.statLabel}>Goals Scored</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{teamStats?.goals_conceded}</Text>
          <Text style={styles.statLabel}>Goals Conceded</Text>
        </View>
      </View>

      <View style={styles.infoSection}>
        <Text style={styles.sectionTitle}>Team Information</Text>
        <View style={styles.infoItem}>
          <Ionicons name="location" size={20} color="#6B7280" />
          <Text style={styles.infoText}>Location: {team?.location}</Text>
        </View>
        <View style={styles.infoItem}>
          <Ionicons name="people" size={20} color="#6B7280" />
          <Text style={styles.infoText}>Players: {teamStats?.player_count}</Text>
        </View>
        <View style={styles.infoItem}>
          <Ionicons name="trophy" size={20} color="#6B7280" />
          <Text style={styles.infoText}>Level: {teamStats?.level}</Text>
        </View>
        <View style={styles.infoItem}>
          <Ionicons name="football" size={20} color="#6B7280" />
          <Text style={styles.infoText}>Formation: {team?.formation || 'Not set'}</Text>
        </View>
        {team?.description && (
          <View style={styles.infoItem}>
            <Ionicons name="document-text" size={20} color="#6B7280" />
            <Text style={styles.infoText}>Description: {team.description}</Text>
          </View>
        )}
      </View>
    </View>
  );

  const renderMembersTab = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Team Members ({teamMembers.length})</Text>
      {teamMembers.map((member) => (
        <View key={member.id} style={styles.memberCard}>
          <View style={styles.memberAvatar}>
            {member.profiles.avatar_url ? (
              <Image 
                source={{ uri: member.profiles.avatar_url }} 
                style={styles.memberAvatarImage}
              />
            ) : (
              <View style={styles.defaultMemberAvatar}>
                <Text style={styles.memberAvatarText}>
                  {(member.profiles.full_name || member.profiles.username || 'P').charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
          </View>
          <View style={styles.memberInfo}>
            <View style={styles.memberHeader}>
              <Text style={styles.memberName}>
                {member.profiles.full_name || member.profiles.username}
              </Text>
              <View style={[styles.roleBadge, member.role === 'Captain' && styles.captainBadge]}>
                <Text style={[styles.roleText, member.role === 'Captain' && styles.captainText]}>
                  {member.role}
                </Text>
              </View>
            </View>
            {member.players && (
              <View style={styles.memberStats}>
                <Text style={styles.memberPosition}>{member.players.position}</Text>
                <Text style={styles.memberStat}>Level {member.players.level}</Text>
                <Text style={styles.memberStat}>{member.players.goals}G</Text>
                <Text style={styles.memberStat}>{member.players.assists}A</Text>
              </View>
            )}
          </View>
          {member.profiles.is_premium && (
            <View style={styles.premiumBadge}>
              <Ionicons name="diamond" size={16} color="#F59E0B" />
            </View>
          )}
        </View>
      ))}
    </View>
  );

  const renderAchievementsTab = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Team Achievements</Text>
      <View style={styles.achievementsGrid}>
        {teamAchievements.map((achievement) => (
          <View 
            key={achievement.id} 
            style={[
              styles.achievementCard,
              achievement.achieved && styles.achievedCard
            ]}
          >
            <View style={[
              styles.achievementIcon,
              achievement.achieved && styles.achievedIcon
            ]}>
              <Ionicons 
                name={achievement.icon as any} 
                size={24} 
                color={achievement.achieved ? "#F59E0B" : "#9CA3AF"} 
              />
            </View>
            <Text style={[
              styles.achievementName,
              achievement.achieved && styles.achievedName
            ]}>
              {achievement.name}
            </Text>
            <Text style={styles.achievementDescription}>
              {achievement.description}
            </Text>
            {achievement.achieved && achievement.achieved_at && (
              <Text style={styles.achievedDate}>
                Achieved: {new Date(achievement.achieved_at).toLocaleDateString()}
              </Text>
            )}
          </View>
        ))}
      </View>
    </View>
  );

  const renderVideoItem = ({ item, index }: { item: any; index: number }) => (
    <View style={styles.videoItem}>
      <VideoPlayer
        uri={item.video_url}
        isActive={activeVideoIndex === index}
        onLoad={() => {}}
        onError={(error) => console.error('Video error:', error)}
      />
      <View style={styles.videoInfo}>
        <Text style={styles.videoTitle}>{item.title || 'Untitled Video'}</Text>
        <Text style={styles.videoDescription}>{item.description}</Text>
        <View style={styles.videoStats}>
          <View style={styles.videoStat}>
            <Ionicons name="eye-outline" size={16} color="#6B7280" />
            <Text style={styles.videoStatText}>{item.views || 0} views</Text>
          </View>
          <View style={styles.videoStat}>
            <Ionicons name="heart-outline" size={16} color="#6B7280" />
            <Text style={styles.videoStatText}>{item.likes || 0} likes</Text>
          </View>
          <Text style={styles.videoDate}>
            {new Date(item.created_at).toLocaleDateString()}
          </Text>
        </View>
        <Text style={styles.videoAuthor}>
          By: {item.profiles?.full_name || item.profiles?.username || 'Unknown'}
        </Text>
      </View>
    </View>
  );

  const renderVideosTab = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Team Videos</Text>
      {videosLoading ? (
        <View style={styles.videosLoading}>
          <ActivityIndicator size="small" color="#3B82F6" />
          <Text style={styles.loadingText}>Loading videos...</Text>
        </View>
      ) : teamVideos.length > 0 ? (
        <FlatList
          data={teamVideos}
          renderItem={renderVideoItem}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          onViewableItemsChanged={({ viewableItems }) => {
            if (viewableItems.length > 0) {
              setActiveVideoIndex(viewableItems[0].index || 0);
            }
          }}
          viewabilityConfig={{
            itemVisiblePercentThreshold: 50,
          }}
        />
      ) : (
        <View style={styles.noVideosContainer}>
          <Ionicons name="videocam-outline" size={48} color="#9CA3AF" />
          <Text style={styles.noDataText}>No videos uploaded yet</Text>
          <Text style={styles.noDataSubtext}>
            Team members can upload videos to showcase their skills
          </Text>
        </View>
      )}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text style={styles.loadingText}>Loading team details...</Text>
      </View>
    );
  }

  if (!team) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle" size={48} color="#EF4444" />
        <Text style={styles.errorText}>Team not found</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      
      
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Team Header */}
        <LinearGradient
          colors={['#3B82F6', '#1E40AF']}
          style={styles.teamHeader}
        >
          <View style={styles.teamHeaderContent}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButtonHeader}>
              <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
            </TouchableOpacity>
            {renderTeamAvatar()}
            <View style={styles.teamHeaderInfo}>
              <Text style={styles.teamName}>{team.name}</Text>
              <Text style={styles.teamLevel}>Level {team.level}</Text>
              <Text style={styles.teamLocation}>{team.location}</Text>
            </View>
            <TouchableOpacity style={styles.shareButton} onPress={handleShareTeam}>
              <Ionicons name="share-outline" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </LinearGradient>

        {/* Action Buttons */}
        {/* <View style={styles.actionButtons}>
          <TouchableOpacity style={styles.actionButton} onPress={handleJoinTeam}>
            <Ionicons name="person-add-outline" size={20} color="#3B82F6" />
            <Text style={styles.actionButtonText}>Join Team</Text>
          </TouchableOpacity>
        </View> */}

        {/* Tab Navigation */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'overview' && styles.activeTab]}
            onPress={() => setActiveTab('overview')}
          >
            <Text style={[styles.tabText, activeTab === 'overview' && styles.activeTabText]}>
              Overview
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'members' && styles.activeTab]}
            onPress={() => setActiveTab('members')}
          >
            <Text style={[styles.tabText, activeTab === 'members' && styles.activeTabText]}>
              Members
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'achievements' && styles.activeTab]}
            onPress={() => setActiveTab('achievements')}
          >
            <Text style={[styles.tabText, activeTab === 'achievements' && styles.activeTabText]}>
              Achievements
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'videos' && styles.activeTab]}
            onPress={() => setActiveTab('videos')}
          >
            <Text style={[styles.tabText, activeTab === 'videos' && styles.activeTabText]}>
              Videos
            </Text>
          </TouchableOpacity>
        </View>

        {/* Tab Content */}
        {activeTab === 'overview' && renderOverviewTab()}
        {activeTab === 'members' && renderMembersTab()}
        {activeTab === 'achievements' && renderAchievementsTab()}
        {activeTab === 'videos' && renderVideosTab()}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: 20,
  },
  errorText: {
    marginTop: 16,
    fontSize: 18,
    color: '#EF4444',
    textAlign: 'center',
  },
  backButton: {
    marginTop: 20,
    backgroundColor: '#3B82F6',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  teamHeader: {
    padding: 20,
    paddingTop: 40,
  },
  teamHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  teamAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginRight: 16,
  },
  defaultAvatar: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  teamHeaderInfo: {
    flex: 1,
  },
  teamName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  teamLevel: {
    fontSize: 16,
    color: '#E5E7EB',
    marginBottom: 2,
  },
  teamLocation: {
    fontSize: 14,
    color: '#D1D5DB',
  },
  shareButton: {
    padding: 8,
  },
  actionButtons: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  actionButtonText: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '600',
    color: '#3B82F6',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: '#3B82F6',
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  activeTabText: {
    color: '#FFFFFF',
  },
  tabContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    width: (width - 56) / 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  infoSection: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoText: {
    marginLeft: 12,
    fontSize: 16,
    color: '#374151',
  },
  memberCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  memberAvatar: {
    marginRight: 12,
  },
  memberAvatarImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  defaultMemberAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  memberAvatarText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  memberInfo: {
    flex: 1,
  },
  memberHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  memberName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginRight: 8,
  },
  roleBadge: {
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  captainBadge: {
    backgroundColor: '#FEF3C7',
  },
  roleText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  captainText: {
    color: '#D97706',
  },
  memberStats: {
    flexDirection: 'row',
    gap: 12,
  },
  memberPosition: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  memberStat: {
    fontSize: 14,
    color: '#6B7280',
  },
  premiumBadge: {
    marginLeft: 8,
  },
  achievementsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  achievementCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    width: (width - 56) / 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  achievedCard: {
    borderWidth: 2,
    borderColor: '#F59E0B',
  },
  achievementIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  achievedIcon: {
    backgroundColor: '#FEF3C7',
  },
  achievementName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 4,
  },
  achievedName: {
    color: '#111827',
  },
  achievementDescription: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
    marginBottom: 4,
  },
  achievedDate: {
    fontSize: 10,
    color: '#F59E0B',
    textAlign: 'center',
    fontWeight: '500',
  },
  videosLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  loadingText: {
    marginLeft: 8,
    fontSize: 16,
    color: '#6B7280',
  },
  videoItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
    overflow: 'hidden',
  },
  videoInfo: {
    padding: 16,
  },
  videoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  videoDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  videoStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  videoStat: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  videoStatText: {
    marginLeft: 4,
    fontSize: 12,
    color: '#6B7280',
  },
  videoDate: {
    fontSize: 12,
    color: '#9CA3AF',
    marginLeft: 'auto',
  },
  videoAuthor: {
    fontSize: 12,
    color: '#3B82F6',
    fontWeight: '500',
  },
  noVideosContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  noDataText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 12,
    marginBottom: 4,
  },
  noDataSubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
});

export default TeamDetailsScreen;