import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Alert,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Header from '../../components/Header';
// import { AdBanner } from '../../components/AdBanner';
import MatchInvitation from '../../components/MatchInvitation';
import MatchResults from '../../components/MatchResults';
import { supabase } from '../../services/supabase';
import { createShadow } from '../../utils/shadows';

interface MatchInvitationData {
  id: string;
  from_team_id: string;
  to_team_id: string;
  status: 'pending' | 'accepted' | 'declined';
  created_at: string;
  from_team: {
    name: string;
    avatar_url?: string;
  };
  to_team: {
    name: string;
    avatar_url?: string;
  };
}

export default function Match() {
  const [currentUserId, setCurrentUserId] = useState<string>('');
  const [showInvitationModal, setShowInvitationModal] = useState(false);
  const [showResultsModal, setShowResultsModal] = useState(false);
  const [pendingInvitations, setPendingInvitations] = useState<MatchInvitationData[]>([]);
  const [pendingResults, setPendingResults] = useState(0);

  useEffect(() => {
    getCurrentUser();
  }, []);

  useEffect(() => {
    if (currentUserId) {
      fetchPendingInvitations();
      fetchPendingResults();
    }
  }, [currentUserId]);

  const getCurrentUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setCurrentUserId(user.id);
      }
    } catch (error) {
      console.error('Error getting current user:', error);
    }
  };

  const fetchPendingInvitations = async () => {
    try {
      // Get user's teams
      const { data: userTeams, error: teamsError } = await supabase
        .from('team_members')
        .select('team_id')
        .eq('user_id', currentUserId);

      if (teamsError) throw teamsError;

      const teamIds = userTeams?.map(t => t.team_id) || [];

      if (teamIds.length === 0) return;

      // Fetch pending invitations
      const { data, error } = await supabase
        .from('match_invitations')
        .select(`
          id,
          from_team_id,
          to_team_id,
          status,
          created_at,
          from_team:teams!match_invitations_from_team_id_fkey(
            name,
            avatar_url
          ),
          to_team:teams!match_invitations_to_team_id_fkey(
            name,
            avatar_url
          )
        `)
        .in('to_team_id', teamIds)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPendingInvitations(data || []);
    } catch (error) {
      console.error('Error fetching pending invitations:', error);
    }
  };

  const fetchPendingResults = async () => {
    try {
      // Get user's teams
      const { data: userTeams, error: teamsError } = await supabase
        .from('team_members')
        .select('team_id')
        .eq('user_id', currentUserId);

      if (teamsError) throw teamsError;

      const teamIds = userTeams?.map(t => t.team_id) || [];

      if (teamIds.length === 0) return;

      // Count pending match results
      const { count, error } = await supabase
        .from('matches')
        .select('*', { count: 'exact', head: true })
        .or(`home_team_id.in.(${teamIds.join(',')}),away_team_id.in.(${teamIds.join(',')})`)
        .eq('status', 'pending_confirmation');

      if (error) throw error;
      setPendingResults(count || 0);
    } catch (error) {
      console.error('Error fetching pending results:', error);
    }
  };

  const handleAcceptInvitation = async (invitationId: string) => {
    try {
      const { error } = await supabase
        .from('match_invitations')
        .update({ status: 'accepted' })
        .eq('id', invitationId);

      if (error) throw error;

      Alert.alert('Success', 'Invitation accepted! You can now start the match.');
      fetchPendingInvitations();
    } catch (error) {
      console.error('Error accepting invitation:', error);
      Alert.alert('Error', 'Failed to accept invitation');
    }
  };

  const handleDeclineInvitation = async (invitationId: string) => {
    try {
      const { error } = await supabase
        .from('match_invitations')
        .update({ status: 'declined' })
        .eq('id', invitationId);

      if (error) throw error;

      Alert.alert('Success', 'Invitation declined.');
      fetchPendingInvitations();
    } catch (error) {
      console.error('Error declining invitation:', error);
      Alert.alert('Error', 'Failed to decline invitation');
    }
  };

  const startLiveMatch = () => {
    router.push('/live-match');
  };

  const renderInvitationItem = ({ item }: { item: MatchInvitationData }) => {
    const invitationDate = new Date(item.created_at).toLocaleDateString();
    
    return (
      <View style={styles.invitationItem}>
        <View style={styles.invitationHeader}>
          <Text style={styles.invitationDate}>{invitationDate}</Text>
          <View style={styles.invitationBadge}>
            <Text style={styles.invitationBadgeText}>New</Text>
          </View>
        </View>
        
        <View style={styles.teamsContainer}>
          <Text style={styles.teamName}>{item.from_team.name}</Text>
          <Text style={styles.vsText}>wants to play against</Text>
          <Text style={styles.teamName}>{item.to_team.name}</Text>
        </View>
        
        <View style={styles.invitationActions}>
          <TouchableOpacity
            style={styles.declineButton}
            onPress={() => handleDeclineInvitation(item.id)}
          >
            <Text style={styles.declineButtonText}>Decline</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.acceptButton}
            onPress={() => handleAcceptInvitation(item.id)}
          >
            <Text style={styles.acceptButtonText}>Accept</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <Header />
      
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Match Options */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Start a Match</Text>
          
          <TouchableOpacity
            style={styles.optionCard}
            onPress={() => setShowInvitationModal(true)}
          >
            <View style={styles.optionIcon}>
              <Ionicons name="people" size={32} color="#059669" />
            </View>
            <View style={styles.optionContent}>
              <Text style={styles.optionTitle}>Match with Registered Team</Text>
              <Text style={styles.optionDescription}>
                Search and send invitation to another team
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#9CA3AF" />
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.optionCard}
            onPress={startLiveMatch}
          >
            <View style={styles.optionIcon}>
              <Ionicons name="play-circle" size={32} color="#EF4444" />
            </View>
            <View style={styles.optionContent}>
              <Text style={styles.optionTitle}>Match vs Unregistered Team</Text>
              <Text style={styles.optionDescription}>
                Start live match tracking immediately
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#9CA3AF" />
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.optionCard}
            onPress={() => setShowResultsModal(true)}
          >
            <View style={styles.optionIcon}>
              <Ionicons name="trophy" size={32} color="#F59E0B" />
            </View>
            <View style={styles.optionContent}>
              <Text style={styles.optionTitle}>Match Results</Text>
              <Text style={styles.optionDescription}>
                Confirm finished match results
                {pendingResults > 0 && ` (${pendingResults} pending)`}
              </Text>
            </View>
            <View style={styles.optionBadge}>
              {pendingResults > 0 && (
                <View style={styles.notificationBadge}>
                  <Text style={styles.notificationText}>{pendingResults}</Text>
                </View>
              )}
              <Ionicons name="chevron-forward" size={24} color="#9CA3AF" />
            </View>
          </TouchableOpacity>
        </View>
        
        {/* Pending Invitations */}
        {pendingInvitations.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Pending Invitations</Text>
            
            <FlatList
              data={pendingInvitations}
              renderItem={renderInvitationItem}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              showsVerticalScrollIndicator={false}
            />
          </View>
        )}
        
        {/* Banner Ad for non-premium users */}
        {/* <AdBanner /> */}
      </ScrollView>
      
      {/* Modals */}
      <MatchInvitation
        visible={showInvitationModal}
        onClose={() => setShowInvitationModal(false)}
        onInviteSent={() => {
          setShowInvitationModal(false);
          fetchPendingInvitations();
        }}
        currentUserId={currentUserId}
      />
      
      <MatchResults
        visible={showResultsModal}
        onClose={() => setShowResultsModal(false)}
        currentUserId={currentUserId}
      />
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
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 16,
    marginTop: 16,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    ...createShadow({
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 3,
    }),
  },
  optionIcon: {
    width: 56,
    height: 56,
    backgroundColor: '#F3F4F6',
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  optionContent: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  optionDescription: {
    fontSize: 14,
    color: '#6B7280',
  },
  optionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  notificationBadge: {
    backgroundColor: '#EF4444',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginRight: 8,
  },
  notificationText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  invitationItem: {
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
  invitationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  invitationDate: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  invitationBadge: {
    backgroundColor: '#059669',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  invitationBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  teamsContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  teamName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  vsText: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  invitationActions: {
    flexDirection: 'row',
    gap: 12,
  },
  declineButton: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  declineButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  acceptButton: {
    flex: 1,
    backgroundColor: '#059669',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  acceptButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: 'white',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    ...createShadow({
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 1,
    }),
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginTop: 8,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
});