import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  Alert,
  Modal,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase, authService } from '../services/supabase';
import TeamActivity from './TeamActivity';
import TeamRoster from './TeamRoster';

interface TeamMember {
  id: string;
  user_id: string;
  role: string;
  joined_at: string;
  profiles: {
    id: string;
    username: string;
    avatar_url?: string;
    full_name?: string;
  };
}

interface TeamStats {
  total_matches: number;
  wins: number;
  losses: number;
  draws: number;
  goals_scored: number;
  goals_conceded: number;
  win_rate: number;
  recent_matches: any[];
}

interface TeamManagementProps {
  visible: boolean;
  onClose: () => void;
  team: any;
  onTeamUpdated: () => void;
}

export default function TeamManagement({ visible, onClose, team, onTeamUpdated }: TeamManagementProps) {
  const teamId = team?.id;
  const teamName = team?.name;
  const userRole = team?.userRole || team?.user_role;
  const [activeTab, setActiveTab] = useState<'members' | 'stats' | 'settings' | 'activity' | 'roster'>('members');
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [stats, setStats] = useState<TeamStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [teamSettings, setTeamSettings] = useState({
    isPrivate: false,
    allowAutoJoin: true,
    requireApproval: false,
    maxMembers: 20,
  });

  useEffect(() => {
    if (visible && teamId) {
      initializeData();
    }
  }, [visible, teamId]);

  const initializeData = async () => {
    try {
      const user = await authService.getCurrentUser();
      if (user) {
        setCurrentUserId(user.id);
        await Promise.all([
          fetchTeamMembers(),
          fetchTeamStats(),
          fetchTeamSettings(),
        ]);
      }
    } catch (error) {
      console.error('Error initializing team management:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTeamMembers = async () => {
    try {
      const { data, error } = await supabase
        .from('team_members')
        .select(`
          *,
          profiles (
            id,
            username,
            avatar_url,
            full_name
          )
        `)
        .eq('team_id', teamId)
        .order('joined_at', { ascending: true });

      if (error) throw error;
      setMembers(data || []);
    } catch (error) {
      console.error('Error fetching team members:', error);
    }
  };

  const fetchTeamStats = async () => {
    try {
      // Fetch team statistics from matches table
      const { data: matches, error } = await supabase
        .from('matches')
        .select('*')
        .or(`team1_id.eq.${teamId},team2_id.eq.${teamId}`);

      if (error) throw error;

      // Calculate stats
      let wins = 0, losses = 0, draws = 0, goalsScored = 0, goalsConceded = 0;
      
      matches?.forEach(match => {
        if (match.status === 'completed') {
          const isTeam1 = match.team1_id === teamId;
          const teamScore = isTeam1 ? match.team1_score : match.team2_score;
          const opponentScore = isTeam1 ? match.team2_score : match.team1_score;
          
          goalsScored += teamScore;
          goalsConceded += opponentScore;
          
          if (teamScore > opponentScore) wins++;
          else if (teamScore < opponentScore) losses++;
          else draws++;
        }
      });

      const totalMatches = wins + losses + draws;
      const winRate = totalMatches > 0 ? (wins / totalMatches) * 100 : 0;

      setStats({
        total_matches: totalMatches,
        wins,
        losses,
        draws,
        goals_scored: goalsScored,
        goals_conceded: goalsConceded,
        win_rate: winRate,
        recent_matches: matches?.slice(-5) || [],
      });
    } catch (error) {
      console.error('Error fetching team stats:', error);
    }
  };

  const fetchTeamSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('teams')
        .select('settings')
        .eq('id', teamId)
        .single();

      if (error) throw error;
      if (data?.settings) {
        setTeamSettings({ ...teamSettings, ...data.settings });
      }
    } catch (error) {
      console.error('Error fetching team settings:', error);
    }
  };

  const handleRemoveMember = async (memberId: string, memberName: string) => {
    if (userRole !== 'Captain') {
      Alert.alert('Error', 'Only team captains can remove members');
      return;
    }

    Alert.alert(
      'Remove Member',
      `Are you sure you want to remove ${memberName} from the team?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('team_members')
                .delete()
                .eq('id', memberId);

              if (error) throw error;
              
              Alert.alert('Success', 'Member removed successfully');
              fetchTeamMembers();
              onTeamUpdated();
            } catch (error) {
              console.error('Error removing member:', error);
              Alert.alert('Error', 'Failed to remove member');
            }
          },
        },
      ]
    );
  };

  const handlePromoteMember = async (memberId: string, memberName: string) => {
    if (userRole !== 'Captain') {
      Alert.alert('Error', 'Only team captains can promote members');
      return;
    }

    Alert.alert(
      'Promote Member',
      `Promote ${memberName} to Vice Captain?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Promote',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('team_members')
                .update({ role: 'Vice Captain' })
                .eq('id', memberId);

              if (error) throw error;
              
              Alert.alert('Success', 'Member promoted successfully');
              fetchTeamMembers();
              onTeamUpdated();
            } catch (error) {
              console.error('Error promoting member:', error);
              Alert.alert('Error', 'Failed to promote member');
            }
          },
        },
      ]
    );
  };

  const handleInviteMember = async () => {
    if (!inviteEmail.trim()) {
      Alert.alert('Error', 'Please enter an email address');
      return;
    }

    try {
      // In a real app, this would send an email invitation
      // For now, we'll just show a success message
      Alert.alert('Invitation Sent', `Invitation sent to ${inviteEmail}`);
      setInviteEmail('');
      setShowInviteModal(false);
    } catch (error) {
      console.error('Error sending invitation:', error);
      Alert.alert('Error', 'Failed to send invitation');
    }
  };

  const updateTeamSettings = async (newSettings: any) => {
    if (userRole !== 'Captain') {
      Alert.alert('Error', 'Only team captains can change settings');
      return;
    }

    try {
      const { error } = await supabase
        .from('teams')
        .update({ settings: newSettings })
        .eq('id', teamId);

      if (error) throw error;
      
      setTeamSettings(newSettings);
      Alert.alert('Success', 'Settings updated successfully');
      onTeamUpdated();
    } catch (error) {
      console.error('Error updating settings:', error);
      Alert.alert('Error', 'Failed to update settings');
    }
  };

  const renderMemberAvatar = (member: TeamMember) => {
    if (member.profiles.avatar_url) {
      return (
        <Image
          source={{ uri: member.profiles.avatar_url }}
          style={styles.memberAvatar}
        />
      );
    }
    return (
      <View style={[styles.memberAvatar, styles.defaultAvatar]}>
        <Text style={styles.avatarText}>
          {member.profiles.full_name?.charAt(0) || member.profiles.username?.charAt(0) || 'U'}
        </Text>
      </View>
    );
  };

  const renderMembersTab = () => (
    <View style={styles.tabContent}>
      <View style={styles.membersHeader}>
        <Text style={styles.membersTitle}>Team Members ({members.length})</Text>
        {userRole === 'Captain' && (
          <TouchableOpacity
            style={styles.inviteButton}
            onPress={() => setShowInviteModal(true)}
          >
            <Ionicons name="person-add" size={20} color="#2563EB" />
            <Text style={styles.inviteButtonText}>Invite</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView style={styles.membersList}>
        {members.map((member) => (
          <View key={member.id} style={styles.memberCard}>
            {renderMemberAvatar(member)}
            <View style={styles.memberInfo}>
              <Text style={styles.memberName}>
                {member.profiles.full_name || member.profiles.username}
              </Text>
              <Text style={styles.memberRole}>{member.role}</Text>
              <Text style={styles.memberJoined}>
                Joined {new Date(member.joined_at).toLocaleDateString()}
               </Text>
             </View>
            {userRole === 'Captain' && member.user_id !== currentUserId && (
              <View style={styles.memberActions}>
                {member.role === 'Player' && (
                  <TouchableOpacity
                    style={styles.promoteButton}
                    onPress={() => handlePromoteMember(member.id, member.profiles.full_name || member.profiles.username)}
                  >
                    <Ionicons name="arrow-up" size={16} color="#059669" />
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={styles.removeButton}
                  onPress={() => handleRemoveMember(member.id, member.profiles.full_name || member.profiles.username)}
                >
                  <Ionicons name="trash" size={16} color="#DC2626" />
                </TouchableOpacity>
              </View>
            )}
          </View>
        ))}
      </ScrollView>
    </View>
  );

  const renderStatsTab = () => (
    <View style={styles.tabContent}>
      <Text style={styles.tabTitle}>Team Statistics</Text>
      {stats ? (
        <ScrollView>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{stats.total_matches}</Text>
              <Text style={styles.statLabel}>Total Matches</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={[styles.statValue, { color: '#059669' }]}>{stats.wins}</Text>
              <Text style={styles.statLabel}>Wins</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={[styles.statValue, { color: '#DC2626' }]}>{stats.losses}</Text>
              <Text style={styles.statLabel}>Losses</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={[styles.statValue, { color: '#D97706' }]}>{stats.draws}</Text>
              <Text style={styles.statLabel}>Draws</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{stats.goals_scored}</Text>
              <Text style={styles.statLabel}>Goals Scored</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{stats.goals_conceded}</Text>
              <Text style={styles.statLabel}>Goals Conceded</Text>
            </View>
          </View>
          
          <View style={styles.winRateCard}>
            <Text style={styles.winRateTitle}>Win Rate</Text>
            <Text style={styles.winRateValue}>{stats.win_rate.toFixed(1)}%</Text>
            <View style={styles.winRateBar}>
              <View style={[styles.winRateFill, { width: `${stats.win_rate}%` }]} />
            </View>
          </View>
        </ScrollView>
      ) : (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2563EB" />
          <Text style={styles.loadingText}>Loading statistics...</Text>
        </View>
      )}
    </View>
  );

  const renderSettingsTab = () => (
    <View style={styles.tabContent}>
      <Text style={styles.tabTitle}>Team Settings</Text>
      {userRole !== 'Captain' && (
        <Text style={styles.settingsNote}>
          Only team captains can modify these settings
        </Text>
      )}
      
      <View style={styles.settingsList}>
        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>Private Team</Text>
            <Text style={styles.settingDescription}>
              Only invited members can join
            </Text>
          </View>
          <Switch
            value={teamSettings.isPrivate}
            onValueChange={(value) => {
              const newSettings = { ...teamSettings, isPrivate: value };
              setTeamSettings(newSettings);
              if (userRole === 'Captain') {
                updateTeamSettings(newSettings);
              }
            }}
            disabled={userRole !== 'Captain'}
          />
        </View>
        
        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>Auto-join with Code</Text>
            <Text style={styles.settingDescription}>
              Allow joining with team code
            </Text>
          </View>
          <Switch
            value={teamSettings.allowAutoJoin}
            onValueChange={(value) => {
              const newSettings = { ...teamSettings, allowAutoJoin: value };
              setTeamSettings(newSettings);
              if (userRole === 'Captain') {
                updateTeamSettings(newSettings);
              }
            }}
            disabled={userRole !== 'Captain'}
          />
        </View>
        
        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>Require Approval</Text>
            <Text style={styles.settingDescription}>
              Captain must approve new members
            </Text>
          </View>
          <Switch
            value={teamSettings.requireApproval}
            onValueChange={(value) => {
              const newSettings = { ...teamSettings, requireApproval: value };
              setTeamSettings(newSettings);
              if (userRole === 'Captain') {
                updateTeamSettings(newSettings);
              }
            }}
            disabled={userRole !== 'Captain'}
          />
        </View>
      </View>
    </View>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#374151" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{teamName}</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          style={styles.tabBar}
          contentContainerStyle={styles.tabBarContent}
        >
          <TouchableOpacity
            style={[styles.tab, activeTab === 'members' && styles.activeTab]}
            onPress={() => setActiveTab('members')}
          >
            <Text style={[styles.tabText, activeTab === 'members' && styles.activeTabText]}>
              Members
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'stats' && styles.activeTab]}
            onPress={() => setActiveTab('stats')}
          >
            <Text style={[styles.tabText, activeTab === 'stats' && styles.activeTabText]}>
              Stats
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'settings' && styles.activeTab]}
            onPress={() => setActiveTab('settings')}
          >
            <Text style={[styles.tabText, activeTab === 'settings' && styles.activeTabText]}>
              Settings
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
             style={[styles.tab, activeTab === 'activity' && styles.activeTab]}
             onPress={() => setActiveTab('activity')}
           >
             <Text style={[styles.tabText, activeTab === 'activity' && styles.activeTabText]}>
               Activity
             </Text>
           </TouchableOpacity>
           <TouchableOpacity
             style={[styles.tab, activeTab === 'roster' && styles.activeTab]}
             onPress={() => setActiveTab('roster')}
           >
             <Text style={[styles.tabText, activeTab === 'roster' && styles.activeTabText]}>
               Roster
             </Text>
           </TouchableOpacity>
        </ScrollView>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#2563EB" />
            <Text style={styles.loadingText}>Loading team data...</Text>
          </View>
        ) : (
          <>
            {activeTab === 'members' && renderMembersTab()}
            {activeTab === 'stats' && renderStatsTab()}
            {activeTab === 'settings' && renderSettingsTab()}
            {activeTab === 'activity' && (
               <View style={styles.tabContent}>
                 <TeamActivity teamId={teamId} limit={15} />
               </View>
             )}
             {activeTab === 'roster' && (
               <View style={styles.tabContent}>
                 <TeamRoster 
                   teamId={teamId} 
                   userRole={userRole} 
                   onRosterUpdated={onTeamUpdated}
                 />
               </View>
             )}
          </>
        )}

        {/* Invite Member Modal */}
        <Modal
          visible={showInviteModal}
          animationType="fade"
          transparent={true}
          onRequestClose={() => setShowInviteModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Invite Member</Text>
              <Text style={styles.modalSubtitle}>
                Enter the email address of the person you want to invite
              </Text>
              
              <TextInput
                style={styles.emailInput}
                placeholder="Email address"
                value={inviteEmail}
                onChangeText={setInviteEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
              
              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => setShowInviteModal(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.sendButton}
                  onPress={handleInviteMember}
                >
                  <Text style={styles.sendButtonText}>Send Invite</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  closeButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  placeholder: {
    width: 40,
  },
  tabBar: {
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tabBarContent: {
    flexDirection: 'row',
  },
  tab: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
    minWidth: 80,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#2563EB',
  },
  tabText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6B7280',
  },
  activeTabText: {
    color: '#2563EB',
  },
  tabContent: {
    flex: 1,
    padding: 20,
  },
  tabTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 20,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 16,
  },
  membersHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  membersTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  inviteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#EFF6FF',
    borderRadius: 20,
    gap: 6,
  },
  inviteButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#2563EB',
  },
  membersList: {
    flex: 1,
  },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  memberAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
  },
  defaultAvatar: {
    backgroundColor: '#6B7280',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '600',
    color: 'white',
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  memberRole: {
    fontSize: 14,
    fontWeight: '500',
    color: '#2563EB',
    marginBottom: 2,
  },
  memberJoined: {
    fontSize: 12,
    color: '#6B7280',
  },
  memberActions: {
    flexDirection: 'row',
    gap: 8,
  },
  promoteButton: {
    width: 32,
    height: 32,
    backgroundColor: '#ECFDF5',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeButton: {
    width: 32,
    height: 32,
    backgroundColor: '#FEF2F2',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    width: '48%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  winRateCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  winRateTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  winRateValue: {
    fontSize: 32,
    fontWeight: '700',
    color: '#059669',
    marginBottom: 12,
  },
  winRateBar: {
    height: 8,
    backgroundColor: '#F3F4F6',
    borderRadius: 4,
    overflow: 'hidden',
  },
  winRateFill: {
    height: '100%',
    backgroundColor: '#059669',
  },
  settingsNote: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 20,
    fontStyle: 'italic',
  },
  settingsList: {
    gap: 16,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  settingInfo: {
    flex: 1,
    marginRight: 16,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 14,
    color: '#6B7280',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 20,
  },
  emailInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
  },
  sendButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#2563EB',
    alignItems: 'center',
  },
  sendButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: 'white',
  },
});