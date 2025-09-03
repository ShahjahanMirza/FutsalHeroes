import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../services/supabase';

interface Player {
  id: string;
  user_id: string;
  position: string;
  jersey_number?: number;
  is_starter: boolean;
  profiles: {
    id: string;
    username: string;
    full_name?: string;
    avatar_url?: string;
  };
}

interface Formation {
  id: string;
  name: string;
  positions: {
    [key: string]: { x: number; y: number };
  };
}

interface TeamRosterProps {
  teamId: string;
  userRole: string;
  onRosterUpdated?: () => void;
}

const POSITIONS = [
  'Goalkeeper',
  'Defender',
  'Midfielder',
  'Forward',
  'Winger',
  'Pivot'
];

const FORMATIONS: Formation[] = [
  {
    id: '4-0',
    name: '4-0 (Diamond)',
    positions: {
      'Goalkeeper': { x: 50, y: 10 },
      'Defender': { x: 50, y: 35 },
      'Midfielder1': { x: 25, y: 60 },
      'Midfielder2': { x: 75, y: 60 },
      'Forward': { x: 50, y: 85 }
    }
  },
  {
    id: '3-1',
    name: '3-1 (Y Formation)',
    positions: {
      'Goalkeeper': { x: 50, y: 10 },
      'Defender1': { x: 25, y: 35 },
      'Defender2': { x: 75, y: 35 },
      'Midfielder': { x: 50, y: 60 },
      'Forward': { x: 50, y: 85 }
    }
  },
  {
    id: '2-2',
    name: '2-2 (Square)',
    positions: {
      'Goalkeeper': { x: 50, y: 10 },
      'Defender1': { x: 30, y: 40 },
      'Defender2': { x: 70, y: 40 },
      'Forward1': { x: 30, y: 75 },
      'Forward2': { x: 70, y: 75 }
    }
  }
];

export default function TeamRoster({ teamId, userRole, onRosterUpdated }: TeamRosterProps) {
  const [players, setPlayers] = useState<Player[]>([]);
  const [selectedFormation, setSelectedFormation] = useState<Formation>(FORMATIONS[0]);
  const [showFormationModal, setShowFormationModal] = useState(false);
  const [showPositionModal, setShowPositionModal] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (teamId) {
      fetchRoster();
    }
  }, [teamId]);

  const fetchRoster = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('team_members')
        .select(`
          id,
          user_id,
          position,
          jersey_number,
          is_starter,
          profiles (
            id,
            username,
            full_name,
            avatar_url
          )
        `)
        .eq('team_id', teamId)
        .order('is_starter', { ascending: false })
        .order('position');

      if (error) throw error;
      setPlayers(data || []);
    } catch (error) {
      console.error('Error fetching roster:', error);
    } finally {
      setLoading(false);
    }
  };

  const updatePlayerPosition = async (playerId: string, position: string) => {
    if (userRole !== 'Captain') {
      Alert.alert('Error', 'Only team captains can modify player positions');
      return;
    }

    try {
      const { error } = await supabase
        .from('team_members')
        .update({ position })
        .eq('id', playerId);

      if (error) throw error;
      
      Alert.alert('Success', 'Player position updated successfully');
      fetchRoster();
      onRosterUpdated?.();
    } catch (error) {
      console.error('Error updating player position:', error);
      Alert.alert('Error', 'Failed to update player position');
    }
  };

  const toggleStarterStatus = async (playerId: string, isStarter: boolean) => {
    if (userRole !== 'Captain') {
      Alert.alert('Error', 'Only team captains can modify starting lineup');
      return;
    }

    try {
      const { error } = await supabase
        .from('team_members')
        .update({ is_starter: !isStarter })
        .eq('id', playerId);

      if (error) throw error;
      
      fetchRoster();
      onRosterUpdated?.();
    } catch (error) {
      console.error('Error updating starter status:', error);
      Alert.alert('Error', 'Failed to update starter status');
    }
  };

  const updateJerseyNumber = async (playerId: string, jerseyNumber: number) => {
    if (userRole !== 'Captain') {
      Alert.alert('Error', 'Only team captains can assign jersey numbers');
      return;
    }

    // Check if jersey number is already taken
    const existingPlayer = players.find(p => p.jersey_number === jerseyNumber && p.id !== playerId);
    if (existingPlayer) {
      Alert.alert('Error', `Jersey number ${jerseyNumber} is already taken`);
      return;
    }

    try {
      const { error } = await supabase
        .from('team_members')
        .update({ jersey_number: jerseyNumber })
        .eq('id', playerId);

      if (error) throw error;
      
      Alert.alert('Success', 'Jersey number updated successfully');
      fetchRoster();
      onRosterUpdated?.();
    } catch (error) {
      console.error('Error updating jersey number:', error);
      Alert.alert('Error', 'Failed to update jersey number');
    }
  };

  const handlePositionChange = (position: string) => {
    if (selectedPlayer) {
      updatePlayerPosition(selectedPlayer.id, position);
      setSelectedPlayer(null);
      setShowPositionModal(false);
    }
  };

  const handleJerseyNumberPress = (player: Player) => {
    if (userRole !== 'Captain') return;

    Alert.prompt(
      'Jersey Number',
      `Enter jersey number for ${player.profiles.full_name || player.profiles.username}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Update',
          onPress: (text) => {
            const number = parseInt(text || '0');
            if (number > 0 && number <= 99) {
              updateJerseyNumber(player.id, number);
            } else {
              Alert.alert('Error', 'Please enter a valid jersey number (1-99)');
            }
          }
        }
      ],
      'plain-text',
      player.jersey_number?.toString() || ''
    );
  };

  const renderFormationField = () => {
    const starters = players.filter(p => p.is_starter).slice(0, 5);
    
    return (
      <View style={styles.formationField}>
        <Text style={styles.formationTitle}>{selectedFormation.name} Formation</Text>
        <View style={styles.field}>
          {/* Field markings */}
          <View style={styles.fieldMarkings}>
            <View style={styles.centerCircle} />
            <View style={styles.centerLine} />
            <View style={styles.goalArea1} />
            <View style={styles.goalArea2} />
          </View>
          
          {/* Players */}
          {Object.entries(selectedFormation.positions).map(([positionKey, coords], index) => {
            const player = starters[index];
            return (
              <TouchableOpacity
                key={positionKey}
                style={[
                  styles.playerDot,
                  {
                    left: `${coords.x - 5}%`,
                    top: `${coords.y - 5}%`,
                  }
                ]}
                onPress={() => {
                  if (player && userRole === 'Captain') {
                    setSelectedPlayer(player);
                    setShowPositionModal(true);
                  }
                }}
              >
                <Text style={styles.playerNumber}>
                  {player?.jersey_number || index + 1}
                </Text>
                {player && (
                  <Text style={styles.playerName}>
                    {player.profiles.username?.substring(0, 8) || 'Player'}
                  </Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
        
        {userRole === 'Captain' && (
          <TouchableOpacity
            style={styles.changeFormationButton}
            onPress={() => setShowFormationModal(true)}
          >
            <Ionicons name="swap-horizontal" size={16} color="#2563EB" />
            <Text style={styles.changeFormationText}>Change Formation</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const renderPlayerList = () => {
    const starters = players.filter(p => p.is_starter);
    const substitutes = players.filter(p => !p.is_starter);

    return (
      <View style={styles.playerList}>
        <View style={styles.playerSection}>
          <Text style={styles.sectionTitle}>Starting Lineup ({starters.length}/5)</Text>
          {starters.map(player => (
            <View key={player.id} style={styles.playerCard}>
              <View style={styles.playerInfo}>
                <View style={styles.jerseyNumber}>
                  <Text style={styles.jerseyText}>{player.jersey_number || '?'}</Text>
                </View>
                <View style={styles.playerDetails}>
                  <Text style={styles.playerName}>
                    {player.profiles.full_name || player.profiles.username}
                  </Text>
                  <Text style={styles.playerPosition}>{player.position || 'No Position'}</Text>
                </View>
              </View>
              {userRole === 'Captain' && (
                <View style={styles.playerActions}>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => handleJerseyNumberPress(player)}
                  >
                    <Ionicons name="shirt" size={16} color="#2563EB" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => {
                      setSelectedPlayer(player);
                      setShowPositionModal(true);
                    }}
                  >
                    <Ionicons name="location" size={16} color="#059669" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => toggleStarterStatus(player.id, player.is_starter)}
                  >
                    <Ionicons name="arrow-down" size={16} color="#D97706" />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ))}
        </View>

        <View style={styles.playerSection}>
          <Text style={styles.sectionTitle}>Substitutes ({substitutes.length})</Text>
          {substitutes.map(player => (
            <View key={player.id} style={styles.playerCard}>
              <View style={styles.playerInfo}>
                <View style={[styles.jerseyNumber, styles.substituteJersey]}>
                  <Text style={styles.jerseyText}>{player.jersey_number || '?'}</Text>
                </View>
                <View style={styles.playerDetails}>
                  <Text style={styles.playerName}>
                    {player.profiles.full_name || player.profiles.username}
                  </Text>
                  <Text style={styles.playerPosition}>{player.position || 'No Position'}</Text>
                </View>
              </View>
              {userRole === 'Captain' && (
                <View style={styles.playerActions}>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => handleJerseyNumberPress(player)}
                  >
                    <Ionicons name="shirt" size={16} color="#2563EB" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => {
                      setSelectedPlayer(player);
                      setShowPositionModal(true);
                    }}
                  >
                    <Ionicons name="location" size={16} color="#059669" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => toggleStarterStatus(player.id, player.is_starter)}
                  >
                    <Ionicons name="arrow-up" size={16} color="#059669" />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ))}
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading roster...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {renderFormationField()}
      {renderPlayerList()}

      {/* Formation Selection Modal */}
      <Modal
        visible={showFormationModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowFormationModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Formation</Text>
            <FlatList
              data={FORMATIONS}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.formationOption,
                    selectedFormation.id === item.id && styles.selectedFormation
                  ]}
                  onPress={() => {
                    setSelectedFormation(item);
                    setShowFormationModal(false);
                  }}
                >
                  <Text style={[
                    styles.formationOptionText,
                    selectedFormation.id === item.id && styles.selectedFormationText
                  ]}>
                    {item.name}
                  </Text>
                </TouchableOpacity>
              )}
            />
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setShowFormationModal(false)}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Position Selection Modal */}
      <Modal
        visible={showPositionModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowPositionModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Position</Text>
            <Text style={styles.modalSubtitle}>
              {selectedPlayer?.profiles.full_name || selectedPlayer?.profiles.username}
            </Text>
            <FlatList
              data={POSITIONS}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.positionOption,
                    selectedPlayer?.position === item && styles.selectedPosition
                  ]}
                  onPress={() => handlePositionChange(item)}
                >
                  <Text style={[
                    styles.positionOptionText,
                    selectedPlayer?.position === item && styles.selectedPositionText
                  ]}>
                    {item}
                  </Text>
                </TouchableOpacity>
              )}
            />
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => {
                setShowPositionModal(false);
                setSelectedPlayer(null);
              }}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  formationField: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  formationTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
    textAlign: 'center',
  },
  field: {
    height: 300,
    backgroundColor: '#22C55E',
    borderRadius: 8,
    position: 'relative',
    marginBottom: 16,
  },
  fieldMarkings: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  centerCircle: {
    position: 'absolute',
    top: '40%',
    left: '40%',
    width: '20%',
    height: '20%',
    borderRadius: 50,
    borderWidth: 2,
    borderColor: 'white',
  },
  centerLine: {
    position: 'absolute',
    top: '50%',
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: 'white',
  },
  goalArea1: {
    position: 'absolute',
    top: 0,
    left: '30%',
    width: '40%',
    height: '15%',
    borderBottomWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderColor: 'white',
  },
  goalArea2: {
    position: 'absolute',
    bottom: 0,
    left: '30%',
    width: '40%',
    height: '15%',
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderColor: 'white',
  },
  playerDot: {
    position: 'absolute',
    width: 40,
    height: 40,
    backgroundColor: '#2563EB',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },
  playerNumber: {
    fontSize: 12,
    fontWeight: '700',
    color: 'white',
  },
  playerName: {
    position: 'absolute',
    top: 42,
    fontSize: 10,
    fontWeight: '500',
    color: 'white',
    textAlign: 'center',
    width: 60,
    left: -10,
  },
  changeFormationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    gap: 6,
  },
  changeFormationText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#2563EB',
  },
  playerList: {
    gap: 20,
  },
  playerSection: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  playerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  playerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  jerseyNumber: {
    width: 32,
    height: 32,
    backgroundColor: '#2563EB',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  substituteJersey: {
    backgroundColor: '#6B7280',
  },
  jerseyText: {
    fontSize: 12,
    fontWeight: '700',
    color: 'white',
  },
  playerDetails: {
    flex: 1,
  },
  playerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  playerPosition: {
    fontSize: 14,
    color: '#6B7280',
  },
  playerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    width: 32,
    height: 32,
    backgroundColor: '#F3F4F6',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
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
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 20,
    textAlign: 'center',
  },
  formationOption: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: '#F9FAFB',
  },
  selectedFormation: {
    backgroundColor: '#EFF6FF',
  },
  formationOptionText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
    textAlign: 'center',
  },
  selectedFormationText: {
    color: '#2563EB',
  },
  positionOption: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: '#F9FAFB',
  },
  selectedPosition: {
    backgroundColor: '#EFF6FF',
  },
  positionOptionText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
    textAlign: 'center',
  },
  selectedPositionText: {
    color: '#2563EB',
  },
  cancelButton: {
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    marginTop: 16,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
  },
});