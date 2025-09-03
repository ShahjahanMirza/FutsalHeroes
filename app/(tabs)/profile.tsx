import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Switch,
  Alert,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import Header from '../../components/Header';
// import { AdBanner } from '../../components/AdBanner';
import { authService, profileService, supabase } from '../../services/supabase';
import { useAuth } from '../../contexts/AuthContext';

export default function ProfileScreen() {
  const { user: authUser, signOut } = useAuth();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);

  const [settings, setSettings] = useState([
    { id: 1, title: "Notification Settings", icon: "notifications-outline", hasToggle: false, route: "/notification-preferences" },
    { id: 2, title: "Dark Mode", icon: "moon-outline", hasToggle: true, enabled: false },
    { id: 3, title: "Language", icon: "globe-outline", value: "English", hasToggle: false },
    { id: 4, title: "Privacy", icon: "shield-outline", hasToggle: false },
    { id: 5, title: "Help & Support", icon: "help-circle-outline", hasToggle: false },
    { id: 6, title: "About", icon: "information-circle-outline", hasToggle: false }
  ]);

  useEffect(() => {
    loadUserData();
  }, [authUser]);

  const loadUserData = async () => {
    try {
      setLoading(true);
      if (authUser) {
        // Get comprehensive profile data
        const comprehensiveData = await profileService.getComprehensiveProfile(authUser.id);
        
        if (comprehensiveData) {
          const { profile, playerData, teamMembership, recentActivities, stats } = comprehensiveData;
          
          // Set user data with comprehensive information
          setUser({
            // Basic Information
            name: profile.full_name || 'User',
            username: playerData?.username || `@${profile.full_name?.toLowerCase().replace(/\s+/g, '_') || 'user'}`,
            email: authUser.email || 'No email',
            phone: profile.phone || 'Not provided',
            bio: stats?.bio || 'No bio available',
            
            // Location Information
            location: stats?.city && stats?.country 
              ? `${stats.city}, ${stats.country}` 
              : stats?.city || stats?.country || 'Not specified',
            city: stats?.city || 'Not specified',
            country: stats?.country || 'Not specified',
            
            // Date Information
            joinDate: new Date(profile.created_at).toLocaleDateString('en-US', { 
              year: 'numeric', 
              month: 'long' 
            }),
            
            // Player Statistics
            level: stats?.level || 1,
            totalMatches: stats?.totalMatches || 0,
            totalGoals: stats?.totalGoals || 0,
            totalAssists: stats?.totalAssists || 0,
            totalSaves: stats?.totalSaves || 0,
            wins: stats?.wins || 0,
            losses: stats?.losses || 0,
            draws: stats?.draws || 0,
            winRate: stats?.winRate || 0,
            currentRating: stats?.currentRating || 0,
            seasonGoals: stats?.seasonGoals || 0,
            seasonAssists: stats?.seasonAssists || 0,
            
            // Position and Role
            favoritePosition: stats?.position || 'Not specified',
            position: stats?.position || 'Not specified',
            
            // Team Information
            currentTeam: teamMembership?.teams?.name || 'No team',
            teamRole: teamMembership?.role || 'Member',
            teamJoinDate: teamMembership?.joined_at 
              ? new Date(teamMembership.joined_at).toLocaleDateString('en-US', { 
                  year: 'numeric', 
                  month: 'long' 
                })
              : null,
            teamLevel: teamMembership?.teams?.level || 0,
            teamWinRate: teamMembership?.teams?.win_rate || 0,
            teamLocation: teamMembership?.teams?.location || 'Unknown',
            
            // Premium Status
            isPremium: profile.is_premium || false,
            
            // Avatar
            avatar_url: profile.avatar_url || playerData?.avatar_url,
            avatar_base64: profile.avatar_base64,
            
            // Flags
            hasPlayerProfile: !!playerData,
            hasTeam: !!teamMembership?.teams
          });

          // Set recent activities
          setRecentActivity(recentActivities || []);
        } else {
          // Fallback to basic profile if comprehensive data fails
          const profile = await profileService.getUserProfile(authUser.id);
          if (profile) {
            setUser({
              name: profile.full_name || 'User',
              username: `@${profile.full_name?.toLowerCase().replace(/\s+/g, '_') || 'user'}`,
              email: authUser.email || 'No email',
              phone: 'Not provided',
              location: 'Not specified',
              joinDate: new Date(profile.created_at).toLocaleDateString('en-US', { 
                year: 'numeric', 
                month: 'long' 
              }),
              level: 1,
              totalMatches: 0,
              totalGoals: 0,
              favoritePosition: 'Not specified',
              isPremium: profile.is_premium || false,
              avatar_url: profile.avatar_url,
              avatar_base64: profile.avatar_base64,
              hasPlayerProfile: false
            });
          }
        }
      }
    } catch (error) {
      console.error('Error loading user data:', error);
      Alert.alert('Error', 'Failed to load user data');
    } finally {
      setLoading(false);
    }
  };

  const toggleSetting = (id: number) => {
    setSettings(prev => prev.map(setting => 
      setting.id === id ? { ...setting, enabled: !setting.enabled } : setting
    ));
  };

  const handleSettingPress = (setting: any) => {
    if (setting.hasToggle) {
      toggleSetting(setting.id);
    } else if (setting.route) {
      router.push(setting.route);
    } else {
      console.log('Navigate to', setting.title);
    }
  };

  const handleSignOut = () => {
    Alert.alert(
      "Sign Out",
      "Are you sure you want to sign out?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Sign Out", style: "destructive", onPress: async () => {
          try {
            const result = await signOut();
            if (result.success) {
              router.replace('/auth/login');
            }
            // Error handling is now done in the AuthContext
          } catch (error) {
            console.error('Error signing out:', error);
            Alert.alert('Error', 'An unexpected error occurred');
          }
        }}
      ]
    );
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'goal':
        return 'football-outline';
      case 'team':
        return 'people-outline';
      case 'achievement':
        return 'trophy-outline';
      case 'match':
        return 'play-circle-outline';
      default:
        return 'ellipse-outline';
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case 'goal':
        return { bg: '#dcfce7', icon: '#059669' };
      case 'team':
        return { bg: '#dbeafe', icon: '#2563eb' };
      case 'achievement':
        return { bg: '#fef3c7', icon: '#d97706' };
      case 'match':
        return { bg: '#e9d5ff', icon: '#9333ea' };
      default:
        return { bg: '#f3f4f6', icon: '#6b7280' };
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#1e40af" />
        <Header title="Profile" showBackButton onBackPress={() => router.push('/leaderboard')} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.loadingText}>Loading profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#1e40af" />
        <Header title="Profile" showBackButton onBackPress={() => router.push('/leaderboard')} />
        <View style={styles.loadingContainer}>
          <Text style={styles.errorText}>Failed to load profile</Text>
          <TouchableOpacity onPress={loadUserData} style={styles.retryButton}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1e40af" />
      
      {/* Header */}
      <Header title="Profile" showBackButton onBackPress={() => router.push('/leaderboard')} />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <LinearGradient
            colors={['#2563eb', '#059669']}
            style={styles.avatar}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={styles.avatarText}>
              {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </Text>
          </LinearGradient>
          <Text style={styles.userName}>{user.name}</Text>
          <Text style={styles.userHandle}>{user.username}</Text>
          
          <View style={styles.userInfo}>
            <View style={styles.infoItem}>
              <Ionicons name="location-outline" size={16} color="#6b7280" />
              <Text style={styles.infoText}>{user.location}</Text>
            </View>
            <View style={styles.infoItem}>
              <Ionicons name="calendar-outline" size={16} color="#6b7280" />
              <Text style={styles.infoText}>Joined {user.joinDate}</Text>
            </View>
          </View>

          {/* Quick Stats */}
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: '#2563eb' }]}>{user.level}</Text>
              <Text style={styles.statLabel}>Level</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: '#059669' }]}>{user.totalGoals}</Text>
              <Text style={styles.statLabel}>Goals</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: '#9333ea' }]}>{user.totalMatches}</Text>
              <Text style={styles.statLabel}>Matches</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: '#d97706' }]}>{user.totalAssists || 0}</Text>
              <Text style={styles.statLabel}>Assists</Text>
            </View>
          </View>
        </View>

        {/* Performance Stats */}
        {user.hasPlayerProfile && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Performance</Text>
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: '#059669' }]}>{user.wins || 0}</Text>
                <Text style={styles.statLabel}>Wins</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: '#6b7280' }]}>{user.draws || 0}</Text>
                <Text style={styles.statLabel}>Draws</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: '#ef4444' }]}>{user.losses || 0}</Text>
                <Text style={styles.statLabel}>Losses</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: '#2563eb' }]}>{user.winRate ? `${user.winRate}%` : '0%'}</Text>
                <Text style={styles.statLabel}>Win Rate</Text>
              </View>
            </View>
          </View>
        )}

        {/* Team Information */}
        {user.hasTeam && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Team Information</Text>
            <View style={styles.infoList}>
              <View style={styles.infoRow}>
                <View style={styles.infoIcon}>
                  <Ionicons name="people-outline" size={20} color="#6b7280" />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoTitle}>Current Team</Text>
                  <Text style={styles.infoSubtitle}>{user.currentTeam}</Text>
                </View>
              </View>
              <View style={styles.infoRow}>
                <View style={styles.infoIcon}>
                  <Ionicons name="star-outline" size={20} color="#6b7280" />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoTitle}>Role</Text>
                  <Text style={styles.infoSubtitle}>{user.teamRole}</Text>
                </View>
              </View>
              {user.teamJoinDate && (
                <View style={styles.infoRow}>
                  <View style={styles.infoIcon}>
                    <Ionicons name="calendar-outline" size={20} color="#6b7280" />
                  </View>
                  <View style={styles.infoContent}>
                    <Text style={styles.infoTitle}>Joined Team</Text>
                    <Text style={styles.infoSubtitle}>{user.teamJoinDate}</Text>
                  </View>
                </View>
              )}
              <View style={styles.infoRow}>
                <View style={styles.infoIcon}>
                  <Ionicons name="location-outline" size={20} color="#6b7280" />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoTitle}>Team Location</Text>
                  <Text style={styles.infoSubtitle}>{user.teamLocation}</Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Personal Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Personal Information</Text>
          <View style={styles.infoList}>
            {user.bio && user.bio !== 'No bio available' && (
              <View style={styles.infoRow}>
                <View style={styles.infoIcon}>
                  <Ionicons name="document-text-outline" size={20} color="#6b7280" />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoTitle}>Bio</Text>
                  <Text style={styles.infoSubtitle}>{user.bio}</Text>
                </View>
              </View>
            )}
            <View style={styles.infoRow}>
              <View style={styles.infoIcon}>
                <Ionicons name="mail-outline" size={20} color="#6b7280" />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoTitle}>Email</Text>
                <Text style={styles.infoSubtitle}>{user.email}</Text>
              </View>
            </View>
            <View style={styles.infoRow}>
              <View style={styles.infoIcon}>
                <Ionicons name="call-outline" size={20} color="#6b7280" />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoTitle}>Phone</Text>
                <Text style={styles.infoSubtitle}>{user.phone}</Text>
              </View>
            </View>
            <View style={styles.infoRow}>
              <View style={styles.infoIcon}>
                <Ionicons name="location-outline" size={20} color="#6b7280" />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoTitle}>Location</Text>
                <Text style={styles.infoSubtitle}>{user.location}</Text>
              </View>
            </View>
            {user.hasPlayerProfile && (
              <>
                <View style={styles.infoRow}>
                  <View style={styles.infoIcon}>
                    <Ionicons name="football-outline" size={20} color="#6b7280" />
                  </View>
                  <View style={styles.infoContent}>
                    <Text style={styles.infoTitle}>Position</Text>
                    <Text style={styles.infoSubtitle}>{user.favoritePosition}</Text>
                  </View>
                </View>
                {user.currentRating > 0 && (
                  <View style={styles.infoRow}>
                    <View style={styles.infoIcon}>
                      <Ionicons name="trophy-outline" size={20} color="#6b7280" />
                    </View>
                    <View style={styles.infoContent}>
                      <Text style={styles.infoTitle}>Current Rating</Text>
                      <Text style={styles.infoSubtitle}>{user.currentRating}</Text>
                    </View>
                  </View>
                )}
              </>
            )}
            <View style={styles.infoRow}>
              <View style={styles.infoIcon}>
                <Ionicons name="calendar-outline" size={20} color="#6b7280" />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoTitle}>Member Since</Text>
                <Text style={styles.infoSubtitle}>{user.joinDate}</Text>
              </View>
            </View>
            {user.isPremium && (
              <View style={styles.infoRow}>
                <View style={styles.infoIcon}>
                  <Ionicons name="diamond-outline" size={20} color="#f59e0b" />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoTitle}>Premium Member</Text>
                  <Text style={[styles.infoSubtitle, { color: '#f59e0b' }]}>Active</Text>
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Recent Activity */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          <View style={styles.activityList}>
            {recentActivity.map((activity) => {
              const colors = getActivityColor(activity.type);
              return (
                <View key={activity.id} style={styles.activityItem}>
                  <View style={[styles.activityIcon, { backgroundColor: colors.bg }]}>
                    <Ionicons name={getActivityIcon(activity.type) as any} size={20} color={colors.icon} />
                  </View>
                  <View style={styles.activityContent}>
                    <Text style={styles.activityDescription}>{activity.description}</Text>
                    <Text style={styles.activityTime}>{activity.time}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Settings</Text>
          <View style={styles.settingsList}>
            {settings.map((setting) => (
              <TouchableOpacity 
                key={setting.id} 
                style={styles.settingItem}
                onPress={() => handleSettingPress(setting)}
              >
                <View style={styles.settingLeft}>
                  <View style={styles.settingIcon}>
                    <Ionicons name={setting.icon as any} size={20} color="#6b7280" />
                  </View>
                  <View style={styles.settingContent}>
                    <Text style={styles.settingTitle}>{setting.title}</Text>
                    {setting.value && (
                      <Text style={styles.settingValue}>{setting.value}</Text>
                    )}
                  </View>
                </View>
                <View style={styles.settingRight}>
                  {setting.hasToggle ? (
                    <Switch
                      value={setting.enabled}
                      onValueChange={() => toggleSetting(setting.id)}
                      trackColor={{ false: '#d1d5db', true: '#3b82f6' }}
                      thumbColor={setting.enabled ? '#ffffff' : '#ffffff'}
                    />
                  ) : (
                    <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Sign Out Button */}
        <View style={styles.signOutContainer}>
          <TouchableOpacity onPress={handleSignOut} style={styles.signOutButton}>
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
        
        {/* Banner Ad for non-premium users */}
        {/* <AdBanner /> */}
      </ScrollView>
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
  profileHeader: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  avatarText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: 'white',
  },
  userName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  userHandle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#2563eb',
    marginBottom: 16,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#6b7280',
    marginLeft: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginTop: 16,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  section: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  infoList: {
    gap: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoIcon: {
    width: 32,
    height: 32,
    backgroundColor: '#f3f4f6',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
  },
  infoSubtitle: {
    fontSize: 14,
    color: '#6b7280',
  },
  activityList: {
    gap: 12,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  activityIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  activityContent: {
    flex: 1,
  },
  activityDescription: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
  },
  activityTime: {
    fontSize: 12,
    color: '#6b7280',
  },
  settingsList: {
    gap: 4,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIcon: {
    width: 32,
    height: 32,
    backgroundColor: '#f3f4f6',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  settingContent: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
  },
  settingValue: {
    fontSize: 14,
    color: '#6b7280',
  },
  settingRight: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  signOutContainer: {
    marginBottom: 24,
  },
  signOutButton: {
    backgroundColor: '#ef4444',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  signOutText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6b7280',
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});