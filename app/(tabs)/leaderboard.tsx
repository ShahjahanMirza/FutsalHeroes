import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
  Alert,
  Image,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { leaderboardService, profileService, authService, Player, Team } from '../../services/supabase';
import Header from '../../components/Header';
// import { AdBanner } from '../../components/AdBanner';

export default function LeaderboardPage() {
  const [activeTab, setActiveTab] = useState('teams');
  const [sortBy, setSortBy] = useState<'level' | 'win_rate' | 'matches' | 'goals' | 'assists' | 'clean_sheets' | 'skill_level' | 'age_group' | 'city'>('level');
  const [showFilters, setShowFilters] = useState(false);
  const [isPremium, setIsPremium] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRegion, setSelectedRegion] = useState<string>('All');
  const [selectedSkillLevel, setSelectedSkillLevel] = useState<string>('All');
  const [selectedActivity, setSelectedActivity] = useState<string>('All');
  const [selectedAgeGroup, setSelectedAgeGroup] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const user = await authService.getCurrentUser();
      setCurrentUser(user);
      
      if (user) {
        const profile = await profileService.getUserProfile(user.id);
        setIsPremium(profile?.is_premium || false);
      }

      const [teamsData, playersData] = await Promise.all([
        leaderboardService.getTopTeams(),
        leaderboardService.getTopPlayers()
      ]);
      
      setTeams(teamsData || []);
      setPlayers(playersData || []);
    } catch (error) {
      console.error('Error loading leaderboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePlayerClick = (player: any) => {
    // Check if the clicked player is premium
    const isPlayerPremium = player.is_premium || player.profiles?.is_premium || false;
    if (!isPlayerPremium) {
      Alert.alert(
        'Premium Feature',
        'This player profile is only accessible for premium players.',
        [{ text: 'OK' }]
      );
      return;
    }
    router.push(`/player-details?playerId=${player.id}`);
  };

  const getRankStyle = (rank: number) => {
    if (rank === 1) return { backgroundColor: '#FFD700', color: '#B45309' };
    if (rank === 2) return { backgroundColor: '#C0C0C0', color: '#374151' };
    if (rank === 3) return { backgroundColor: '#CD7F32', color: '#FFFFFF' };
    return { backgroundColor: '#F3F4F6', color: '#6B7280' };
  };

  const getTeamAvatar = (team: Team) => {
    if (team.avatar_url) {
      return <Image source={{ uri: team.avatar_url }} style={styles.avatarImage} />;
    }
    return (
      <View style={styles.defaultAvatar}>
        <Text style={styles.avatarText}>{team.name.charAt(0).toUpperCase()}</Text>
      </View>
    );
  };

  const getPlayerAvatar = (player: Player) => {
    if (player.avatar_url) {
      return <Image source={{ uri: player.avatar_url }} style={styles.avatarImage} />;
    }
    return (
      <View style={styles.defaultAvatar}>
        <Text style={styles.avatarText}>{player.name.charAt(0).toUpperCase()}</Text>
      </View>
    );
  };

  const renderTeamAvatar = (team: Team) => {
    return (
      <View style={styles.teamAvatar}>
        {getTeamAvatar(team)}
      </View>
    );
  };

  const renderPlayerAvatar = (player: Player) => {
    return getPlayerAvatar(player);
  };

  const getFilteredTeams = () => {
    return teams.filter(team => 
      team.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  };

  const getFilteredPlayers = () => {
    return players.filter(player => 
      player.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1e40af" />
      <Header />
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.welcomeSection}>
          <Text style={styles.title}>Leaderboard</Text>
          <Text style={styles.subtitle}>Top teams and players in your region</Text>
        </View>
        
        <View style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <Ionicons name="search" size={20} color="#9CA3AF" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder={`Search ${activeTab}...`}
              placeholderTextColor="#9CA3AF"
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearButton}>
                <Ionicons name="close-circle" size={20} color="#9CA3AF" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {!isPremium && (
          <View style={styles.premiumCard}>
            <View style={styles.premiumCardHeader}>
              <View style={styles.premiumIcon}>
                <Ionicons name="diamond" size={24} color="#FFFFFF" />
              </View>
              <View style={styles.premiumBadge}>
                <Text style={styles.premiumBadgeText}>PREMIUM</Text>
              </View>
            </View>
            <Text style={styles.premiumTitle}>Unlock Full Access</Text>
            <Text style={styles.premiumSubtitle}>Get detailed player stats, team analytics, and exclusive features</Text>
            <View style={styles.premiumFeatures}>
              <View style={styles.premiumFeature}>
                <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                <Text style={styles.premiumFeatureText}>Detailed player profiles</Text>
              </View>
              <View style={styles.premiumFeature}>
                <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                <Text style={styles.premiumFeatureText}>Advanced team analytics</Text>
              </View>
              <View style={styles.premiumFeature}>
                <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                <Text style={styles.premiumFeatureText}>Exclusive tournaments</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.premiumUpgradeButton}
              onPress={() => router.push('/payment')}
            >
              <Text style={styles.premiumUpgradeText}>Upgrade Now</Text>
              <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'teams' && styles.activeTab]}
            onPress={() => setActiveTab('teams')}
          >
            <Text style={[styles.tabText, activeTab === 'teams' && styles.activeTabText]}>
              Teams
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'players' && styles.activeTab]}
            onPress={() => setActiveTab('players')}
          >
            <Text style={[styles.tabText, activeTab === 'players' && styles.activeTabText]}>
              Players
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'teams' && (
          <View style={styles.leaderboardSection}>
            <Text style={styles.sectionTitle}>Team Rankings</Text>
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#3B82F6" />
                <Text style={styles.loadingText}>Loading teams...</Text>
              </View>
            ) : teams.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="people-outline" size={48} color="#9CA3AF" />
                <Text style={styles.emptyText}>No teams found</Text>
                <Text style={styles.emptySubtext}>Be the first to create a team!</Text>
              </View>
            ) : (
              <View>
                {getFilteredTeams().map((team, index) => (
                  team && team.id ? (
                    <TouchableOpacity
                      key={team.id}
                      style={styles.leaderboardItem}
                      onPress={() => router.push(`/team-details?teamId=${team.id}`)}
                    >
                      <View style={[styles.rankBadge, getRankStyle(index + 1)]}>
                        <Text style={[styles.rankText, { color: getRankStyle(index + 1).color }]}>{index + 1}</Text>
                      </View>
                      {renderTeamAvatar(team)}
                      <View style={styles.itemContent}>
                        <View style={styles.itemHeader}>
                          <Text style={styles.itemName}>{team.name}</Text>
                          <View style={[styles.levelBadge, { backgroundColor: '#DBEAFE' }]}>
                            <Text style={[styles.levelText, { color: '#2563EB' }]}>Level {team.level || 1}</Text>
                          </View>
                        </View>
                        <Text style={styles.itemSubtitle}>{team.city} • {team.members_count || 0} members</Text>
                        <View style={styles.statsRow}>
                          <Text style={styles.winRate}>{Math.round((team.win_rate || 0) * 100)}% wins</Text>
                          <Text style={styles.matches}>{team.matches_played || 0} matches</Text>
                        </View>
                      </View>
                      <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                    </TouchableOpacity>
                  ) : null
                ))}
              </View>
            )}
          </View>
        )}

        {activeTab === 'players' && (
          <View style={styles.leaderboardSection}>
            <Text style={styles.sectionTitle}>Player Rankings</Text>
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#3B82F6" />
                <Text style={styles.loadingText}>Loading players...</Text>
              </View>
            ) : players.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="person-outline" size={48} color="#9CA3AF" />
                <Text style={styles.emptyText}>No players found</Text>
                <Text style={styles.emptySubtext}>Be the first to join the game!</Text>
              </View>
            ) : (
              <View>
                {getFilteredPlayers().map((player, index) => (
                  player && player.id ? (
                    <TouchableOpacity
                      key={player.id}
                      style={styles.leaderboardItem}
                      onPress={() => handlePlayerClick(player)}
                    >
                      <View style={[styles.rankBadge, getRankStyle(index + 1)]}>
                        <Text style={[styles.rankText, { color: getRankStyle(index + 1).color }]}>{index + 1}</Text>
                      </View>
                      <View style={styles.playerAvatar}>{renderPlayerAvatar(player)}</View>
                      <View style={styles.itemContent}>
                        <View style={styles.itemHeader}>
                          <Text style={styles.itemName}>{player.name}</Text>
                          <View style={[styles.levelBadge, { backgroundColor: '#F3E8FF' }]}>
                            <Text style={[styles.levelText, { color: '#7C3AED' }]}>Level {player.level || Math.floor((player.win_rate || 0) * 100) || 1}</Text>
                          </View>
                        </View>
                        <Text style={styles.itemSubtitle}>{player.team_name || 'No Team'} • {player.position}</Text>
                        <View style={styles.statsRow}>
                          <Text style={styles.winRate}>{Math.round((player.win_rate || 0) * 100)}% wins</Text>
                          <Text style={styles.goals}>{player.goals || 0}G</Text>
                          <Text style={styles.assists}>{player.assists || 0}A</Text>
                        </View>
                      </View>
                      <Ionicons name={player.profiles?.is_premium ? "chevron-forward" : "lock-closed"} size={20} color="#9CA3AF" />
                    </TouchableOpacity>
                  ) : null
                ))}
              </View>
            )}
          </View>
        )}
        
        {/* Banner Ad for non-premium users */}
        {/* {!isPremium && <AdBanner />} */}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  welcomeSection: {
    marginTop: 24,
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
  },
  searchContainer: {
    marginBottom: 16,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#111827',
  },
  clearButton: {
    marginLeft: 8,
  },
  premiumCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 2,
    borderColor: '#F59E0B',
  },
  premiumCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  premiumIcon: {
    width: 48,
    height: 48,
    backgroundColor: '#F59E0B',
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  premiumBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  premiumBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#D97706',
  },
  premiumTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  premiumSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 16,
    lineHeight: 24,
  },
  premiumFeatures: {
    marginBottom: 20,
  },
  premiumFeature: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  premiumFeatureText: {
    fontSize: 14,
    color: '#374151',
    marginLeft: 8,
    fontWeight: '500',
  },
  premiumUpgradeButton: {
    backgroundColor: '#F59E0B',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
  },
  premiumUpgradeText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginRight: 8,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 25,
    padding: 4,
    marginBottom: 24,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  activeTabText: {
    color: '#3B82F6',
  },
  leaderboardSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  leaderboardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  rankBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  rankText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  teamAvatar: {
    width: 56,
    height: 56,
    backgroundColor: '#3B82F6',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  playerAvatar: {
    width: 56,
    height: 56,
    backgroundColor: '#8B5CF6',
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
  },
  defaultAvatar: {
    width: '100%',
    height: '100%',
    backgroundColor: '#6B7280',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemContent: {
    flex: 1,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
    marginRight: 8,
  },
  levelBadge: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  levelText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2563EB',
  },
  itemSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  winRate: {
    fontSize: 12,
    color: '#059669',
    fontWeight: '500',
  },
  matches: {
    fontSize: 12,
    color: '#6B7280',
  },
  goals: {
    fontSize: 12,
    color: '#2563EB',
  },
  assists: {
    fontSize: 12,
    color: '#EA580C',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 12,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
});