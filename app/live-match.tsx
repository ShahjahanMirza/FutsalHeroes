import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Modal,
  Dimensions,
  Alert,
  TextInput,
  Animated,
} from 'react-native';
import { PanGestureHandler, State } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import Header from '../components/Header';
import { supabase, checkAndAwardBadges } from '../services/supabase';
import { RealtimeChannel } from '@supabase/supabase-js';

const { width } = Dimensions.get('window');

interface Player {
  id: string;
  name: string;
  position: 'GK' | 'defender' | 'midfielder' | 'forward';
  goals: number;
  assists: number;
  saves?: number;
  conceded?: number;
  yellowCards?: number;
  redCards?: number;
  timePlayed: number;
  isOnField: boolean;
  positionX?: number;
  positionY?: number;
  jerseyNumber?: number;
}

interface Team {
  id: string;
  name: string;
  color: string;
  players: Player[];
  formation: string;
  selectedByUser?: boolean;
}

interface MatchEvent {
  id: string;
  type: 'goal' | 'assist' | 'save' | 'substitute' | 'conceded' | 'yellow_card' | 'red_card' | 'formation_change' | 'player_move';
  player: string;
  team: string;
  time: string;
  minute: number;
  eventData?: any;
}

interface LiveMatchState {
  id?: string;
  matchId: string;
  status: 'waiting' | 'active' | 'paused' | 'ended';
  currentHalf: number;
  elapsedTime: number;
  homeFormation: string;
  awayFormation: string;
  homeLineup: Player[];
  awayLineup: Player[];
  fieldEvents: MatchEvent[];
}

interface Formation {
  name: string;
  positions: { x: number; y: number }[];
}

const FORMATIONS: { [key: string]: Formation } = {
  '2-2': {
    name: '2-2',
    positions: [
      { x: 15, y: 90 }, // GK
      { x: 80, y: 60 }, // Defender 1
      { x: 80, y: 120 }, // Defender 2
      { x: 180, y: 70 }, // Forward 1
      { x: 180, y: 110 }, // Forward 2
    ],
  },
  '3-1': {
    name: '3-1',
    positions: [
      { x: 15, y: 90 }, // GK
      { x: 80, y: 45 }, // Defender 1
      { x: 80, y: 90 }, // Defender 2
      { x: 80, y: 135 }, // Defender 3
      { x: 180, y: 90 }, // Forward
    ],
  },
  '2-1-1': {
    name: '2-1-1',
    positions: [
      { x: 15, y: 90 }, // GK
      { x: 70, y: 65 }, // Defender 1
      { x: 70, y: 115 }, // Defender 2
      { x: 130, y: 90 }, // Midfielder
      { x: 190, y: 90 }, // Forward
    ],
  },
  '2-2-1': {
    name: '2-2-1',
    positions: [
      { x: 15, y: 90 }, // GK
      { x: 70, y: 60 }, // Defender 1
      { x: 70, y: 120 }, // Defender 2
      { x: 130, y: 70 }, // Midfielder 1
      { x: 130, y: 110 }, // Midfielder 2
      { x: 190, y: 90 }, // Forward
    ],
  },
  '2-1-2': {
    name: '2-1-2',
    positions: [
      { x: 15, y: 90 }, // GK
      { x: 70, y: 65 }, // Defender 1
      { x: 70, y: 115 }, // Defender 2
      { x: 130, y: 90 }, // Midfielder
      { x: 190, y: 70 }, // Forward 1
      { x: 190, y: 110 }, // Forward 2
    ],
  },
  '1-2-2': {
    name: '1-2-2',
    positions: [
      { x: 15, y: 90 }, // GK
      { x: 80, y: 90 }, // Defender
      { x: 130, y: 70 }, // Midfielder 1
      { x: 130, y: 110 }, // Midfielder 2
      { x: 190, y: 70 }, // Forward 1
      { x: 190, y: 110 }, // Forward 2
    ],
  },
  '3-2-1': {
    name: '3-2-1',
    positions: [
      { x: 15, y: 90 }, // GK
      { x: 70, y: 50 }, // Defender 1
      { x: 70, y: 90 }, // Defender 2
      { x: 70, y: 130 }, // Defender 3
      { x: 130, y: 70 }, // Midfielder 1
      { x: 130, y: 110 }, // Midfielder 2
      { x: 190, y: 90 }, // Forward
    ],
  },
  '3-1-2': {
    name: '3-1-2',
    positions: [
      { x: 15, y: 90 }, // GK
      { x: 70, y: 50 }, // Defender 1
      { x: 70, y: 90 }, // Defender 2
      { x: 70, y: 130 }, // Defender 3
      { x: 130, y: 90 }, // Midfielder
      { x: 190, y: 70 }, // Forward 1
      { x: 190, y: 110 }, // Forward 2
    ],
  },
  '2-3-1': {
    name: '2-3-1',
    positions: [
      { x: 15, y: 90 }, // GK
      { x: 70, y: 65 }, // Defender 1
      { x: 70, y: 115 }, // Defender 2
      { x: 130, y: 50 }, // Midfielder 1
      { x: 130, y: 90 }, // Midfielder 2
      { x: 130, y: 130 }, // Midfielder 3
      { x: 190, y: 90 }, // Forward
    ],
  },
};

export default function LiveMatch() {
  const params = useLocalSearchParams();
  const matchId = params.matchId as string || 'demo-match';
  
  // Core match state
  const [homeScore, setHomeScore] = useState(0);
  const [awayScore, setAwayScore] = useState(0);
  const [matchTime, setMatchTime] = useState('00:00');
  const [isRunning, setIsRunning] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [currentHalf, setCurrentHalf] = useState(1);
  
  // Real-time and sync state
  const [liveMatchState, setLiveMatchState] = useState<LiveMatchState | null>(null);
  const [realtimeChannel, setRealtimeChannel] = useState<RealtimeChannel | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'syncing' | 'synced' | 'error'>('syncing');
  
  // UI state
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [showPlayerModal, setShowPlayerModal] = useState(false);
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [showSubModal, setShowSubModal] = useState(false);
  const [showEndMatchModal, setShowEndMatchModal] = useState(false);
  const [showTeamSelectionModal, setShowTeamSelectionModal] = useState(false);
  const [showFormationModal, setShowFormationModal] = useState(false);
  const [showConfirmationModal, setShowConfirmationModal] = useState(false);
  const [showTeamNamesModal, setShowTeamNamesModal] = useState(false);
  
  // Match events and user state
  const [matchEvents, setMatchEvents] = useState<MatchEvent[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string>('');
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [opponentConfirmed, setOpponentConfirmed] = useState(false);
  const [userConfirmed, setUserConfirmed] = useState(false);
  
  // Team names
  const [homeTeamName, setHomeTeamName] = useState('Home Team');
  const [awayTeamName, setAwayTeamName] = useState('Away Team');
  
  // User's captained teams
  const [userCaptainedTeams, setUserCaptainedTeams] = useState<any[]>([]);
  const [loadingTeams, setLoadingTeams] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  
  // Draggable player refs
  const playerRefs = useRef<{ [key: string]: Animated.ValueXY }>({});

  // Team data with enhanced formation support
  const [homeTeam, setHomeTeam] = useState<Team>({
    id: 'home',
    name: 'Home Team',
    color: '#EF4444',
    formation: '2-2',
    selectedByUser: false,
    players: [
      { id: '1', name: 'Goalkeeper', position: 'GK', goals: 0, assists: 0, saves: 0, conceded: 0, timePlayed: 0, isOnField: true, positionX: 15, positionY: 90, jerseyNumber: 1 },
      { id: '2', name: 'Defender 1', position: 'defender', goals: 0, assists: 0, timePlayed: 0, isOnField: true, positionX: 60, positionY: 30, jerseyNumber: 2 },
      { id: '3', name: 'Defender 2', position: 'defender', goals: 0, assists: 0, timePlayed: 0, isOnField: true, positionX: 60, positionY: 60, jerseyNumber: 3 },
      { id: '4', name: 'Forward 1', position: 'forward', goals: 0, assists: 0, timePlayed: 0, isOnField: true, positionX: 120, positionY: 35, jerseyNumber: 4 },
      { id: '5', name: 'Forward 2', position: 'forward', goals: 0, assists: 0, timePlayed: 0, isOnField: true, positionX: 120, positionY: 55, jerseyNumber: 5 },
      { id: '6', name: 'Sub 1', position: 'midfielder', goals: 0, assists: 0, timePlayed: 0, isOnField: false, jerseyNumber: 6 },
      { id: '7', name: 'Sub 2', position: 'defender', goals: 0, assists: 0, timePlayed: 0, isOnField: false, jerseyNumber: 7 },
    ],
  });

  const [awayTeam, setAwayTeam] = useState<Team>({
    id: 'away',
    name: 'Away Team',
    color: '#3B82F6',
    formation: '2-2',
    selectedByUser: false,
    players: [
      { id: '8', name: 'Goalkeeper', position: 'GK', goals: 0, assists: 0, saves: 0, conceded: 0, timePlayed: 0, isOnField: true, positionX: 285, positionY: 90, jerseyNumber: 1 },
      { id: '9', name: 'Defender 1', position: 'defender', goals: 0, assists: 0, timePlayed: 0, isOnField: true, positionX: 240, positionY: 30, jerseyNumber: 2 },
      { id: '10', name: 'Defender 2', position: 'defender', goals: 0, assists: 0, timePlayed: 0, isOnField: true, positionX: 240, positionY: 60, jerseyNumber: 3 },
      { id: '11', name: 'Forward 1', position: 'forward', goals: 0, assists: 0, timePlayed: 0, isOnField: true, positionX: 180, positionY: 35, jerseyNumber: 4 },
      { id: '12', name: 'Forward 2', position: 'forward', goals: 0, assists: 0, timePlayed: 0, isOnField: true, positionX: 180, positionY: 55, jerseyNumber: 5 },
      { id: '13', name: 'Sub 1', position: 'midfielder', goals: 0, assists: 0, timePlayed: 0, isOnField: false, jerseyNumber: 6 },
      { id: '14', name: 'Sub 2', position: 'defender', goals: 0, assists: 0, timePlayed: 0, isOnField: false, jerseyNumber: 7 },
    ],
  });

  // Fetch user's captained teams
  const fetchUserCaptainedTeams = async (userId: string) => {
    setLoadingTeams(true);
    try {
      const { data, error } = await supabase
        .from('team_members')
        .select(`
          teams (
            id,
            name,
            avatar_url,
            level,
            wins,
            losses
          )
        `)
        .eq('user_id', userId)
        .eq('role', 'Captain');

      if (error) throw error;
      const teams = data?.map(item => item.teams).filter(Boolean) || [];
      setUserCaptainedTeams(teams);
    } catch (error) {
      console.error('Error fetching captained teams:', error);
      Alert.alert('Error', 'Failed to load your teams. Please try again.');
    } finally {
      setLoadingTeams(false);
    }
  };

  useEffect(() => {
    const initializeMatch = async () => {
      await getCurrentUser();
      const user = await supabase.auth.getUser();
      if (user.data.user) {
        await fetchUserCaptainedTeams(user.data.user.id);
      }
      setShowTeamSelectionModal(true);
      setIsInitialized(true);
    };
    
    initializeMatch();
  }, []);

  // Real-time synchronization functions
  const initializeLiveMatch = async (userId: string) => {
    try {
      // Create or join live match
      const { data: existingMatch } = await supabase
        .from('live_matches')
        .select('*')
        .eq('status', 'active')
        .single();

      let currentMatchId = existingMatch?.id;
      
      if (!existingMatch) {
        const { data: newMatch, error } = await supabase
          .from('live_matches')
          .insert({
            home_team_id: homeTeam.id,
            away_team_id: awayTeam.id,
            home_score: homeScore,
            away_score: awayScore,
            current_half: currentHalf,
            match_time: matchTime,
            status: 'active',
            created_by: userId
          })
          .select()
          .single();
        
        if (error) throw error;
        currentMatchId = newMatch.id;
      }
      
      setLiveMatchState({
        id: currentMatchId,
        matchId: currentMatchId,
        status: 'active',
        currentHalf,
        elapsedTime: seconds,
        homeFormation: homeTeam.formation,
        awayFormation: awayTeam.formation,
        homeLineup: homeTeam.players,
        awayLineup: awayTeam.players,
        fieldEvents: []
      });
      
      // Setup real-time subscription
      setupRealtimeSubscription(currentMatchId);
      
    } catch (error) {
      console.error('Error initializing live match:', error);
      setSyncStatus('error');
    }
  };

  const setupRealtimeSubscription = (matchId: string) => {
    const channel = supabase
      .channel(`live_match_${matchId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'live_match_events',
          filter: `match_id=eq.${matchId}`
        },
        handleRealtimeEvent
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public', 
          table: 'live_matches',
          filter: `id=eq.${matchId}`
        },
        handleMatchUpdate
      )
      .subscribe((status) => {
        setIsConnected(status === 'SUBSCRIBED');
        setSyncStatus(status === 'SUBSCRIBED' ? 'synced' : 'syncing');
      });
    
    setRealtimeChannel(channel);
  };

  const handleRealtimeEvent = (payload: any) => {
    const { eventType, new: newRecord, old: oldRecord } = payload;
    
    if (eventType === 'INSERT') {
      const event: MatchEvent = {
        id: newRecord.id,
        type: newRecord.event_type,
        player: newRecord.player_name,
        team: newRecord.team_name,
        time: newRecord.match_time,
        minute: newRecord.minute,
        eventData: newRecord.event_data
      };
      
      setMatchEvents(prev => [event, ...prev]);
      
      // Update player stats based on event
      if (event.type === 'goal') {
        updatePlayerStats(newRecord.player_id, 'goals', 1);
      } else if (event.type === 'assist') {
        updatePlayerStats(newRecord.player_id, 'assists', 1);
      } else if (event.type === 'save') {
        updatePlayerStats(newRecord.player_id, 'saves', 1);
      } else if (event.type === 'conceded') {
        updatePlayerStats(newRecord.player_id, 'conceded', 1);
      }
    }
  };

  const handleMatchUpdate = (payload: any) => {
    const { new: newRecord } = payload;
    
    setHomeScore(newRecord.home_score);
    setAwayScore(newRecord.away_score);
    setMatchTime(newRecord.match_time);
    setCurrentHalf(newRecord.current_half);
  };

  const syncMatchState = async () => {
    if (!liveMatchState?.id || !currentUserId) return;
    
    try {
      setSyncStatus('syncing');
      
      const { error } = await supabase
        .from('live_matches')
        .update({
          home_score: homeScore,
          away_score: awayScore,
          match_time: matchTime,
          current_half: currentHalf,
          updated_at: new Date().toISOString()
        })
        .eq('id', liveMatchState.id);
      
      if (error) throw error;
      
      setSyncStatus('synced');
    } catch (error) {
      console.error('Error syncing match state:', error);
      setSyncStatus('error');
    }
  };

  const broadcastEvent = async (event: Omit<MatchEvent, 'id' | 'time'>) => {
    if (!liveMatchState?.id || !currentUserId) return;
    
    try {
      const { error } = await supabase
        .from('live_match_events')
        .insert({
          match_id: liveMatchState.id,
          event_type: event.type,
          player_name: event.player,
          team_name: event.team,
          match_time: matchTime,
          minute: event.minute,
          event_data: event.eventData,
          created_by: currentUserId
        });
      
      if (error) throw error;
    } catch (error) {
      console.error('Error broadcasting event:', error);
    }
  };

  const updatePlayerStats = (playerId: string, stat: string, value: number) => {
    const updateTeam = (team: Team) => {
      return {
        ...team,
        players: team.players.map(player => {
          if (player.id === playerId) {
            const updatedPlayer = { ...player };
            if (stat === 'goals') {
              updatedPlayer.goals += value;
            } else if (stat === 'assists') {
              updatedPlayer.assists += value;
            } else if (stat === 'saves' && player.position === 'GK') {
              updatedPlayer.saves = (updatedPlayer.saves || 0) + value;
            } else if (stat === 'conceded' && player.position === 'GK') {
              updatedPlayer.conceded = (updatedPlayer.conceded || 0) + value;
            }
            return updatedPlayer;
          }
          return player;
        })
      };
    };

    if (homeTeam.players.find(p => p.id === playerId)) {
      setHomeTeam(updateTeam(homeTeam));
    } else {
      setAwayTeam(updateTeam(awayTeam));
    }
  };

  // Formation management functions
  const applyFormation = (teamId: string, formation: keyof typeof FORMATIONS) => {
    changeFormation(teamId, formation);
  };

  const changeFormation = (teamId: string, formation: string) => {
    const newPositions = FORMATIONS[formation as keyof typeof FORMATIONS];
    
    if (teamId === 'home') {
      setHomeTeam(prev => {
        const availablePlayers = prev.players.slice(0, newPositions.positions.length);
        const benchPlayers = prev.players.slice(newPositions.positions.length);
        
        const updatedTeam = { ...prev, formation };
        updatedTeam.players = prev.players.map((player, index) => {
          if (index < newPositions.positions.length) {
            const position = newPositions.positions[index];
            return {
              ...player,
              isOnField: true,
              positionX: position.x,
              positionY: position.y
            };
          } else {
            return {
              ...player,
              isOnField: false
            };
          }
        });
        return updatedTeam;
      });
    } else {
      setAwayTeam(prev => {
        const availablePlayers = prev.players.slice(0, newPositions.positions.length);
        const benchPlayers = prev.players.slice(newPositions.positions.length);
        
        const updatedTeam = { ...prev, formation };
        updatedTeam.players = prev.players.map((player, index) => {
          if (index < newPositions.positions.length) {
            const position = newPositions.positions[index];
            return {
              ...player,
              isOnField: true,
              positionX: 300 - position.x, // Mirror for away team
              positionY: position.y
            };
          } else {
            return {
              ...player,
              isOnField: false
            };
          }
        });
        return updatedTeam;
      });
    }
    
    // Broadcast formation change
    broadcastEvent({
      type: 'formation_change',
      player: '',
      team: teamId === 'home' ? homeTeam.name : awayTeam.name,
      minute: Math.floor(seconds / 60),
      eventData: { formation }
    });
  };

  // Get available formations based on team size
  const getAvailableFormations = useCallback((team: Team) => {
    const playerCount = team.players.length;
    return Object.keys(FORMATIONS).filter(formation => {
      const formationPositions = FORMATIONS[formation as keyof typeof FORMATIONS].positions.length;
      return formationPositions <= playerCount;
    });
  }, []);

  // Memoize available formations for home team
  const availableHomeFormations = useMemo(() => {
    return getAvailableFormations(homeTeam);
  }, [homeTeam.players.length, getAvailableFormations]);

  const updatePlayerPosition = (playerId: string, x: number, y: number) => {
    const updateTeam = (team: Team) => {
      return {
        ...team,
        players: team.players.map(player => 
          player.id === playerId 
            ? { ...player, positionX: x, positionY: y }
            : player
        )
      };
    };
    
    setHomeTeam(prev => {
      const player = prev.players.find(p => p.id === playerId);
      return player ? updateTeam(prev) : prev;
    });
    
    setAwayTeam(prev => {
      const player = prev.players.find(p => p.id === playerId);
      return player ? updateTeam(prev) : prev;
    });
    
    // Broadcast player movement
    broadcastEvent({
      type: 'player_move',
      player: '',
      team: homeTeam.players.find(p => p.id === playerId) ? homeTeam.name : awayTeam.name,
      minute: Math.floor(seconds / 60),
      eventData: { x, y }
    });
  };

  // Cleanup subscription on unmount
  useEffect(() => {
    return () => {
      if (realtimeChannel) {
        realtimeChannel.unsubscribe();
      }
    };
  }, [realtimeChannel]);

  // Sync match state periodically
  useEffect(() => {
    const interval = setInterval(syncMatchState, 5000); // Sync every 5 seconds
    return () => clearInterval(interval);
  }, [liveMatchState?.id, homeScore, awayScore, matchTime, currentHalf]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRunning) {
      interval = setInterval(() => {
        setSeconds(prev => {
          const newSeconds = prev + 1;
          const minutes = Math.floor(newSeconds / 60);
          const secs = newSeconds % 60;
          setMatchTime(`${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`);
          
          // Update time played for players on field
          updatePlayersTime();
          
          return newSeconds;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRunning]);

  const getCurrentUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setCurrentUserId(user.id);
        await initializeLiveMatch(user.id);
      }
    } catch (error) {
      console.error('Error getting current user:', error);
    }
  };

  const updatePlayersTime = () => {
    setHomeTeam(prev => ({
      ...prev,
      players: prev.players.map(player => 
        player.isOnField ? { ...player, timePlayed: player.timePlayed + 1 } : player
      )
    }));
    
    setAwayTeam(prev => ({
      ...prev,
      players: prev.players.map(player => 
        player.isOnField ? { ...player, timePlayed: player.timePlayed + 1 } : player
      )
    }));
  };

  const toggleTimer = () => {
    setIsRunning(!isRunning);
  };

  const handlePlayerPress = (player: Player) => {
    setSelectedPlayer(player);
    setShowPlayerModal(true);
  };

  const handlePlayerAction = async (action: string) => {
    if (!selectedPlayer) return;

    const currentMinute = Math.floor(seconds / 60);
    const event: MatchEvent = {
      id: Date.now().toString(),
      type: action as any,
      player: selectedPlayer.name,
      team: homeTeam.players.find(p => p.id === selectedPlayer.id) ? homeTeam.name : awayTeam.name,
      time: matchTime,
      minute: currentMinute,
    };

    setMatchEvents(prev => [event, ...prev]);

    // Update player stats
    const updateTeam = (team: Team) => {
      return {
        ...team,
        players: team.players.map(player => {
          if (player.id === selectedPlayer.id) {
            const updatedPlayer = { ...player };
            if (action === 'goal') {
              updatedPlayer.goals += 1;
              // Update team score
              if (team.id === 'home') {
                setHomeScore(prev => prev + 1);
              } else {
                setAwayScore(prev => prev + 1);
              }
            } else if (action === 'assist') {
              updatedPlayer.assists += 1;
            } else if (action === 'save' && player.position === 'GK') {
              updatedPlayer.saves = (updatedPlayer.saves || 0) + 1;
            } else if (action === 'conceded' && player.position === 'GK') {
              updatedPlayer.conceded = (updatedPlayer.conceded || 0) + 1;
            } else if (action === 'yellow_card') {
              updatedPlayer.yellowCards = (updatedPlayer.yellowCards || 0) + 1;
            } else if (action === 'red_card') {
              updatedPlayer.redCards = (updatedPlayer.redCards || 0) + 1;
              // Remove player from field if red card
              updatedPlayer.isOnField = false;
            }
            return updatedPlayer;
          }
          return player;
        })
      };
    };

    if (homeTeam.players.find(p => p.id === selectedPlayer.id)) {
      setHomeTeam(updateTeam(homeTeam));
    } else {
      setAwayTeam(updateTeam(awayTeam));
    }

    // Broadcast event to real-time
    await broadcastEvent({
      type: action as any,
      player: selectedPlayer.name,
      team: homeTeam.players.find(p => p.id === selectedPlayer.id) ? homeTeam.name : awayTeam.name,
      minute: currentMinute,
      eventData: { playerId: selectedPlayer.id }
    });

    setShowPlayerModal(false);
    setShowSuccessPopup(true);
    setTimeout(() => setShowSuccessPopup(false), 2000);
  };

  const handleSubstitution = (benchPlayer: Player) => {
    if (!selectedPlayer) return;

    const updateTeamSubs = (team: Team) => {
      return {
        ...team,
        players: team.players.map(player => {
          if (player.id === selectedPlayer.id) {
            return { ...player, isOnField: false };
          } else if (player.id === benchPlayer.id) {
            return { ...player, isOnField: true };
          }
          return player;
        })
      };
    };

    if (homeTeam.players.find(p => p.id === selectedPlayer.id)) {
      setHomeTeam(updateTeamSubs(homeTeam));
    } else {
      setAwayTeam(updateTeamSubs(awayTeam));
    }

    // Add substitution event
    const event: MatchEvent = {
      id: Date.now().toString(),
      type: 'substitute',
      player: `${selectedPlayer.name} → ${benchPlayer.name}`,
      team: homeTeam.players.find(p => p.id === selectedPlayer.id) ? homeTeam.name : awayTeam.name,
      time: matchTime,
      minute: Math.floor(seconds / 60),
    };

    setMatchEvents(prev => [event, ...prev]);
    setShowSubModal(false);
    setShowPlayerModal(false);
    setShowSuccessPopup(true);
    setTimeout(() => setShowSuccessPopup(false), 2000);
  };

  const addGoal = (team: 'home' | 'away') => {
    if (team === 'home') {
      setHomeScore(prev => prev + 1);
    } else {
      setAwayScore(prev => prev + 1);
    }

    // Add conceded goal for opposing goalkeeper
    const opposingTeam = team === 'home' ? awayTeam : homeTeam;
    const goalkeeper = opposingTeam.players.find(p => p.position === 'GK' && p.isOnField);
    
    if (goalkeeper) {
      const updateTeam = team === 'home' ? setAwayTeam : setHomeTeam;
      updateTeam(prev => ({
        ...prev,
        players: prev.players.map(player => 
          player.id === goalkeeper.id 
            ? { ...player, conceded: (player.conceded || 0) + 1 }
            : player
        )
      }));
    }
  };

  const endMatch = async () => {
    try {
      // First, save match as pending confirmation
      const { data: matchData, error: matchError } = await supabase
        .from('matches')
        .insert({
          home_team_name: homeTeam.name,
          away_team_name: awayTeam.name,
          home_score: homeScore,
          away_score: awayScore,
          match_date: new Date().toISOString(),
          duration: seconds,
          status: 'pending_confirmation',
          events: matchEvents,
          home_confirmed: selectedTeamId === 'home',
          away_confirmed: selectedTeamId === 'away',
          created_by: currentUser?.id,
        })
        .select()
        .single();

      if (matchError) throw matchError;

      // Broadcast match end event for real-time sync
      await broadcastEvent({
        type: 'match_end',
        matchId: liveMatchState?.id || matchId,
        teamId: selectedTeamId || 'home',
        eventData: {
          homeScore,
          awayScore,
          homeConfirmed: selectedTeamId === 'home',
          awayConfirmed: selectedTeamId === 'away',
          matchDbId: matchData.id
        }
      });

      // Update live match state to ended
      if (liveMatchState?.id) {
        await supabase
          .from('live_matches')
          .update({
            status: 'ended',
            home_score: homeScore,
            away_score: awayScore,
            home_confirmed: selectedTeamId === 'home',
            away_confirmed: selectedTeamId === 'away',
            match_db_id: matchData.id
          })
          .eq('id', liveMatchState.id);
      }

      setShowEndMatchModal(false);
      
      if (selectedTeamId === 'home' && selectedTeamId === 'away') {
        // Both teams confirmed (shouldn't happen in real scenario)
        await finalizeMatch(matchData.id);
      } else {
        Alert.alert(
          'Match Confirmation Sent', 
          'Your match result has been submitted. Waiting for opponent confirmation to finalize the match.',
          [{ text: 'OK', onPress: () => router.back() }]
        );
      }
    } catch (error) {
      console.error('Error ending match:', error);
      Alert.alert('Error', 'Failed to end match');
    }
  };

  const finalizeMatch = async (matchDbId: string) => {
    try {
      // Update match status to completed
      await supabase
        .from('matches')
        .update({ status: 'completed' })
        .eq('id', matchDbId);

      // Update player statistics and check badges
      try {
        const allPlayers = [...homeTeam.players, ...awayTeam.players];
        
        for (const player of allPlayers) {
          // Only update stats for players who actually played
          if (player.timePlayed > 0) {
            const playerStats = {
              goals: player.goals,
              assists: player.assists,
              saves: player.saves || 0,
              conceded: player.conceded || 0,
              matches_played: 1,
              time_played: player.timePlayed,
            };

            // Update player stats in database
            await supabase.rpc('update_player_match_stats', {
              player_id: player.id,
              stats: playerStats
            });

            // Check and award badges for this player
            await checkAndAwardBadges(player.id);
          }
        }
      } catch (badgeError) {
        console.error('Error updating player stats or checking badges:', badgeError);
        // Don't prevent match finalization if badge checking fails
      }

      Alert.alert('Match Finalized', 'Both teams have confirmed the result. Match has been saved successfully!', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (error) {
      console.error('Error finalizing match:', error);
      Alert.alert('Error', 'Failed to finalize match data');
    }
  };

  const handleOpponentConfirmation = async (eventData: any) => {
    if (eventData.matchDbId) {
      // Check if both teams have now confirmed
      const { data: matchData } = await supabase
        .from('matches')
        .select('home_confirmed, away_confirmed')
        .eq('id', eventData.matchDbId)
        .single();

      if (matchData?.home_confirmed && matchData?.away_confirmed) {
        await finalizeMatch(eventData.matchDbId);
      }
    }
  };

  const undoLastEvent = () => {
    if (matchEvents.length === 0) return;

    const lastEvent = matchEvents[0];
    
    // Undo the event effects
    if (lastEvent.type === 'goal') {
      if (lastEvent.team === homeTeam.name) {
        setHomeScore(prev => Math.max(0, prev - 1));
      } else {
        setAwayScore(prev => Math.max(0, prev - 1));
      }
    }

    // Remove the event
    setMatchEvents(prev => prev.slice(1));
    
    Alert.alert('Event Undone', 'Last event has been removed');
  };

  const setTeamNames = () => {
    setHomeTeam(prev => ({ ...prev, name: homeTeamName }));
    setAwayTeam(prev => ({ ...prev, name: awayTeamName }));
    setShowTeamNamesModal(false);
  };

  // Helper function to detect player collision
  const detectPlayerCollision = (draggedPlayer: Player, draggedTeam: Team, newX: number, newY: number) => {
    const playerSize = 40;
    const collisionThreshold = 30;
    
    // Check collision with players from the same team
    const teamPlayers = draggedTeam.players.filter(p => p.isOnField && p.id !== draggedPlayer.id);
    
    for (const otherPlayer of teamPlayers) {
      const distance = Math.sqrt(
        Math.pow(newX - (otherPlayer.positionX || 0), 2) + 
        Math.pow(newY - (otherPlayer.positionY || 0), 2)
      );
      
      if (distance < collisionThreshold) {
        return otherPlayer;
      }
    }
    
    return null;
  };

  // Function to swap player positions
  const swapPlayerPositions = (player1: Player, player2: Player, team: Team) => {
    const player1X = player1.positionX || 0;
    const player1Y = player1.positionY || 0;
    const player2X = player2.positionX || 0;
    const player2Y = player2.positionY || 0;
    
    const updatedPlayers = team.players.map(p => {
      if (p.id === player1.id) {
        return { ...p, positionX: player2X, positionY: player2Y };
      } else if (p.id === player2.id) {
        return { ...p, positionX: player1X, positionY: player1Y };
      }
      return p;
    });
    
    if (team === homeTeam) {
      setHomeTeam({ ...homeTeam, players: updatedPlayers });
    } else {
      setAwayTeam({ ...awayTeam, players: updatedPlayers });
    }
    
    // Update animation refs
    if (playerRefs.current[player1.id]) {
      playerRefs.current[player1.id].setOffset({ x: player2X, y: player2Y });
      playerRefs.current[player1.id].setValue({ x: 0, y: 0 });
    }
    if (playerRefs.current[player2.id]) {
      playerRefs.current[player2.id].setOffset({ x: player1X, y: player1Y });
      playerRefs.current[player2.id].setValue({ x: 0, y: 0 });
    }
  };

  const renderPlayer = (player: Player, team: Team) => {
    if (!player.isOnField) return null;
    
    // Only show players from the selected team
    if (selectedTeamId && selectedTeamId !== team.id) return null;
    
    const playerRef = playerRefs.current[player.id] || new Animated.ValueXY({ x: player.positionX || 0, y: player.positionY || 0 });
    if (!playerRefs.current[player.id]) {
      playerRefs.current[player.id] = playerRef;
    }

    // Check if this player belongs to the user's selected team
    const isUserTeam = selectedTeamId === team.id;

    const onGestureEvent = Animated.event(
      [{ nativeEvent: { translationX: playerRef.x, translationY: playerRef.y } }],
      { useNativeDriver: false }
    );

    const onHandlerStateChange = useCallback((event: any) => {
      if (event.nativeEvent.state === State.END) {
        const { translationX, translationY } = event.nativeEvent;
        
        // Field boundaries
        const fieldWidth = 300;
        const fieldHeight = 200;
        const playerSize = 40;
        
        const newX = Math.max(0, Math.min(fieldWidth - playerSize, (player.positionX || 0) + translationX));
        const newY = Math.max(0, Math.min(fieldHeight - playerSize, (player.positionY || 0) + translationY));
        
        // Check for collision with other players
        const collidedPlayer = detectPlayerCollision(player, team, newX, newY);
        
        if (collidedPlayer) {
          // Swap positions with the collided player
          swapPlayerPositions(player, collidedPlayer, team);
        } else {
          // Update player position normally
          const updatedPlayer = { ...player, positionX: newX, positionY: newY };
          
          if (team === homeTeam) {
            const updatedPlayers = homeTeam.players.map(p => p.id === player.id ? updatedPlayer : p);
            setHomeTeam({ ...homeTeam, players: updatedPlayers });
          } else {
            const updatedPlayers = awayTeam.players.map(p => p.id === player.id ? updatedPlayer : p);
            setAwayTeam({ ...awayTeam, players: updatedPlayers });
          }
          
          // Reset animation values
          playerRef.setOffset({ x: newX, y: newY });
          playerRef.setValue({ x: 0, y: 0 });
        }
        
        // Broadcast player movement
        broadcastEvent({
          type: 'player_move',
          playerId: player.id,
          teamId: team === homeTeam ? 'home' : 'away',
          eventData: { positionX: newX, positionY: newY }
        });
      }
    }, [player, team, homeTeam, awayTeam]);
    
    return (
      <PanGestureHandler
        onGestureEvent={onGestureEvent}
        onHandlerStateChange={onHandlerStateChange}
      >
        <Animated.View
          style={[
            {
              transform: [
                { translateX: playerRef.x },
                { translateY: playerRef.y }
              ]
            }
          ]}
        >
          <View style={styles.playerCard}>
            <TouchableOpacity
              style={[styles.playerButton, { backgroundColor: team.color }]}
              onPress={() => isUserTeam ? handlePlayerPress(player) : null}
            >
              <Text style={styles.playerName}>{player.name}</Text>
              <Text style={styles.playerJersey}>#{player.jerseyNumber}</Text>
            </TouchableOpacity>
            
            {/* Only show action buttons for user's team */}
             {isUserTeam && (
               <View style={styles.playerActions}>
                 <TouchableOpacity
                   style={[styles.actionBtn, styles.goalBtn]}
                   onPress={() => {
                     setSelectedPlayer(player);
                     handlePlayerAction('goal');
                   }}
                 >
                   <Text style={styles.actionBtnText}>⚽</Text>
                 </TouchableOpacity>
                 
                 <TouchableOpacity
                   style={[styles.actionBtn, styles.assistBtn]}
                   onPress={() => {
                     setSelectedPlayer(player);
                     handlePlayerAction('assist');
                   }}
                 >
                   <Text style={styles.actionBtnText}>🅰️</Text>
                 </TouchableOpacity>
                 
                 <TouchableOpacity
                   style={[styles.actionBtn, styles.subBtn]}
                   onPress={() => {
                     setSelectedPlayer(player);
                     setShowSubModal(true);
                   }}
                 >
                   <Text style={styles.actionBtnText}>↔️</Text>
                 </TouchableOpacity>
               </View>
             )}
          </View>
        </Animated.View>
      </PanGestureHandler>
    );
  };

  const getBenchPlayers = (team: Team) => {
    return team.players.filter(player => !player.isOnField);
  };

  // Prevent rendering until initialized to avoid hooks error
  if (!isInitialized) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading match...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Header title="Live Match" showBackButton onBackPress={() => router.back()} />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Match Header */}
        <View style={styles.matchHeader}>
          <View style={styles.liveIndicator}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>LIVE</Text>
          </View>
          <Text style={styles.timer}>{matchTime}</Text>
          <TouchableOpacity
            style={[styles.timerButton, { backgroundColor: isRunning ? '#EF4444' : '#10B981' }]}
            onPress={toggleTimer}
          >
            <Text style={styles.timerButtonText}>{isRunning ? 'Pause' : 'Start'}</Text>
          </TouchableOpacity>
        </View>

        {/* Score Display */}
        <View style={styles.scoreContainer}>
          <View style={styles.teamScore}>
            <Text style={styles.teamName}>{homeTeam.name}</Text>
            <View style={[styles.scoreCircle, { backgroundColor: '#FECACA' }]}>
              <Text style={[styles.scoreText, { color: '#EF4444' }]}>{homeScore}</Text>
            </View>
          </View>

          <Text style={styles.vsText}>VS</Text>

          <View style={styles.teamScore}>
            <Text style={styles.teamName}>{awayTeam.name}</Text>
            <View style={[styles.scoreCircle, { backgroundColor: '#BFDBFE' }]}>
              <Text style={[styles.scoreText, { color: '#3B82F6' }]}>{awayScore}</Text>
            </View>
          </View>
        </View>

        {/* Formation Controls */}
        <View style={styles.formationControls}>
          <Text style={styles.formationTitle}>Formation</Text>
          <View style={styles.formationButtons}>
            {availableHomeFormations.map((formation) => (
              <TouchableOpacity
                key={formation}
                style={[
                  styles.formationButton,
                  homeTeam.formation === formation && styles.activeFormationButton
                ]}
                onPress={() => applyFormation('home', formation as keyof typeof FORMATIONS)}
              >
                <Text style={[
                  styles.formationButtonText,
                  homeTeam.formation === formation && styles.activeFormationButtonText
                ]}>{formation}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Futsal Field */}
        <View style={styles.field}>
          <View style={styles.fieldBorder}>
            <View style={styles.centerLine} />
            <View style={styles.centerCircle} />
            <View style={[styles.goal, styles.leftGoal]} />
            <View style={[styles.goal, styles.rightGoal]} />
            
            {/* Field markings */}
            <View style={styles.penaltyAreaLeft} />
            <View style={styles.penaltyAreaRight} />
            <View style={styles.goalAreaLeft} />
            <View style={styles.goalAreaRight} />
          </View>

          {/* Home Team Players */}
          {homeTeam.players.filter(p => p.isOnField).map((player) => (
            <View 
              key={player.id} 
              style={[
                styles.playerContainer, 
                { 
                  position: 'absolute',
                  left: player.positionX || 0,
                  top: player.positionY || 0
                }
              ]}
            >
              {renderPlayer(player, homeTeam)}
            </View>
          ))}

          {/* Away Team Players */}
          {awayTeam.players.filter(p => p.isOnField).map((player) => (
            <View 
              key={player.id} 
              style={[
                styles.playerContainer, 
                { 
                  position: 'absolute',
                  left: player.positionX || 0,
                  top: player.positionY || 0
                }
              ]}
            >
              {renderPlayer(player, awayTeam)}
            </View>
          ))}
        </View>

        {/* Bench */}
        <View style={styles.benchContainer}>
          <Text style={styles.benchTitle}>Bench</Text>
          <View style={styles.benchTeams}>
            <View style={styles.benchTeam}>
              <Text style={styles.benchTeamName}>{homeTeam.name}</Text>
              <View style={styles.benchPlayers}>
                {getBenchPlayers(homeTeam).map(player => (
                  <TouchableOpacity
                    key={player.id}
                    style={[styles.benchPlayer, { backgroundColor: homeTeam.color }]}
                    onPress={() => handlePlayerPress(player)}
                  >
                    <Text style={styles.benchPlayerName}>{player.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            
            <View style={styles.benchTeam}>
              <Text style={styles.benchTeamName}>{awayTeam.name}</Text>
              <View style={styles.benchPlayers}>
                {getBenchPlayers(awayTeam).map(player => (
                  <TouchableOpacity
                    key={player.id}
                    style={[styles.benchPlayer, { backgroundColor: awayTeam.color }]}
                    onPress={() => handlePlayerPress(player)}
                  >
                    <Text style={styles.benchPlayerName}>{player.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.goalButton, { backgroundColor: '#EF4444' }]}
            onPress={() => addGoal('home')}
          >
            <Ionicons name="football" size={32} color="white" style={styles.goalIcon} />
            <Text style={styles.goalButtonText}>Goal {homeTeam.name}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.goalButton, { backgroundColor: '#3B82F6' }]}
            onPress={() => addGoal('away')}
          >
            <Ionicons name="football" size={32} color="white" style={styles.goalIcon} />
            <Text style={styles.goalButtonText}>Goal {awayTeam.name}</Text>
          </TouchableOpacity>
        </View>

        {/* Match Events Timeline */}
        <View style={styles.eventsContainer}>
          <View style={styles.eventsHeader}>
            <Text style={styles.eventsTitle}>Match Events</Text>
            {matchEvents.length > 0 && (
              <TouchableOpacity onPress={undoLastEvent} style={styles.undoButton}>
                <Ionicons name="arrow-undo" size={20} color="#EF4444" />
                <Text style={styles.undoText}>Undo</Text>
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.eventsList}>
            {matchEvents.map((event) => (
              <View key={event.id} style={styles.eventItem}>
                <View style={styles.eventIcon}>
                  <Ionicons 
                    name={event.type === 'goal' ? 'football' : event.type === 'substitute' ? 'swap-horizontal' : 'hand-left'} 
                    size={16} 
                    color="#059669" 
                  />
                </View>
                <View style={styles.eventInfo}>
                  <Text style={styles.eventPlayer}>{event.player}</Text>
                  <Text style={styles.eventDetails}>{event.type} • {event.minute}' • {event.team}</Text>
                </View>
                <Text style={styles.eventTime}>{event.time}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* End Match Button */}
        <TouchableOpacity style={styles.endMatchButton} onPress={() => setShowEndMatchModal(true)}>
          <Text style={styles.endMatchText}>End Match</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Team Names Modal */}
      <Modal visible={showTeamNamesModal} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalContainer}>
          <Text style={styles.modalTitle}>Set Team Names</Text>
          
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Home Team Name</Text>
            <TextInput
              style={styles.textInput}
              value={homeTeamName}
              onChangeText={setHomeTeamName}
              placeholder="Enter home team name"
            />
          </View>
          
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Away Team Name</Text>
            <TextInput
              style={styles.textInput}
              value={awayTeamName}
              onChangeText={setAwayTeamName}
              placeholder="Enter away team name"
            />
          </View>
          
          <TouchableOpacity style={styles.setNamesButton} onPress={setTeamNames}>
            <Text style={styles.setNamesButtonText}>Start Match</Text>
          </TouchableOpacity>
        </View>
      </Modal>

      {/* Player Action Modal */}
      <Modal visible={showPlayerModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.actionModal}>
            <View style={styles.playerInfo}>
              <Text style={styles.playerModalName}>{selectedPlayer?.name}</Text>
              <Text style={styles.playerPosition}>{selectedPlayer?.position}</Text>
            </View>

            <View style={styles.actionGrid}>
              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: '#EAB308' }]}
                onPress={() => handlePlayerAction('goal')}
              >
                <Ionicons name="football" size={24} color="white" />
                <Text style={styles.actionButtonText}>Goal</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: '#10B981' }]}
                onPress={() => handlePlayerAction('assist')}
              >
                <Ionicons name="hand-left" size={24} color="white" />
                <Text style={styles.actionButtonText}>Assist</Text>
              </TouchableOpacity>
              
              {selectedPlayer?.position === 'GK' && (
                <>
                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: '#3B82F6' }]}
                    onPress={() => handlePlayerAction('save')}
                  >
                    <Ionicons name="shield-checkmark" size={24} color="white" />
                    <Text style={styles.actionButtonText}>Save</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: '#EF4444' }]}
                    onPress={() => handlePlayerAction('conceded')}
                  >
                    <Ionicons name="warning" size={24} color="white" />
                    <Text style={styles.actionButtonText}>Conceded</Text>
                  </TouchableOpacity>
                </>
              )}
              
              {selectedPlayer?.isOnField && (
                <TouchableOpacity
                  style={[styles.actionButton, { backgroundColor: '#8B5CF6' }]}
                  onPress={() => setShowSubModal(true)}
                >
                  <Ionicons name="swap-horizontal" size={24} color="white" />
                  <Text style={styles.actionButtonText}>Sub</Text>
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setShowPlayerModal(false)}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Substitution Modal */}
      <Modal visible={showSubModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.actionModal}>
            <Text style={styles.modalTitle}>Select Substitute</Text>
            
            {selectedPlayer && (
              <View style={styles.subsList}>
                {getBenchPlayers(
                  homeTeam.players.find(p => p.id === selectedPlayer.id) ? homeTeam : awayTeam
                ).map(player => (
                  <TouchableOpacity
                    key={player.id}
                    style={styles.subItem}
                    onPress={() => handleSubstitution(player)}
                  >
                    <Text style={styles.subPlayerName}>{player.name}</Text>
                    <Text style={styles.subPlayerPosition}>{player.position}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
            
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setShowSubModal(false)}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* End Match Confirmation Modal */}
      <Modal visible={showEndMatchModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.actionModal}>
            <Text style={styles.modalTitle}>End Match</Text>
            
            <View style={styles.finalScore}>
              <Text style={styles.finalScoreText}>
                {homeTeam.name} {homeScore} - {awayScore} {awayTeam.name}
              </Text>
            </View>
            
            <Text style={styles.confirmText}>
              Are you sure you want to end this match? This action cannot be undone.
            </Text>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setShowEndMatchModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.endButton}
                onPress={endMatch}
              >
                <Text style={styles.endButtonText}>End Match</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Success Popup */}
      <Modal visible={showSuccessPopup} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.successModal}>
            <View style={styles.successIcon}>
              <Ionicons name="checkmark" size={32} color="#059669" />
            </View>
            <Text style={styles.successTitle}>Action Recorded!</Text>
            <Text style={styles.successSubtitle}>Event added successfully</Text>
          </View>
        </View>
      </Modal>

      {/* Team Selection Modal */}
      <Modal visible={showTeamSelectionModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.actionModal}>
            <Text style={styles.modalTitle}>Select Your Team</Text>
            <Text style={styles.confirmText}>
              Choose which team you are captaining in this match.
            </Text>
            
            {loadingTeams ? (
              <View style={styles.loadingContainer}>
                <Text style={styles.loadingText}>Loading your teams...</Text>
              </View>
            ) : userCaptainedTeams.length > 0 ? (
              <ScrollView style={styles.teamSelectionContainer}>
                {userCaptainedTeams.map((team, index) => (
                  <TouchableOpacity
                    key={team.id}
                    style={[styles.teamSelectionButton, { backgroundColor: index % 2 === 0 ? '#EF4444' : '#3B82F6' }]}
                    onPress={() => {
                      setSelectedTeamId(team.id);
                      // Set the selected team as home team for the match
                      setHomeTeam({
                        ...homeTeam,
                        id: team.id,
                        name: team.name,
                        selectedByUser: true
                      });
                      // Set opponent as "Unknown Team"
                      setAwayTeam({
                        ...awayTeam,
                        name: 'Unknown Team',
                        selectedByUser: false
                      });
                      setShowTeamSelectionModal(false);
                    }}
                  >
                    <Text style={styles.teamSelectionText}>{team.name}</Text>
                    <Text style={styles.teamSelectionSubtext}>Level {team.level} • {team.wins}W {team.losses}L</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            ) : (
              <View style={styles.noTeamsContainer}>
                <Text style={styles.noTeamsText}>You are not a captain of any teams.</Text>
                <Text style={styles.noTeamsSubtext}>Create a team first to start a match.</Text>
                <TouchableOpacity
                  style={styles.createTeamButton}
                  onPress={() => {
                    setShowTeamSelectionModal(false);
                    router.push('/teams');
                  }}
                >
                  <Text style={styles.createTeamButtonText}>Go to Teams</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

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
  matchHeader: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    marginTop: 24,
    marginBottom: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  liveDot: {
    width: 8,
    height: 8,
    backgroundColor: '#EF4444',
    borderRadius: 4,
    marginRight: 8,
  },
  liveText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#EF4444',
  },
  timer: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 16,
  },
  timerButton: {
    paddingHorizontal: 24,
    paddingVertical: 8,
    borderRadius: 20,
  },
  timerButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: 'white',
  },
  scoreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  teamScore: {
    flex: 1,
    alignItems: 'center',
  },
  teamName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
  },
  scoreCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreText: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  vsText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#9CA3AF',
    paddingHorizontal: 24,
  },
  field: {
    backgroundColor: '#10B981',
    borderRadius: 16,
    height: 300,
    marginBottom: 24,
    position: 'relative',
    overflow: 'hidden',
  },
  fieldBorder: {
    position: 'absolute',
    top: 8,
    left: 8,
    right: 8,
    bottom: 8,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 12,
  },
  centerLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '50%',
    width: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    marginLeft: -1,
  },
  centerCircle: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 80,
    height: 80,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 40,
    marginTop: -40,
    marginLeft: -40,
  },
  goal: {
    position: 'absolute',
    top: '50%',
    width: 24,
    height: 64,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    marginTop: -32,
  },
  leftGoal: {
    left: 0,
    borderLeftWidth: 0,
  },
  rightGoal: {
    right: 0,
    borderRightWidth: 0,
  },
  playerContainer: {
    zIndex: 1,
  },
  playerButton: {
    padding: 8,
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 60,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  playerName: {
    fontSize: 10,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
    textAlign: 'center',
  },
  playerStats: {
    flexDirection: 'row',
    gap: 2,
  },
  statBadge: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statText: {
    fontSize: 8,
    fontWeight: 'bold',
    color: 'white',
  },
  benchContainer: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  benchTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  benchTeams: {
    gap: 16,
  },
  benchTeam: {
    marginBottom: 8,
  },
  benchTeamName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    marginBottom: 8,
  },
  benchPlayers: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  benchPlayer: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    opacity: 0.7,
  },
  benchPlayerName: {
    fontSize: 12,
    fontWeight: '500',
    color: 'white',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
  },
  goalButton: {
    flex: 1,
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
  },
  goalIcon: {
    marginBottom: 8,
  },
  goalButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    textAlign: 'center',
  },
  eventsContainer: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  eventsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  eventsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  undoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  undoText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#EF4444',
  },
  eventsList: {
    gap: 12,
  },
  eventItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
  },
  eventIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  eventInfo: {
    flex: 1,
  },
  eventPlayer: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  eventDetails: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  eventTime: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  endMatchButton: {
    backgroundColor: '#EF4444',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 32,
  },
  endMatchText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContainer: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 24,
    textAlign: 'center',
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#F9FAFB',
  },
  setNamesButton: {
    backgroundColor: '#10B981',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  setNamesButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  actionModal: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    width: '90%',
    maxWidth: 400,
  },
  playerInfo: {
    alignItems: 'center',
    marginBottom: 24,
  },
  playerModalName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
  },
  playerPosition: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  actionButton: {
    flex: 1,
    minWidth: '45%',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
    marginTop: 8,
  },
  cancelButton: {
    backgroundColor: '#F3F4F6',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  subsList: {
    marginBottom: 24,
  },
  subItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    marginBottom: 8,
  },
  subPlayerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  subPlayerPosition: {
    fontSize: 14,
    color: '#6B7280',
  },
  finalScore: {
    alignItems: 'center',
    marginBottom: 16,
  },
  finalScoreText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
  },
  confirmText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  endButton: {
    flex: 1,
    backgroundColor: '#EF4444',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  endButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  successModal: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    width: '80%',
    maxWidth: 300,
  },
  successIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  successTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 8,
  },
  successSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  // Formation controls styles
  formationControls: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  formationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
    textAlign: 'center',
  },
  formationButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  formationButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  activeFormationButton: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  formationButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  activeFormationButtonText: {
    color: 'white',
  },
  // Enhanced field markings
  penaltyAreaLeft: {
    position: 'absolute',
    left: 0,
    top: '30%',
    width: 40,
    height: '40%',
    borderWidth: 2,
    borderColor: 'white',
    borderRightWidth: 2,
  },
  penaltyAreaRight: {
    position: 'absolute',
    right: 0,
    top: '30%',
    width: 40,
    height: '40%',
    borderWidth: 2,
    borderColor: 'white',
    borderLeftWidth: 2,
  },
  goalAreaLeft: {
    position: 'absolute',
    left: 0,
    top: '40%',
    width: 20,
    height: '20%',
    borderWidth: 2,
    borderColor: 'white',
    borderRightWidth: 2,
  },
  goalAreaRight: {
    position: 'absolute',
    right: 0,
    top: '40%',
    width: 20,
    height: '20%',
    borderWidth: 2,
    borderColor: 'white',
    borderLeftWidth: 2,
  },
  jerseyNumber: {
    fontSize: 10,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
    marginTop: 2,
  },
  playerCard: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 60,
    backgroundColor: 'transparent',
  },
  playerJersey: {
    fontSize: 8,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
    marginTop: 2,
  },
  playerActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 2,
    gap: 1,
    justifyContent: 'center',
  },
  teamSelectionContainer: {
    flexDirection: 'column',
    gap: 16,
    marginTop: 24,
    maxHeight: 300,
  },
  teamSelectionButton: {
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 80,
    marginBottom: 12,
  },
  teamSelectionText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
  },
  teamSelectionSubtext: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    marginTop: 4,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
  noTeamsContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  noTeamsText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#374151',
    textAlign: 'center',
    marginBottom: 8,
  },
  noTeamsSubtext: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  createTeamButton: {
    backgroundColor: '#059669',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  createTeamButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  actionBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 4,
    paddingHorizontal: 2,
    paddingVertical: 1,
    minWidth: 12,
    minHeight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnText: {
    fontSize: 6,
    fontWeight: 'bold',
    color: '#333',
  },
  goalBtn: {
    backgroundColor: 'rgba(34, 197, 94, 0.9)',
  },
  assistBtn: {
    backgroundColor: 'rgba(59, 130, 246, 0.9)',
  },
  yellowCardBtn: {
    backgroundColor: 'rgba(251, 191, 36, 0.9)',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 18,
    color: '#374151',
    fontWeight: '600',
  },
  redCardBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.9)',
  },
  saveBtn: {
    backgroundColor: 'rgba(168, 85, 247, 0.9)',
  },
  subBtn: {
    backgroundColor: 'rgba(107, 114, 128, 0.9)',
  },
});