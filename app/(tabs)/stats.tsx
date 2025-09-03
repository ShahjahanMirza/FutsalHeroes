import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  StyleSheet,
  StatusBar,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { profileService } from '../../services/supabase';
import Header from '../../components/Header';
import PlayerCard from '../../components/PlayerCard';
import BadgeSystem from '../../components/BadgeSystem';
import { MatchStatsCard, ScoringStatsCard, TimeStatsCard } from '../../components/StatsCard';


export default function StatsScreen() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareType, setShareType] = useState('personal');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [personalStats, setPersonalStats] = useState({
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
    xpToNext: 100
  });

  const [userProfile, setUserProfile] = useState<any>(null);
  const [teamStats, setTeamStats] = useState<any[]>([]);
  const [achievements, setAchievements] = useState<any[]>([]);
  const [recentMatches, setRecentMatches] = useState<any[]>([]);

  useEffect(() => {
    if (user?.id) {
      fetchUserData();
    }
  }, [user]);

  const fetchUserData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch all user data in parallel
      const [profileData, statsData, teamsData, achievementsData, matchesData] = await Promise.all([
        profileService.getUserProfile(user!.id),
        profileService.getEnhancedUserStats(user!.id),
        profileService.getUserTeams(user!.id),
        profileService.getUserAchievements(user!.id),
        profileService.getUserRecentMatches(user!.id, 5)
      ]);

      setUserProfile(profileData);
      setPersonalStats(statsData);
      setTeamStats(teamsData);
      setAchievements(achievementsData);
      setRecentMatches(matchesData);
    } catch (err) {
      console.error('Error fetching user data:', err);
      setError('Failed to load statistics. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleShareStats = (type: string) => {
    setShareType(type);
    setShowShareModal(true);
  };

  const generateShareableImage = () => {
    // Generate shareable image logic
    setShowShareModal(false);
    // Show success message
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1e40af" />
      
      {/* Header */}
      <Header title="Statistics" showBackButton onBackPress={() => router.push('/leaderboard')} />

      {/* Loading State */}
      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.loadingText}>Loading your statistics...</Text>
        </View>
      )}

      {/* Error State */}
      {error && (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={48} color="#ef4444" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={fetchUserData} style={styles.retryButton}>
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Content */}
      {!loading && !error && (
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Tab Switcher */}
        <View style={styles.tabContainer}>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabScrollContent}
          >
            <View style={styles.tabSwitcher}>
              <TouchableOpacity
                onPress={() => setActiveTab('overview')}
                style={[styles.tab, activeTab === 'overview' && styles.activeTab]}
              >
                <Text style={[styles.tabText, activeTab === 'overview' && styles.activeTabText]}>
                  Overview
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setActiveTab('stats')}
                style={[styles.tab, activeTab === 'stats' && styles.activeTab]}
              >
                <Text style={[styles.tabText, activeTab === 'stats' && styles.activeTabText]}>
                  Stats
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setActiveTab('badges')}
                style={[styles.tab, activeTab === 'badges' && styles.activeTab]}
              >
                <Text style={[styles.tabText, activeTab === 'badges' && styles.activeTabText]}>
                  Badges
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setActiveTab('teams')}
                style={[styles.tab, activeTab === 'teams' && styles.activeTab]}
              >
                <Text style={[styles.tabText, activeTab === 'teams' && styles.activeTabText]}>
                  Teams
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <View>
            {/* Share Stats Button */}
            <View style={styles.shareButtonContainer}>
              <TouchableOpacity onPress={() => handleShareStats('personal')} style={styles.shareButton}>
                <LinearGradient
                  colors={['#a855f7', '#ec4899']}
                  style={styles.shareGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                >
                  <Ionicons name="share-outline" size={16} color="white" />
                  <Text style={styles.shareButtonText}>Share Stats</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>

            {/* Enhanced Player Card */}
            <PlayerCard
              playerName={userProfile?.full_name || userProfile?.username || user?.email?.split('@')[0] || 'Player'}
              level={personalStats.level}
              rank="Gold"
              xp={personalStats.xp}
              xpToNext={personalStats.xpToNext}
              onPress={() => setActiveTab('stats')}
            />

            {/* Quick Stats Overview */}
             <View style={styles.quickStatsContainer}>
               <Text style={styles.sectionTitle}>Quick Overview</Text>
               <View style={styles.statsGrid}>
                 <View style={styles.statCard}>
                   <View style={[styles.statIcon, { backgroundColor: '#dbeafe' }]}>
                     <Ionicons name="trophy" size={20} color="#2563eb" />
                   </View>
                   <Text style={styles.statValue}>{personalStats.wins}</Text>
                   <Text style={styles.statLabel}>Wins</Text>
                   <Text style={styles.statSubtext}>{personalStats.winRate}% win rate</Text>
                 </View>
                 <View style={styles.statCard}>
                   <View style={[styles.statIcon, { backgroundColor: '#dcfce7' }]}>
                     <Ionicons name="football" size={20} color="#059669" />
                   </View>
                   <Text style={styles.statValue}>{personalStats.goals}</Text>
                   <Text style={styles.statLabel}>Goals</Text>
                   <Text style={styles.statSubtext}>
                     {personalStats.matchesPlayed > 0 ? (personalStats.goals / personalStats.matchesPlayed).toFixed(1) : '0.0'} per match
                   </Text>
                 </View>
                 <View style={styles.statCard}>
                   <View style={[styles.statIcon, { backgroundColor: '#fed7aa' }]}>
                     <Ionicons name="hand-left" size={20} color="#ea580c" />
                   </View>
                   <Text style={styles.statValue}>{personalStats.assists}</Text>
                   <Text style={styles.statLabel}>Assists</Text>
                   <Text style={styles.statSubtext}>
                     {personalStats.matchesPlayed > 0 ? (personalStats.assists / personalStats.matchesPlayed).toFixed(1) : '0.0'} per match
                   </Text>
                 </View>
                 <View style={styles.statCard}>
                   <View style={[styles.statIcon, { backgroundColor: '#e9d5ff' }]}>
                     <Ionicons name="calendar" size={20} color="#9333ea" />
                   </View>
                   <Text style={styles.statValue}>{personalStats.matchesPlayed}</Text>
                   <Text style={styles.statLabel}>Matches</Text>
                   <Text style={styles.statSubtext}>{personalStats.losses} losses</Text>
                 </View>
               </View>
             </View>

            {/* Achievements */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Achievements</Text>
              <View style={styles.achievementsList}>
                {achievements.map((achievement) => (
                  <View 
                    key={achievement.id} 
                    style={[
                      styles.achievementCard,
                      achievement.earned && styles.earnedAchievement
                    ]}
                  >
                    <View style={styles.achievementContent}>
                      <View style={[
                        styles.achievementIcon,
                        achievement.earned ? styles.earnedIcon : styles.unearnedIcon
                      ]}>
                        <Ionicons 
                          name="trophy" 
                          size={20} 
                          color={achievement.earned ? "#ca8a04" : "#9ca3af"} 
                        />
                      </View>
                      <View style={styles.achievementText}>
                        <Text style={[
                          styles.achievementTitle,
                          !achievement.earned && styles.unearnedText
                        ]}>
                          {achievement.title}
                        </Text>
                        <Text style={[
                          styles.achievementDescription,
                          !achievement.earned && styles.unearnedText
                        ]}>
                          {achievement.description}
                        </Text>
                      </View>
                      {achievement.earned && (
                        <View style={styles.checkIcon}>
                          <Ionicons name="checkmark" size={16} color="white" />
                        </View>
                      )}
                    </View>
                  </View>
                ))}
              </View>
            </View>

            {/* Recent Matches */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Recent Matches</Text>
                <TouchableOpacity>
                  <Text style={styles.viewAllText}>View All</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.matchesList}>
                {recentMatches.map((match) => (
                  <View key={match.id} style={styles.matchCard}>
                    <View style={styles.matchHeader}>
                      <View style={styles.matchStatus}>
                        <View style={[
                          styles.resultDot,
                          match.result === 'win' ? styles.winDot :
                          match.result === 'loss' ? styles.lossDot : styles.drawDot
                        ]} />
                        <Text style={styles.matchDate}>{match.date}</Text>
                      </View>
                      <View style={[
                        styles.resultBadge,
                        match.result === 'win' ? styles.winBadge :
                        match.result === 'loss' ? styles.lossBadge : styles.drawBadge
                      ]}>
                        <Text style={[
                          styles.resultText,
                          match.result === 'win' ? styles.winText :
                          match.result === 'loss' ? styles.lossText : styles.drawText
                        ]}>
                          {match.result.toUpperCase()}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.matchDetails}>
                      <View style={styles.matchTeams}>
                        <Text style={styles.matchTeamsText}>
                          {match.homeTeam} vs {match.awayTeam}
                        </Text>
                        <Text style={styles.matchScore}>
                          {match.homeScore} - {match.awayScore}
                        </Text>
                      </View>
                      <View style={styles.playerStats}>
                        <Text style={styles.playerStatsText}>
                          {match.goals}G {match.assists}A
                        </Text>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          </View>
        )}

        {/* Enhanced Stats Tab */}
        {activeTab === 'stats' && (
          <View>
            {/* Match Statistics */}
            <MatchStatsCard
              matchesPlayed={personalStats.matchesPlayed}
              wins={personalStats.wins}
              losses={personalStats.losses}
              draws={personalStats.draws}
              winRate={personalStats.winRate}
              onPress={() => {}}
            />

            {/* Scoring Statistics */}
            <ScoringStatsCard
              goals={personalStats.goals}
              assists={personalStats.assists}
              saves={personalStats.saves}
              avgGoalsPerMatch={personalStats.matchesPlayed > 0 ? personalStats.goals / personalStats.matchesPlayed : 0}
              onPress={() => {}}
            />

            {/* Time Statistics */}
            <TimeStatsCard
              totalTimePlayed={personalStats.totalTimePlayed || personalStats.matchesPlayed * 45}
              avgTimePerMatch={personalStats.avgTimePerMatch || 45}
              longestMatch={personalStats.longestMatch || 90}
              onPress={() => {}}
            />

            {/* Recent Matches */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Recent Matches</Text>
                <TouchableOpacity>
                  <Text style={styles.viewAllText}>View All</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.matchesList}>
                {recentMatches.map((match) => (
                  <View key={match.id} style={styles.matchCard}>
                    <View style={styles.matchHeader}>
                      <View style={styles.matchStatus}>
                        <View style={[
                          styles.resultDot,
                          match.result === 'win' ? styles.winDot :
                          match.result === 'loss' ? styles.lossDot : styles.drawDot
                        ]} />
                        <Text style={styles.matchDate}>{match.date}</Text>
                      </View>
                      <View style={[
                        styles.resultBadge,
                        match.result === 'win' ? styles.winBadge :
                        match.result === 'loss' ? styles.lossBadge : styles.drawBadge
                      ]}>
                        <Text style={[
                          styles.resultText,
                          match.result === 'win' ? styles.winText :
                          match.result === 'loss' ? styles.lossText : styles.drawText
                        ]}>
                          {match.result.toUpperCase()}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.matchDetails}>
                      <View style={styles.matchTeams}>
                        <Text style={styles.matchTeamsText}>
                          {match.homeTeam} vs {match.awayTeam}
                        </Text>
                        <Text style={styles.matchScore}>
                          {match.homeScore} - {match.awayScore}
                        </Text>
                      </View>
                      <View style={styles.playerStats}>
                        <Text style={styles.playerStatsText}>
                          {match.goals}G {match.assists}A
                        </Text>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          </View>
        )}

        {/* Badges Tab */}
        {activeTab === 'badges' && (
          <View>
            <BadgeSystem 
              badges={achievements}
              onBadgePress={(badge) => {
                console.log('Badge pressed:', badge.name);
              }}
            />
          </View>
        )}

        {/* Teams Stats Tab */}
        {activeTab === 'teams' && (
          <View>
            {/* Share Team Stats Button */}
            <View style={styles.teamHeader}>
              <Text style={styles.teamTitle}>Team Performance</Text>
              <TouchableOpacity onPress={() => handleShareStats('teams')} style={styles.shareButton}>
                <LinearGradient
                  colors={['#a855f7', '#ec4899']}
                  style={styles.shareGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                >
                  <Ionicons name="share-outline" size={16} color="white" />
                  <Text style={styles.shareButtonText}>Share</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>

            <View style={styles.teamsList}>
              {teamStats.map((team) => (
                <View key={team.id} style={styles.teamCard}>
                  <View style={styles.teamCardHeader}>
                    <View>
                      <Text style={styles.teamName}>{team.name}</Text>
                      <Text style={styles.teamMatches}>{team.matches} matches played</Text>
                    </View>
                    <View style={styles.rankBadge}>
                      <Text style={styles.rankText}>Rank #{team.rank}</Text>
                    </View>
                  </View>
                  <View style={styles.teamStatsGrid}>
                    <View style={styles.teamStat}>
                      <Text style={styles.teamStatValue}>{team.wins}</Text>
                      <Text style={styles.teamStatLabel}>Wins</Text>
                    </View>
                    <View style={styles.teamStat}>
                      <Text style={[styles.teamStatValue, { color: '#dc2626' }]}>{team.losses}</Text>
                      <Text style={styles.teamStatLabel}>Losses</Text>
                    </View>
                    <View style={styles.teamStat}>
                      <Text style={[styles.teamStatValue, { color: '#2563eb' }]}>{team.goals}</Text>
                      <Text style={styles.teamStatLabel}>Goals</Text>
                    </View>
                    <View style={styles.teamStat}>
                      <Text style={[styles.teamStatValue, { color: '#9333ea' }]}>{team.winRate}%</Text>
                      <Text style={styles.teamStatLabel}>Win Rate</Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
      )}

      {/* Share Modal */}
      <Modal
        visible={showShareModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowShareModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.shareModal}>
            <View style={styles.shareModalHeader}>
              <Text style={styles.shareModalTitle}>Share Statistics</Text>
              <TouchableOpacity onPress={() => setShowShareModal(false)}>
                <Ionicons name="close" size={24} color="#6b7280" />
              </TouchableOpacity>
            </View>

            {/* Preview Card */}
            <LinearGradient
              colors={['#2563eb', '#059669']}
              style={styles.previewCard}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View style={styles.previewHeader}>
                <View style={styles.previewIcon}>
                  <Ionicons name="trophy" size={24} color="white" />
                </View>
                <Text style={styles.previewTitle}>
                  {shareType === 'personal' ? 'My Stats' : 'Lightning FC Stats'}
                </Text>
                <Text style={styles.previewSubtitle}>FutHeroes Player</Text>
              </View>
              <View style={styles.previewStats}>
                {shareType === 'personal' ? (
                  <>
                    <View style={styles.previewStat}>
                      <Text style={styles.previewStatValue}>{personalStats.wins}</Text>
                      <Text style={styles.previewStatLabel}>Wins</Text>
                    </View>
                    <View style={styles.previewStat}>
                      <Text style={styles.previewStatValue}>{personalStats.goals}</Text>
                      <Text style={styles.previewStatLabel}>Goals</Text>
                    </View>
                    <View style={styles.previewStat}>
                      <Text style={styles.previewStatValue}>{personalStats.assists}</Text>
                      <Text style={styles.previewStatLabel}>Assists</Text>
                    </View>
                  </>
                ) : (
                  <>
                    <View style={styles.previewStat}>
                      <Text style={styles.previewStatValue}>87%</Text>
                      <Text style={styles.previewStatLabel}>Win Rate</Text>
                    </View>
                    <View style={styles.previewStat}>
                      <Text style={styles.previewStatValue}>23</Text>
                      <Text style={styles.previewStatLabel}>Matches</Text>
                    </View>
                    <View style={styles.previewStat}>
                      <Text style={styles.previewStatValue}>65</Text>
                      <Text style={styles.previewStatLabel}>Goals</Text>
                    </View>
                  </>
                )}
              </View>
              <Text style={styles.previewFooter}>Generated by FutHeroes</Text>
            </LinearGradient>

            {/* Share Options */}
            <View style={styles.shareOptions}>
              <TouchableOpacity onPress={generateShareableImage} style={styles.generateButton}>
                <Ionicons name="image-outline" size={20} color="white" />
                <Text style={styles.generateButtonText}>Generate Image</Text>
              </TouchableOpacity>
              
              <View style={styles.socialButtons}>
                <TouchableOpacity style={[styles.socialButton, { backgroundColor: '#25d366' }]}>
                  <Ionicons name="logo-whatsapp" size={24} color="white" />
                  <Text style={styles.socialButtonText}>WhatsApp</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.socialButton, { backgroundColor: '#1da1f2' }]}>
                  <Ionicons name="logo-twitter" size={24} color="white" />
                  <Text style={styles.socialButtonText}>Twitter</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.socialButton, { backgroundColor: '#e4405f' }]}>
                  <Ionicons name="logo-instagram" size={24} color="white" />
                  <Text style={styles.socialButtonText}>Instagram</Text>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity onPress={() => setShowShareModal(false)} style={styles.cancelButton}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },

  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingBottom: 80,
  },
  tabContainer: {
    marginTop: 24,
    marginBottom: 24,
  },
  tabSwitcher: {
    backgroundColor: '#f3f4f6',
    borderRadius: 20,
    padding: 4,
    flexDirection: 'row',
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6b7280',
  },
  activeTabText: {
    color: '#2563eb',
  },
  shareButtonContainer: {
    alignItems: 'flex-end',
    marginBottom: 16,
  },
  shareButton: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  shareGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  shareButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 8,
  },
  levelCard: {
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
  },
  levelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  levelTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  levelSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  levelIcon: {
    width: 64,
    height: 64,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  xpContainer: {
    marginBottom: 8,
  },
  xpHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  xpLabel: {
    color: 'white',
    fontSize: 14,
  },
  xpText: {
    color: 'white',
    fontSize: 14,
  },
  xpBarContainer: {
    width: '100%',
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 4,
  },
  xpBar: {
    height: 8,
    backgroundColor: 'white',
    borderRadius: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  statCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    width: '48%',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
  },
  statLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  statSubtext: {
    fontSize: 12,
    fontWeight: '500',
    color: '#059669',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  viewAllText: {
    color: '#2563eb',
    fontSize: 14,
    fontWeight: '500',
  },
  achievementsList: {
    gap: 12,
  },
  achievementCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#f3f4f6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  earnedAchievement: {
    borderColor: '#fef3c7',
  },
  achievementContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  achievementIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  earnedIcon: {
    backgroundColor: '#fef3c7',
  },
  unearnedIcon: {
    backgroundColor: '#f3f4f6',
  },
  achievementText: {
    flex: 1,
  },
  achievementTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
  },
  achievementDescription: {
    fontSize: 14,
    color: '#6b7280',
  },
  unearnedText: {
    color: '#9ca3af',
  },
  checkIcon: {
    width: 24,
    height: 24,
    backgroundColor: '#10b981',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchesList: {
    gap: 12,
  },
  matchCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#f3f4f6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  matchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  matchStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  resultDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  winDot: {
    backgroundColor: '#10b981',
  },
  lossDot: {
    backgroundColor: '#ef4444',
  },
  drawDot: {
    backgroundColor: '#f59e0b',
  },
  matchDate: {
    fontSize: 14,
    color: '#6b7280',
  },
  resultBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
  },
  winBadge: {
    backgroundColor: '#dcfce7',
  },
  lossBadge: {
    backgroundColor: '#fee2e2',
  },
  drawBadge: {
    backgroundColor: '#fef3c7',
  },
  resultText: {
    fontSize: 12,
    fontWeight: '500',
  },
  winText: {
    color: '#166534',
  },
  lossText: {
    color: '#991b1b',
  },
  drawText: {
    color: '#92400e',
  },
  matchDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  matchTeams: {
    flex: 1,
  },
  matchTeamsText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
  },
  matchScore: {
    fontSize: 14,
    color: '#6b7280',
  },
  playerStats: {
    alignItems: 'flex-end',
  },
  playerStatsText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
  },
  teamHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  teamTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  teamsList: {
    gap: 16,
  },
  teamCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#f3f4f6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  teamCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  teamName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  teamMatches: {
    fontSize: 14,
    color: '#6b7280',
  },
  rankBadge: {
    backgroundColor: '#dbeafe',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
  },
  rankText: {
    color: '#1d4ed8',
    fontSize: 12,
    fontWeight: '500',
  },
  teamStatsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  teamStat: {
    alignItems: 'center',
  },
  teamStatValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#10b981',
  },
  teamStatLabel: {
    fontSize: 12,
    color: '#6b7280',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  shareModal: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  shareModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  shareModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  previewCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  previewHeader: {
    alignItems: 'center',
    marginBottom: 12,
  },
  previewIcon: {
    width: 48,
    height: 48,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  previewTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  previewSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  previewStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 12,
  },
  previewStat: {
    alignItems: 'center',
  },
  previewStatValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  previewStatLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  previewFooter: {
    textAlign: 'center',
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
  },
  shareOptions: {
    marginBottom: 16,
  },
  generateButton: {
    backgroundColor: '#2563eb',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 16,
    marginBottom: 12,
  },
  generateButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
  socialButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  socialButton: {
    flex: 1,
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    marginHorizontal: 4,
  },
  socialButtonText: {
    color: 'white',
    fontSize: 12,
    marginTop: 4,
  },
  cancelButton: {
    backgroundColor: '#f3f4f6',
    padding: 12,
    borderRadius: 16,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#374151',
    fontSize: 16,
    fontWeight: '500',
  },
  tabScrollContent: {},
  quickStatsContainer: {},
});