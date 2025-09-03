import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  FlatList,
  Dimensions,
  Modal,
  Pressable,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { supabase, Player, profileService, authService, videoService } from '../services/supabase';
import Header from '../components/Header';
import VideoPlayer from '../components/VideoPlayer';

const { width } = Dimensions.get('window');

interface PlayerStats {
  goals: number;
  assists: number;
  saves: number;
  matches_played: number;
  wins: number;
  losses: number;
  draws: number;
  win_rate: number;
  current_rating: number;
  season_goals: number;
  season_assists: number;
}

interface PlayerAnalytics {
  total_playtime: number;
  average_rating: number;
  best_position: string;
  favorite_formation: string;
  recent_form: number[];
  achievements: string[];
}

const PlayerDetailsScreen = () => {
  const { playerId } = useLocalSearchParams();
  const router = useRouter();
  const [player, setPlayer] = useState<Player | null>(null);
  const [playerStats, setPlayerStats] = useState<PlayerStats | null>(null);
  const [playerAnalytics, setPlayerAnalytics] = useState<PlayerAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isPremium, setIsPremium] = useState(false);
  const [activeTab, setActiveTab] = useState<'stats' | 'analytics' | 'achievements' | 'videos'>('stats');
  const [playerVideos, setPlayerVideos] = useState<any[]>([]);
  const [videosLoading, setVideosLoading] = useState(false);
  const [activeVideoIndex, setActiveVideoIndex] = useState(0);
  const [selectedVideo, setSelectedVideo] = useState<any>(null);
  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    loadPlayerData();
    loadCurrentUser();
  }, [playerId]);

  useEffect(() => {
    if (player?.user_id) {
      loadPlayerVideos();
    }
  }, [player?.user_id]);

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

  const loadPlayerData = async () => {
    if (!playerId) return;

    try {
      setLoading(true);

      // Fetch player basic info first (without joins to avoid relationship errors)
      const { data: playerData, error: playerError } = await supabase
        .from('players')
        .select('*')
        .eq('id', playerId)
        .single();

      if (playerError) {
        console.error('Error fetching player:', playerError);
        Alert.alert('Error', 'Failed to load player details');
        return;
      }

      // Fetch profile data separately
      let profileData = null;
      if (playerData.user_id) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name, avatar_url, is_premium')
          .eq('id', playerData.user_id)
          .single();
        
        profileData = profile;
      }

      // Fetch team data separately
      let teamData = null;
      if (playerData.team_id) {
        const { data: team } = await supabase
          .from('teams')
          .select('name, avatar_url')
          .eq('id', playerData.team_id)
          .single();
        
        teamData = team;
      }

      // Combine the data
      const combinedPlayerData = {
        ...playerData,
        profiles: profileData,
        teams: teamData
      };

      setPlayer(combinedPlayerData);

      // Fetch player analytics (premium feature)
      if (isPremium) {
        const { data: analyticsData } = await supabase
          .from('player_analytics')
          .select('*')
          .eq('player_id', playerId)
          .single();

        if (analyticsData) {
          setPlayerAnalytics(analyticsData);
        }
      }

      // Calculate additional stats
      const stats: PlayerStats = {
        goals: playerData.goals || 0,
        assists: playerData.assists || 0,
        saves: playerData.saves || 0,
        matches_played: playerData.matches_played || 0,
        wins: playerData.wins || 0,
        losses: playerData.losses || 0,
        draws: playerData.draws || 0,
        win_rate: playerData.win_rate || 0,
        current_rating: playerData.current_rating || 0,
        season_goals: playerData.season_goals || 0,
        season_assists: playerData.season_assists || 0,
      };

      setPlayerStats(stats);
    } catch (error) {
      console.error('Error loading player data:', error);
      Alert.alert('Error', 'Failed to load player details');
    } finally {
      setLoading(false);
    }
  };

  const loadPlayerVideos = async () => {
    if (!player?.user_id) return;
    
    setVideosLoading(true);
    try {
      const videos = await videoService.getUserVideos(player.user_id);
      setPlayerVideos(videos || []);
    } catch (error) {
      console.error('Error loading player videos:', error);
    } finally {
      setVideosLoading(false);
    }
  };

  const getRankColor = (level: number) => {
    if (level >= 90) return ['#FFD700', '#FFA500']; // Gold
    if (level >= 70) return ['#C0C0C0', '#A0A0A0']; // Silver
    if (level >= 50) return ['#CD7F32', '#8B4513']; // Bronze
    return ['#4A90E2', '#357ABD']; // Blue
  };

  const getPositionIcon = (position: string) => {
    switch (position.toLowerCase()) {
      case 'goalkeeper':
      case 'gk':
        return 'shield-outline';
      case 'defender':
      case 'def':
        return 'shield';
      case 'midfielder':
      case 'mid':
        return 'football-outline';
      case 'forward':
      case 'att':
        return 'flash-outline';
      default:
        return 'person-outline';
    }
  };

  const handleSendMessage = () => {
    if (!isPremium) {
      Alert.alert(
        'Premium Feature',
        'Messaging other players is a premium feature. Upgrade to unlock this functionality.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Upgrade', onPress: () => router.push('/premium') }
        ]
      );
      return;
    }
    // Implement messaging functionality
    Alert.alert('Coming Soon', 'Messaging feature will be available soon!');
  };

  const handleInviteToTeam = () => {
    if (!isPremium) {
      Alert.alert(
        'Premium Feature',
        'Team invitations are a premium feature. Upgrade to unlock this functionality.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Upgrade', onPress: () => router.push('/premium') }
        ]
      );
      return;
    }
    // Implement team invitation functionality
    Alert.alert('Coming Soon', 'Team invitation feature will be available soon!');
  };

  const renderStatsTab = () => (
    <View style={styles.tabContent}>
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{playerStats?.goals}</Text>
          <Text style={styles.statLabel}>Goals</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{playerStats?.assists}</Text>
          <Text style={styles.statLabel}>Assists</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{playerStats?.matches_played}</Text>
          <Text style={styles.statLabel}>Matches</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{playerStats?.win_rate.toFixed(1)}%</Text>
          <Text style={styles.statLabel}>Win Rate</Text>
        </View>
      </View>

      <View style={styles.detailedStats}>
        <Text style={styles.sectionTitle}>Season Performance</Text>
        <View style={styles.statRow}>
          <Text style={styles.statRowLabel}>Season Goals</Text>
          <Text style={styles.statRowValue}>{playerStats?.season_goals}</Text>
        </View>
        <View style={styles.statRow}>
          <Text style={styles.statRowLabel}>Season Assists</Text>
          <Text style={styles.statRowValue}>{playerStats?.season_assists}</Text>
        </View>
        <View style={styles.statRow}>
          <Text style={styles.statRowLabel}>Current Rating</Text>
          <Text style={styles.statRowValue}>{playerStats?.current_rating}</Text>
        </View>
        <View style={styles.statRow}>
          <Text style={styles.statRowLabel}>Wins / Losses / Draws</Text>
          <Text style={styles.statRowValue}>
            {playerStats?.wins} / {playerStats?.losses} / {playerStats?.draws}
          </Text>
        </View>
      </View>
    </View>
  );

  const renderAnalyticsTab = () => {
    if (!isPremium) {
      return (
        <View style={styles.premiumPrompt}>
          <Ionicons name="lock-closed" size={48} color="#666" />
          <Text style={styles.premiumTitle}>Premium Feature</Text>
          <Text style={styles.premiumText}>
            Advanced analytics are available for premium users only.
          </Text>
          <TouchableOpacity
            style={styles.upgradeButton}
            onPress={() => router.push('/premium')}
          >
            <Text style={styles.upgradeButtonText}>Upgrade to Premium</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={styles.tabContent}>
        <Text style={styles.sectionTitle}>Advanced Analytics</Text>
        {playerAnalytics ? (
          <View>
            <View style={styles.statRow}>
              <Text style={styles.statRowLabel}>Total Playtime</Text>
              <Text style={styles.statRowValue}>{playerAnalytics.total_playtime}h</Text>
            </View>
            <View style={styles.statRow}>
              <Text style={styles.statRowLabel}>Average Rating</Text>
              <Text style={styles.statRowValue}>{playerAnalytics.average_rating.toFixed(1)}</Text>
            </View>
            <View style={styles.statRow}>
              <Text style={styles.statRowLabel}>Best Position</Text>
              <Text style={styles.statRowValue}>{playerAnalytics.best_position}</Text>
            </View>
            <View style={styles.statRow}>
              <Text style={styles.statRowLabel}>Favorite Formation</Text>
              <Text style={styles.statRowValue}>{playerAnalytics.favorite_formation}</Text>
            </View>
          </View>
        ) : (
          <Text style={styles.noDataText}>No analytics data available</Text>
        )}
      </View>
    );
  };

  const renderAchievementsTab = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Achievements</Text>
      {playerAnalytics?.achievements && playerAnalytics.achievements.length > 0 ? (
        playerAnalytics.achievements.map((achievement, index) => (
          <View key={index} style={styles.achievementItem}>
            <Ionicons name="trophy" size={24} color="#FFD700" />
            <Text style={styles.achievementText}>{achievement}</Text>
          </View>
        ))
      ) : (
        <Text style={styles.noDataText}>No achievements yet</Text>
      )}
    </View>
  );

  const openVideoModal = (video: any) => {
    setSelectedVideo(video);
    setModalVisible(true);
  };

  const closeVideoModal = () => {
    setModalVisible(false);
    setSelectedVideo(null);
  };

  const renderVideoGridItem = ({ item }: { item: any }) => {
    // Debug: Log video URL to console
    console.log('Video URL:', item.video_url);
    
    // Check if video URL is valid
    const isValidUrl = item.video_url && item.video_url.trim() !== '';
    
    return (
      <TouchableOpacity 
        style={styles.videoGridItem}
        onPress={() => isValidUrl ? openVideoModal(item) : null}
      >
        <View style={styles.videoThumbnail}>
          {isValidUrl ? (
            <VideoPlayer
              uri={item.video_url}
              isActive={false}
              onLoad={() => {}}
              onError={(error) => {
                console.error('Video error for URL:', item.video_url, error);
              }}
              style={styles.thumbnailVideo}
            />
          ) : (
            <View style={[styles.thumbnailVideo, styles.errorThumbnail]}>
              <Ionicons name="warning" size={24} color="#FF6B6B" />
              <Text style={styles.errorText}>Invalid URL</Text>
            </View>
          )}
          <View style={styles.playOverlay}>
            <Ionicons name={isValidUrl ? "play" : "warning"} size={20} color="#FFF" />
          </View>
        </View>
        <View style={styles.videoGridInfo}>
          <Text style={styles.videoGridTitle} numberOfLines={2}>
            {item.title || 'Untitled Video'}
          </Text>
          <View style={styles.videoGridStats}>
            <Text style={styles.videoGridStatText}>{item.views_count || 0} views</Text>
            <Text style={styles.videoGridDate}>
              {new Date(item.created_at).toLocaleDateString()}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderVideosTab = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Videos</Text>
      {videosLoading ? (
        <View style={styles.videosLoading}>
          <ActivityIndicator size="small" color="#4A90E2" />
          <Text style={styles.loadingText}>Loading videos...</Text>
        </View>
      ) : playerVideos.length > 0 ? (
        <FlatList
          data={playerVideos}
          renderItem={renderVideoGridItem}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.videoRow}
          showsVerticalScrollIndicator={false}
          scrollEnabled={false}
          contentContainerStyle={styles.videoGrid}
        />
      ) : (
        <View style={styles.noVideosContainer}>
          <Ionicons name="videocam-outline" size={48} color="#666" />
          <Text style={styles.noDataText}>No videos uploaded yet</Text>
        </View>
      )}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4A90E2" />
        <Text style={styles.loadingText}>Loading player details...</Text>
      </View>
    );
  }

  if (!player) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Player not found</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header title="Player Details" showBack />
      
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Video Modal */}
        <Modal
          animationType="fade"
          transparent={true}
          visible={modalVisible}
          onRequestClose={closeVideoModal}
        >
          <Pressable style={styles.modalOverlay} onPress={closeVideoModal}>
            <Pressable style={styles.modalContainer} onPress={(e) => e.stopPropagation()}>
              <TouchableOpacity onPress={closeVideoModal} style={styles.closeButton}>
                <Ionicons name="close" size={28} color="#FFF" />
              </TouchableOpacity>
              {selectedVideo && (
                <View style={styles.modalContent}>
                  <VideoPlayer
                    uri={selectedVideo.video_url}
                    isActive={true}
                    onLoad={() => {}}
                    onError={(error) => console.error('Video error:', error)}
                    style={styles.modalVideo}
                  />
                  <View style={styles.modalVideoInfo}>
                    <Text style={styles.modalVideoTitle}>
                      {selectedVideo.title || 'Untitled Video'}
                    </Text>
                    <Text style={styles.modalVideoDescription}>
                      {selectedVideo.description}
                    </Text>
                    <View style={styles.modalVideoStats}>
                      <View style={styles.videoStat}>
                        <Ionicons name="eye-outline" size={16} color="#666" />
                        <Text style={styles.videoStatText}>{selectedVideo.views_count || 0} views</Text>
                    </View>
                    <View style={styles.videoStat}>
                      <Ionicons name="heart-outline" size={16} color="#666" />
                      <Text style={styles.videoStatText}>{selectedVideo.likes || 0} likes</Text>
                    </View>
                    <Text style={styles.videoDate}>
                      {new Date(selectedVideo.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                </View>
              </View>
            )}
          </Pressable>
        </Pressable>
        </Modal>

        {/* Player Header */}
        <LinearGradient
          colors={getRankColor(player.level)}
          style={styles.playerHeader}
        >
          <View style={styles.playerInfo}>
            <View style={styles.avatarContainer}>
              {player.profiles?.avatar_url ? (
                <Image source={{ uri: player.profiles.avatar_url }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Ionicons name="person" size={40} color="#FFF" />
                </View>
              )}
              {player.profiles?.is_premium && (
                <View style={styles.premiumBadge}>
                  <Ionicons name="star" size={12} color="#FFD700" />
                </View>
              )}
            </View>
            
            <View style={styles.playerDetails}>
              <Text style={styles.playerName}>{player.profiles?.full_name || player.name}</Text>
              <Text style={styles.playerUsername}>@{player.username}</Text>
              
              <View style={styles.playerMeta}>
                <View style={styles.metaItem}>
                  <Ionicons 
                    name={getPositionIcon(player.position)} 
                    size={16} 
                    color="#FFF" 
                  />
                  <Text style={styles.metaText}>{player.position}</Text>
                </View>
                
                <View style={styles.metaItem}>
                  <Ionicons name="location-outline" size={16} color="#FFF" />
                  <Text style={styles.metaText}>{player.city || 'Unknown'}</Text>
                </View>
              </View>
              
              <View style={styles.levelContainer}>
                <Text style={styles.levelText}>Level {player.level}</Text>
                <View style={styles.levelBar}>
                  <View 
                    style={[
                      styles.levelProgress, 
                      { width: `${(player.level % 10) * 10}%` }
                    ]} 
                  />
                </View>
              </View>
            </View>
          </View>
          
          {/* Team Info */}
          {player.teams && (
            <View style={styles.teamInfo}>
              <Text style={styles.teamLabel}>Current Team</Text>
              <Text style={styles.teamName}>{player.teams.name}</Text>
            </View>
          )}
        </LinearGradient>

        {/* Action Buttons */}
        {/* <View style={styles.actionButtons}>
          <TouchableOpacity style={styles.actionButton} onPress={handleSendMessage}>
            <Ionicons name="chatbubble-outline" size={20} color="#4A90E2" />
            <Text style={styles.actionButtonText}>Message</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.actionButton} onPress={handleInviteToTeam}>
            <Ionicons name="people-outline" size={20} color="#4A90E2" />
            <Text style={styles.actionButtonText}>Invite to Team</Text>
          </TouchableOpacity>
        </View> */}

        {/* Bio Section */}
        {player.bio && (
          <View style={styles.bioSection}>
            <Text style={styles.sectionTitle}>About</Text>
            <Text style={styles.bioText}>{player.bio}</Text>
          </View>
        )}

        {/* Tabs */}
        <View style={styles.tabContainer}>
          <View style={styles.tabHeader}>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'stats' && styles.activeTab]}
              onPress={() => setActiveTab('stats')}
            >
              <Text style={[styles.tabText, activeTab === 'stats' && styles.activeTabText]}>
                Stats
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.tab, activeTab === 'analytics' && styles.activeTab]}
              onPress={() => setActiveTab('analytics')}
            >
              <Text style={[styles.tabText, activeTab === 'analytics' && styles.activeTabText]}>
                Analytics
              </Text>
              {!isPremium && <Ionicons name="lock-closed" size={12} color="#666" />}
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

          {activeTab === 'stats' && renderStatsTab()}
          {activeTab === 'analytics' && renderAnalyticsTab()}
          {activeTab === 'achievements' && renderAchievementsTab()}
          {activeTab === 'videos' && renderVideosTab()}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  errorText: {
    fontSize: 18,
    color: '#666',
    marginBottom: 20,
  },
  backButton: {
    backgroundColor: '#4A90E2',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  backButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  playerHeader: {
    padding: 20,
    margin: 16,
    borderRadius: 16,
  },
  playerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 16,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: '#FFF',
  },
  avatarPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFF',
  },
  premiumBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#FFF',
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playerDetails: {
    flex: 1,
  },
  playerName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF',
    marginBottom: 4,
  },
  playerUsername: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 8,
  },
  playerMeta: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  metaText: {
    color: '#FFF',
    fontSize: 14,
    marginLeft: 4,
  },
  levelContainer: {
    marginTop: 8,
  },
  levelText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  levelBar: {
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  levelProgress: {
    height: '100%',
    backgroundColor: '#FFF',
    borderRadius: 3,
  },
  teamInfo: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.3)',
    paddingTop: 16,
  },
  teamLabel: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    marginBottom: 4,
  },
  teamName: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '600',
  },
  actionButtons: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginTop: 16,
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  actionButtonText: {
    color: '#4A90E2',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  bioSection: {
    backgroundColor: '#FFF',
    margin: 16,
    padding: 16,
    borderRadius: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  bioText: {
    fontSize: 16,
    color: '#666',
    lineHeight: 24,
  },
  tabContainer: {
    backgroundColor: '#FFF',
    margin: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  tabHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 4,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#4A90E2',
  },
  tabText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  activeTabText: {
    color: '#4A90E2',
    fontWeight: '600',
  },
  tabContent: {
    padding: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    minWidth: (width - 80) / 2,
    backgroundColor: '#F8F9FA',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
  },
  detailedStats: {
    marginTop: 8,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  statRowLabel: {
    fontSize: 16,
    color: '#666',
  },
  statRowValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  premiumPrompt: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  premiumTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  premiumText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  upgradeButton: {
    backgroundColor: '#4A90E2',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  upgradeButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  noDataText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    paddingVertical: 20,
  },
  achievementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  achievementText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 12,
  },
  videosLoading: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  videoItem: {
    marginBottom: 20,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#F8F9FA',
  },
  videoInfo: {
    padding: 12,
  },
  videoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  videoDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
    lineHeight: 20,
  },
  videoStats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  videoStat: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  videoStatText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
  },
  videoDate: {
    fontSize: 12,
    color: '#999',
  },
  noVideosContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  videoGrid: {
    paddingBottom: 20,
  },
  videoRow: {
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  videoGridItem: {
    width: (width - 48) / 3,
    marginBottom: 12,
    marginHorizontal: 4,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#F8F9FA',
  },
  videoThumbnail: {
    position: 'relative',
    height: 80,
    backgroundColor: '#000',
  },
  thumbnailVideo: {
    width: '100%',
    height: '100%',
  },
  playOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  videoGridInfo: {
    padding: 8,
  },
  videoGridTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
    lineHeight: 18,
  },
  videoGridStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  videoGridStatText: {
    fontSize: 12,
    color: '#666',
  },
  videoGridDate: {
    fontSize: 12,
    color: '#999',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '90%',
    maxWidth: 400,
    backgroundColor: '#FFF',
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  closeButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 10,
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    flex: 1,
  },
  modalVideo: {
    width: '100%',
    height: 250,
    backgroundColor: '#000',
  },
  modalVideoInfo: {
    padding: 16,
  },
  modalVideoTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  modalVideoDescription: {
    fontSize: 16,
    color: '#666',
    lineHeight: 24,
    marginBottom: 16,
  },
  modalVideoStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  errorThumbnail: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  errorText: {
    fontSize: 10,
    color: '#FF6B6B',
    marginTop: 4,
    textAlign: 'center',
  },
});

export default PlayerDetailsScreen;