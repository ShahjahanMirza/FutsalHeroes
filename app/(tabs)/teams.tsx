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
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { supabase, authService, profileService } from '../../services/supabase';
import QRScanner from '../../components/QRScanner';
import QRGenerator from '../../components/QRGenerator';
import CreateTeam from '../../components/CreateTeam';
import TeamManagement from '../../components/TeamManagement';
import Header from '../../components/Header';

interface Team {
  id: string;
  name: string;
  description?: string;
  location: string;
  level: number;
  join_code: string;
  captain_name: string;
  player_count: number;
  wins: number;
  losses: number;
  draws: number;
  goals_scored: number;
  goals_conceded: number;
  matches: number;
  win_rate: number;
  rank: number;
  created_at: string;
  last_activity: string;
  avatar_url?: string;
  avatar_base64?: string;
}

interface TeamMember {
  id: string;
  team_id: string;
  user_id: string;
  role: string;
  joined_at: string;
  profiles: {
    id: string;
    username: string;
    avatar_url?: string;
  };
}

interface ExtendedTeam extends Team {
  memberCount: number;
  userRole: string;
  lastActivity: string;
}

export default function TeamsScreen() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [myTeams, setMyTeams] = useState<ExtendedTeam[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [showQRGenerator, setShowQRGenerator] = useState(false);
  const [selectedTeamForQR, setSelectedTeamForQR] = useState<ExtendedTeam | null>(null);
  const [showTeamManagement, setShowTeamManagement] = useState(false);
  const [selectedTeamForManagement, setSelectedTeamForManagement] = useState<ExtendedTeam | null>(null);
  const [joinCode, setJoinCode] = useState('');

  useEffect(() => {
    initializeData();
  }, []);

  useEffect(() => {
    if (currentUserId) {
      fetchMyTeams();
    }
  }, [currentUserId]);

  const initializeData = async () => {
    try {
      const user = await authService.getCurrentUser();
      if (user) {
        setCurrentUserId(user.id);
      }
    } catch (error) {
      console.error('Teams: Error getting user:', error);
    }
  };

  const fetchMyTeams = async () => {
    if (!currentUserId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const { data: teamMembers, error } = await supabase
        .from('team_members')
        .select(`
          *,
          teams (
            id,
            name,
            avatar_url,
            avatar_base64,
            level,
            rank,
            win_rate,
            matches,
            goals,
            location,
            description,
            created_at,
            wins,
            losses,
            draws,
            captain_name,
            goals_scored,
            goals_conceded,
            player_count,
            last_activity,
            join_code
          )
        `)
        .eq('user_id', currentUserId);

      if (error) throw error;

      const teams: ExtendedTeam[] = teamMembers?.map(member => ({
        ...member.teams,
        memberCount: member.teams.player_count || 0,
        userRole: member.role,
        lastActivity: member.teams.last_activity || member.teams.created_at
      })) || [];

      setMyTeams(teams);
    } catch (error) {
      console.error('Error fetching my teams:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinByCode = async (code?: string) => {
    const teamCode = code || joinCode.trim();
    
    if (!currentUserId || !teamCode) {
      Alert.alert('Error', 'Please enter a team code');
      return;
    }

    try {
      // Find team by join code
      const { data: team, error: teamError } = await supabase
        .from('teams')
        .select('*')
        .eq('join_code', teamCode.toUpperCase())
        .single();

      if (teamError || !team) {
        Alert.alert('Error', 'Invalid team code');
        return;
      }

      // Check if user is already a member
      const { data: existingMember } = await supabase
        .from('team_members')
        .select('*')
        .eq('team_id', team.id)
        .eq('user_id', currentUserId)
        .single();

      if (existingMember) {
        Alert.alert('Info', 'You are already a member of this team');
        return;
      }

      // Teams have no maximum player limit

      // Add user to team
      const { error: memberError } = await supabase
        .from('team_members')
        .insert({
          team_id: team.id,
          user_id: currentUserId,
          role: 'Player',
          joined_at: new Date().toISOString(),
        });

      if (memberError) throw memberError;

      // Update team player count
      const { error: updateError } = await supabase
        .from('teams')
        .update({ player_count: team.player_count + 1 })
        .eq('id', team.id);

      if (updateError) throw updateError;

      Alert.alert('Success', `You have joined ${team.name}!`);
      setShowJoinModal(false);
      setShowQRScanner(false);
      setJoinCode('');
      fetchMyTeams();
    } catch (error) {
      console.error('Error joining team:', error);
      Alert.alert('Error', 'Failed to join team');
    }
  };

  const handleQRScan = (data: string) => {
    setShowQRScanner(false);
    handleJoinByCode(data);
  };

  const handleShowQRCode = (team: ExtendedTeam) => {
    setSelectedTeamForQR(team);
    setShowQRGenerator(true);
  };

  const getTeamAvatar = (team: Team) => {
    // First try avatar_base64
    if (team.avatar_base64) {
      return { uri: `data:image/jpeg;base64,${team.avatar_base64}` };
    }
    // Then try avatar_url
    if (team.avatar_url) {
      return { uri: team.avatar_url };
    }
    return null;
  };

  const renderTeamAvatar = (team: Team) => {
    const avatarSource = getTeamAvatar(team);
    if (avatarSource) {
      return (
        <Image
          source={avatarSource}
          style={styles.teamAvatar}
          onError={() => console.log('Failed to load team avatar:', team.name)}
        />
      );
    }
    return (
      <View style={[styles.teamAvatar, styles.defaultTeamAvatar]}>
        <Ionicons name="people" size={24} color="#FFFFFF" />
      </View>
    );
  };

  const handleTeamPress = (teamId: string) => {
    // Navigate to team details screen
    router.push(`/team-details?teamId=${teamId}`);
  };

  const handleManageTeam = (team: ExtendedTeam) => {
    setSelectedTeamForManagement(team);
    setShowTeamManagement(true);
  };

  const handleCreateTeam = () => {
    setShowCreateModal(true);
  };

  // Filter teams based on search
  const filteredMyTeams = myTeams.filter(team =>
    team.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    team.location?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1e40af" />
      
      {/* Header */}
      <Header title="Teams" />

      <View style={styles.subHeader}>
        {/* Action Buttons */}
        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => setShowJoinModal(true)}
          >
            <Ionicons name="qr-code-outline" size={20} color="#2563EB" />
            <Text style={styles.actionButtonText}>Join Team</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.actionButton, styles.createButton]}
            onPress={handleCreateTeam}
          >
            <Ionicons name="add" size={20} color="white" />
            <Text style={styles.createButtonText}>Create Team</Text>
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#9CA3AF" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search your teams..."
            value={searchTerm}
            onChangeText={setSearchTerm}
            placeholderTextColor="#9CA3AF"
          />
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* My Teams Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Your Teams ({filteredMyTeams.length})</Text>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#2563EB" />
            <Text style={styles.loadingText}>Loading your teams...</Text>
          </View>
        ) : filteredMyTeams.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="people-outline" size={64} color="#9CA3AF" />
            <Text style={styles.emptyTitle}>No Teams Yet</Text>
            <Text style={styles.emptySubtitle}>
              {searchTerm ? 'No teams match your search' : 'Join a team or create your own to get started'}
            </Text>
            {!searchTerm && (
              <TouchableOpacity style={styles.emptyCreateButton} onPress={handleCreateTeam}>
                <Text style={styles.emptyCreateButtonText}>Create Your First Team</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={styles.teamsContainer}>
            {filteredMyTeams.map((team) => (
              <TouchableOpacity
                key={team.id}
                style={styles.teamCard}
                onPress={() => handleTeamPress(team.id)}
              >
                <View style={styles.teamContent}>
                  {renderTeamAvatar(team)}
                  <View style={styles.teamInfo}>
                    <View style={styles.teamHeader}>
                      <Text style={styles.teamName}>{team.name}</Text>
                      <View style={styles.roleBadge}>
                        <Text style={styles.roleText}>{team.userRole}</Text>
                      </View>
                    </View>
                    <View style={styles.statsContainer}>
                      <View style={styles.statItem}>
                        <Text style={styles.winText}>{team.wins || 0} Wins</Text>
                      </View>
                      <View style={styles.statItem}>
                        <Text style={styles.lossText}>{team.losses || 0} Losses</Text>
                      </View>
                    </View>
                  </View>
                  <View style={styles.teamActions}>
                    {team.userRole === 'Captain' && (
                      <TouchableOpacity
                        style={styles.qrCodeButton}
                        onPress={(e) => {
                          e.stopPropagation();
                          handleShowQRCode(team);
                        }}
                      >
                        <Ionicons name="qr-code-outline" size={20} color="#2563EB" />
                      </TouchableOpacity>
                    )}
                    <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Join Team Modal */}
      <Modal
        visible={showJoinModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowJoinModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Join Team</Text>
              <TouchableOpacity onPress={() => setShowJoinModal(false)}>
                <Ionicons name="close" size={24} color="#374151" />
              </TouchableOpacity>
            </View>
            
            <Text style={styles.modalSubtitle}>
              Enter team code or scan QR code to join a team
            </Text>
            
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Team Code</Text>
              <TextInput
                style={styles.codeInput}
                placeholder="Enter team code"
                value={joinCode}
                onChangeText={setJoinCode}
                autoCapitalize="characters"
              />
            </View>
            
            <TouchableOpacity 
              style={styles.qrScanButton}
              onPress={() => {
                setShowJoinModal(false);
                setShowQRScanner(true);
              }}
            >
              <Ionicons name="qr-code-outline" size={24} color="#2563EB" />
              <Text style={styles.qrScanText}>Scan QR Code</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.joinButton}
              onPress={handleJoinByCode}
              disabled={!joinCode.trim()}
            >
              <Text style={styles.joinButtonText}>Join Team</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Create Team Component */}
      <CreateTeam
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onTeamCreated={fetchMyTeams}
        currentUserId={currentUserId}
      />

      {/* QR Scanner */}
      <QRScanner
        visible={showQRScanner}
        onClose={() => setShowQRScanner(false)}
        onScan={handleQRScan}
      />

      {/* QR Generator */}
      {selectedTeamForQR && (
        <QRGenerator
          visible={showQRGenerator}
          onClose={() => {
            setShowQRGenerator(false);
            setSelectedTeamForQR(null);
          }}
          teamCode={selectedTeamForQR.join_code}
          teamName={selectedTeamForQR.name}
        />
      )}

      {/* Team Management */}
      {selectedTeamForManagement && (
        <TeamManagement
          visible={showTeamManagement}
          onClose={() => {
            setShowTeamManagement(false);
            setSelectedTeamForManagement(null);
          }}
          team={selectedTeamForManagement}
          onTeamUpdated={fetchMyTeams}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  subHeader: {
    backgroundColor: 'white',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2563EB',
    backgroundColor: 'white',
    gap: 8,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2563EB',
  },
  createButton: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#111827',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 16,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  emptyCreateButton: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
  },
  emptyCreateButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  teamsContainer: {
    gap: 16,
    paddingBottom: 24,
  },
  teamCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  teamContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  teamAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 16,
  },
  defaultTeamAvatar: {
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  teamInfo: {
    flex: 1,
  },
  teamHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  teamName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
  },
  roleBadge: {
    backgroundColor: '#EBF8FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  roleText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#2563EB',
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 16,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  winText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#10B981',
  },
  lossText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#EF4444',
  },
  teamActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  qrCodeButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#EBF8FF',
  },
  manageButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#ECFDF5',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 24,
    width: '90%',
    maxWidth: 400,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  modalSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 24,
    textAlign: 'center',
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  codeInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#F9FAFB',
  },
  qrScanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#2563EB',
    borderRadius: 12,
    marginBottom: 20,
    gap: 8,
  },
  qrScanText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#2563EB',
  },
  joinButton: {
    backgroundColor: '#2563EB',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  joinButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  comingSoonText: {
    fontSize: 18,
    color: '#6B7280',
    textAlign: 'center',
    marginVertical: 40,
  },
  closeButton: {
    backgroundColor: '#F3F4F6',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
  },
});