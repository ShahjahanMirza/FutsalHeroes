import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Alert,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase, checkAndAwardBadges } from '../services/supabase';

interface MatchResult {
  id: string;
  home_team_id: string;
  away_team_id: string;
  home_score: number;
  away_score: number;
  match_date: string;
  status: 'pending_confirmation' | 'confirmed';
  home_confirmed: boolean;
  away_confirmed: boolean;
  home_team: {
    name: string;
    avatar_url?: string;
  };
  away_team: {
    name: string;
    avatar_url?: string;
  };
}

interface MatchResultsProps {
  visible: boolean;
  onClose: () => void;
  currentUserId: string;
}

export default function MatchResults({
  visible,
  onClose,
  currentUserId,
}: MatchResultsProps) {
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState<MatchResult | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  useEffect(() => {
    if (visible) {
      fetchPendingMatches();
    }
  }, [visible]);

  const fetchPendingMatches = async () => {
    setLoading(true);
    try {
      // Get user's teams first
      const { data: userTeams, error: teamsError } = await supabase
        .from('team_members')
        .select('team_id')
        .eq('user_id', currentUserId);

      if (teamsError) throw teamsError;

      const teamIds = userTeams?.map(t => t.team_id) || [];

      if (teamIds.length === 0) {
        setMatches([]);
        return;
      }

      // Fetch matches where user's teams are involved and need confirmation
      const { data, error } = await supabase
        .from('matches')
        .select(`
          id,
          home_team_id,
          away_team_id,
          home_score,
          away_score,
          match_date,
          status,
          home_confirmed,
          away_confirmed,
          home_team:teams!matches_home_team_id_fkey(
            name,
            avatar_url
          ),
          away_team:teams!matches_away_team_id_fkey(
            name,
            avatar_url
          )
        `)
        .or(`home_team_id.in.(${teamIds.join(',')}),away_team_id.in.(${teamIds.join(',')})`)
        .eq('status', 'pending_confirmation')
        .order('match_date', { ascending: false });

      if (error) throw error;
      setMatches(data || []);
    } catch (error) {
      console.error('Error fetching pending matches:', error);
    } finally {
      setLoading(false);
    }
  };

  const confirmMatch = async (match: MatchResult) => {
    try {
      // Check if user's team is home or away
      const { data: userTeams } = await supabase
        .from('team_members')
        .select('team_id')
        .eq('user_id', currentUserId);

      const teamIds = userTeams?.map(t => t.team_id) || [];
      const isHomeTeam = teamIds.includes(match.home_team_id);
      const isAwayTeam = teamIds.includes(match.away_team_id);

      if (!isHomeTeam && !isAwayTeam) {
        Alert.alert('Error', 'You are not part of either team');
        return;
      }

      const updateData: any = {};
      if (isHomeTeam) {
        updateData.home_confirmed = true;
      }
      if (isAwayTeam) {
        updateData.away_confirmed = true;
      }

      // If both teams confirm, update status to confirmed
      const bothConfirmed = (isHomeTeam && match.away_confirmed) || 
                           (isAwayTeam && match.home_confirmed) ||
                           (isHomeTeam && isAwayTeam); // Same user in both teams

      if (bothConfirmed) {
        updateData.status = 'confirmed';
      }

      const { error } = await supabase
        .from('matches')
        .update(updateData)
        .eq('id', match.id);

      if (error) throw error;

      if (bothConfirmed) {
        // Update team and player stats
        await updateMatchStats(match);
        Alert.alert('Success', 'Match confirmed! Stats have been updated.');
      } else {
        Alert.alert('Success', 'Match confirmed! Waiting for opponent confirmation.');
      }

      fetchPendingMatches();
      setShowConfirmModal(false);
    } catch (error) {
      console.error('Error confirming match:', error);
      Alert.alert('Error', 'Failed to confirm match');
    }
  };

  const updateMatchStats = async (match: MatchResult) => {
    try {
      // Update team stats
      const homeWon = match.home_score > match.away_score;
      const awayWon = match.away_score > match.home_score;
      const isDraw = match.home_score === match.away_score;

      // Update home team stats
      await supabase.rpc('update_team_stats', {
        team_id: match.home_team_id,
        goals_for: match.home_score,
        goals_against: match.away_score,
        won: homeWon,
        lost: awayWon,
        drawn: isDraw
      });

      // Update away team stats
      await supabase.rpc('update_team_stats', {
        team_id: match.away_team_id,
        goals_for: match.away_score,
        goals_against: match.home_score,
        won: awayWon,
        lost: homeWon,
        drawn: isDraw
      });

      // Check and award badges for all players in both teams
      try {
        // Get all players from both teams
        const { data: homeTeamPlayers } = await supabase
          .from('team_members')
          .select('user_id')
          .eq('team_id', match.home_team_id);

        const { data: awayTeamPlayers } = await supabase
          .from('team_members')
          .select('user_id')
          .eq('team_id', match.away_team_id);

        const allPlayers = [
          ...(homeTeamPlayers || []),
          ...(awayTeamPlayers || [])
        ];

        // Check badges for each player
        for (const player of allPlayers) {
          await checkAndAwardBadges(player.user_id);
        }
      } catch (badgeError) {
        console.error('Error checking badges:', badgeError);
        // Don't throw here - badge checking shouldn't prevent match confirmation
      }

    } catch (error) {
      console.error('Error updating match stats:', error);
    }
  };

  const renderMatchItem = ({ item }: { item: MatchResult }) => {
    const matchDate = new Date(item.match_date).toLocaleDateString();
    const homeWon = item.home_score > item.away_score;
    const awayWon = item.away_score > item.home_score;
    const isDraw = item.home_score === item.away_score;

    return (
      <TouchableOpacity
        style={styles.matchItem}
        onPress={() => {
          setSelectedMatch(item);
          setShowConfirmModal(true);
        }}
      >
        <View style={styles.matchHeader}>
          <Text style={styles.matchDate}>{matchDate}</Text>
          <View style={styles.confirmationStatus}>
            {item.home_confirmed && (
              <Ionicons name="checkmark-circle" size={16} color="#059669" />
            )}
            {item.away_confirmed && (
              <Ionicons name="checkmark-circle" size={16} color="#059669" />
            )}
          </View>
        </View>

        <View style={styles.teamsContainer}>
          <View style={styles.teamInfo}>
            <Text style={styles.teamName}>{item.home_team.name}</Text>
            <Text style={[styles.score, homeWon && styles.winningScore]}>
              {item.home_score}
            </Text>
          </View>

          <Text style={styles.vsText}>VS</Text>

          <View style={styles.teamInfo}>
            <Text style={styles.teamName}>{item.away_team.name}</Text>
            <Text style={[styles.score, awayWon && styles.winningScore]}>
              {item.away_score}
            </Text>
          </View>
        </View>

        <View style={styles.resultStatus}>
          <Text style={styles.statusText}>
            {isDraw ? 'Draw' : homeWon ? `${item.home_team.name} Won` : `${item.away_team.name} Won`}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color="#374151" />
          </TouchableOpacity>
          <Text style={styles.title}>Match Results</Text>
          <TouchableOpacity onPress={fetchPendingMatches}>
            <Ionicons name="refresh" size={24} color="#374151" />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          <Text style={styles.subtitle}>
            Confirm match results to update your team's stats
          </Text>

          <FlatList
            data={matches}
            renderItem={renderMatchItem}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            refreshing={loading}
            onRefresh={fetchPendingMatches}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="trophy-outline" size={64} color="#D1D5DB" />
                <Text style={styles.emptyText}>
                  {loading ? 'Loading...' : 'No pending match results'}
                </Text>
              </View>
            }
          />
        </View>

        {/* Confirmation Modal */}
        <Modal
          visible={showConfirmModal}
          transparent
          animationType="fade"
        >
          <View style={styles.modalOverlay}>
            <View style={styles.confirmModal}>
              <Text style={styles.confirmTitle}>Confirm Match Result</Text>
              
              {selectedMatch && (
                <View style={styles.matchSummary}>
                  <View style={styles.finalScore}>
                    <Text style={styles.finalTeamName}>
                      {selectedMatch.home_team.name}
                    </Text>
                    <Text style={styles.finalScoreText}>
                      {selectedMatch.home_score} - {selectedMatch.away_score}
                    </Text>
                    <Text style={styles.finalTeamName}>
                      {selectedMatch.away_team.name}
                    </Text>
                  </View>
                  
                  <Text style={styles.confirmQuestion}>
                    Do you confirm this match result?
                  </Text>
                </View>
              )}

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => setShowConfirmModal(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={styles.confirmButton}
                  onPress={() => selectedMatch && confirmMatch(selectedMatch)}
                >
                  <Text style={styles.confirmButtonText}>Confirm</Text>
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
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  matchItem: {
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
  matchHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  matchDate: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  confirmationStatus: {
    flexDirection: 'row',
    gap: 4,
  },
  teamsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  teamInfo: {
    flex: 1,
    alignItems: 'center',
  },
  teamName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 8,
  },
  score: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#6B7280',
  },
  winningScore: {
    color: '#059669',
  },
  vsText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#9CA3AF',
    paddingHorizontal: 16,
  },
  resultStatus: {
    alignItems: 'center',
  },
  statusText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#059669',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
  },
  emptyText: {
    fontSize: 16,
    color: '#9CA3AF',
    marginTop: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  confirmModal: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  confirmTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 24,
  },
  matchSummary: {
    alignItems: 'center',
    marginBottom: 24,
  },
  finalScore: {
    alignItems: 'center',
    marginBottom: 16,
  },
  finalTeamName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  finalScoreText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#059669',
    marginVertical: 8,
  },
  confirmQuestion: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
  },
  confirmButton: {
    flex: 1,
    backgroundColor: '#059669',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: 'white',
  },
});