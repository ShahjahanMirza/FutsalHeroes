import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  Alert,
  Modal,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../services/supabase';

interface Team {
  id: string;
  name: string;
  avatar_url?: string;
  captain_id: string;
  level: number;
  wins: number;
  losses: number;
}

interface MatchInvitationProps {
  visible: boolean;
  onClose: () => void;
  onInviteSent: () => void;
  currentUserId: string;
}

export default function MatchInvitation({
  visible,
  onClose,
  onInviteSent,
  currentUserId,
}: MatchInvitationProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [myTeams, setMyTeams] = useState<Team[]>([]);
  const [selectedMyTeam, setSelectedMyTeam] = useState<Team | null>(null);
  const [loadingMyTeams, setLoadingMyTeams] = useState(false);
  const [sendingInvitation, setSendingInvitation] = useState(false);

  useEffect(() => {
    if (visible) {
      fetchMyTeams();
    }
  }, [visible]);

  const fetchMyTeams = async () => {
    setLoadingMyTeams(true);
    try {
      const { data, error } = await supabase
        .from('team_members')
        .select(`
          teams (
            id,
            name,
            avatar_url,
            captain_id,
            level,
            wins,
            losses
          )
        `)
        .eq('user_id', currentUserId)
        .eq('role', 'Captain');

      if (error) throw error;
      setMyTeams(data?.map(item => item.teams).filter(Boolean) || []);
    } catch (error) {
      console.error('Error fetching my teams:', error);
      Alert.alert('Error', 'Failed to load your teams. Please try again.');
    } finally {
      setLoadingMyTeams(false);
    }
  };

  const searchTeams = async (query: string) => {
    if (!query.trim()) {
      setTeams([]);
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('teams')
        .select('*')
        .ilike('name', `%${query}%`)
        .neq('captain_id', currentUserId)
        .limit(10);

      if (error) throw error;
      setTeams(data || []);
    } catch (error) {
      console.error('Error searching teams:', error);
    } finally {
      setLoading(false);
    }
  };

  const sendMatchInvitation = async () => {
    if (!selectedTeam || !selectedMyTeam) {
      Alert.alert('Error', 'Please select both teams');
      return;
    }

    setSendingInvitation(true);
    try {
      // Check if invitation already exists
      const { data: existingInvitation } = await supabase
        .from('match_invitations')
        .select('id')
        .eq('from_team_id', selectedMyTeam.id)
        .eq('to_team_id', selectedTeam.id)
        .eq('status', 'pending')
        .single();

      if (existingInvitation) {
        Alert.alert('Info', 'You have already sent an invitation to this team.');
        return;
      }

      const { error } = await supabase
        .from('match_invitations')
        .insert({
          from_team_id: selectedMyTeam.id,
          to_team_id: selectedTeam.id,
          status: 'pending',
          created_at: new Date().toISOString(),
        });

      if (error) throw error;

      Alert.alert('Success', `Match invitation sent to ${selectedTeam.name}!`);
      onInviteSent();
      onClose();
      // Reset selections
      setSelectedTeam(null);
      setSelectedMyTeam(null);
      setSearchQuery('');
      setTeams([]);
    } catch (error) {
      console.error('Error sending invitation:', error);
      Alert.alert('Error', 'Failed to send invitation. Please try again.');
    } finally {
      setSendingInvitation(false);
    }
  };

  const renderTeamItem = ({ item }: { item: Team }) => (
    <TouchableOpacity
      style={[
        styles.teamItem,
        selectedTeam?.id === item.id && styles.selectedTeam,
      ]}
      onPress={() => setSelectedTeam(item)}
    >
      <View style={styles.teamInfo}>
        <Text style={styles.teamName}>{item.name}</Text>
        <Text style={styles.teamStats}>
          Level {item.level} • {item.wins}W {item.losses}L
        </Text>
      </View>
      {selectedTeam?.id === item.id && (
        <Ionicons name="checkmark-circle" size={24} color="#059669" />
      )}
    </TouchableOpacity>
  );

  const renderMyTeamItem = ({ item }: { item: Team }) => (
    <TouchableOpacity
      style={[
        styles.teamItem,
        selectedMyTeam?.id === item.id && styles.selectedTeam,
      ]}
      onPress={() => setSelectedMyTeam(item)}
    >
      <View style={styles.teamInfo}>
        <Text style={styles.teamName}>{item.name}</Text>
        <Text style={styles.teamStats}>
          Level {item.level} • {item.wins}W {item.losses}L
        </Text>
      </View>
      {selectedMyTeam?.id === item.id && (
        <Ionicons name="checkmark-circle" size={24} color="#059669" />
      )}
    </TouchableOpacity>
  );

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#374151" />
          </TouchableOpacity>
          <Text style={styles.title}>Send Match Invitation</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* My Teams Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Select Your Team</Text>
            {loadingMyTeams ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color="#059669" />
                <Text style={styles.loadingText}>Loading your teams...</Text>
              </View>
            ) : myTeams.length === 0 ? (
              <View style={styles.emptyStateContainer}>
                <Ionicons name="people-outline" size={48} color="#D1D5DB" />
                <Text style={styles.emptyStateTitle}>No Teams Found</Text>
                <Text style={styles.emptyStateText}>
                  You need to be a captain of a team to send invitations
                </Text>
              </View>
            ) : (
              <FlatList
                data={myTeams}
                renderItem={renderMyTeamItem}
                keyExtractor={(item) => item.id}
                style={styles.teamsList}
                showsVerticalScrollIndicator={false}
                scrollEnabled={false}
              />
            )}
          </View>

          {/* Search Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Search Opponent Team</Text>
            <View style={styles.searchContainer}>
              <Ionicons name="search" size={20} color="#9CA3AF" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search teams..."
                placeholderTextColor="#9CA3AF"
                value={searchQuery}
                onChangeText={(text) => {
                  setSearchQuery(text);
                  searchTeams(text);
                }}
              />
              {loading && (
                <ActivityIndicator size="small" color="#059669" style={styles.searchLoader} />
              )}
            </View>

            {searchQuery ? (
              teams.length === 0 && !loading ? (
                <View style={styles.emptyStateContainer}>
                  <Ionicons name="search-outline" size={48} color="#D1D5DB" />
                  <Text style={styles.emptyStateTitle}>No Teams Found</Text>
                  <Text style={styles.emptyStateText}>
                    Try searching with a different team name
                  </Text>
                </View>
              ) : (
                <FlatList
                  data={teams}
                  renderItem={renderTeamItem}
                  keyExtractor={(item) => item.id}
                  style={styles.teamsList}
                  showsVerticalScrollIndicator={false}
                  scrollEnabled={false}
                />
              )
            ) : (
              <View style={styles.searchPromptContainer}>
                <Ionicons name="football-outline" size={48} color="#D1D5DB" />
                <Text style={styles.searchPromptText}>Start typing to search for teams</Text>
              </View>
            )}
          </View>

          {/* Selected Teams Summary */}
          {(selectedMyTeam || selectedTeam) && (
            <View style={styles.summarySection}>
              <Text style={styles.summaryTitle}>Match Summary</Text>
              <View style={styles.matchupContainer}>
                <View style={styles.teamSummary}>
                  <Text style={styles.teamSummaryLabel}>Your Team</Text>
                  <Text style={styles.teamSummaryName}>
                    {selectedMyTeam?.name || 'Not selected'}
                  </Text>
                </View>
                <View style={styles.vsContainer}>
                  <Text style={styles.vsText}>VS</Text>
                </View>
                <View style={styles.teamSummary}>
                  <Text style={styles.teamSummaryLabel}>Opponent</Text>
                  <Text style={styles.teamSummaryName}>
                    {selectedTeam?.name || 'Not selected'}
                  </Text>
                </View>
              </View>
            </View>
          )}
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[
              styles.sendButton,
              (!selectedTeam || !selectedMyTeam || sendingInvitation) && styles.disabledButton,
            ]}
            onPress={sendMatchInvitation}
            disabled={!selectedTeam || !selectedMyTeam || sendingInvitation}
          >
            {sendingInvitation ? (
              <View style={styles.buttonContent}>
                <ActivityIndicator size="small" color="white" style={styles.buttonLoader} />
                <Text style={styles.sendButtonText}>Sending...</Text>
              </View>
            ) : (
              <Text style={styles.sendButtonText}>Send Invitation</Text>
            )}
          </TouchableOpacity>
        </View>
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
    paddingVertical: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  closeButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  section: {
    marginVertical: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: 'white',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  loadingText: {
    marginLeft: 12,
    fontSize: 16,
    color: '#6B7280',
  },
  emptyStateContainer: {
    alignItems: 'center',
    padding: 32,
    backgroundColor: 'white',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  searchPromptContainer: {
    alignItems: 'center',
    padding: 32,
    backgroundColor: 'white',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  searchPromptText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 16,
    textAlign: 'center',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: '#111827',
  },
  searchLoader: {
    marginLeft: 8,
  },
  teamsList: {
    maxHeight: 300,
  },
  teamItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  selectedTeam: {
    borderWidth: 2,
    borderColor: '#059669',
    backgroundColor: '#F0FDF4',
  },
  teamInfo: {
    flex: 1,
  },
  teamName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
  },
  teamStats: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  summarySection: {
    marginVertical: 16,
    padding: 20,
    backgroundColor: 'white',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
    textAlign: 'center',
  },
  matchupContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  teamSummary: {
    flex: 1,
    alignItems: 'center',
  },
  teamSummaryLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  teamSummaryName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
  },
  vsContainer: {
    paddingHorizontal: 16,
  },
  vsText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#059669',
  },
  footer: {
    padding: 20,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  sendButton: {
    backgroundColor: '#059669',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#059669',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  disabledButton: {
    backgroundColor: '#D1D5DB',
    shadowOpacity: 0,
    elevation: 0,
  },
  sendButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: 'white',
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  buttonLoader: {
    marginRight: 8,
  },
});