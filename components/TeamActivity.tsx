import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../services/supabase';

interface Activity {
  id: string;
  type: 'match' | 'member_joined' | 'member_left' | 'settings_changed' | 'match_scheduled';
  title: string;
  description: string;
  timestamp: string;
  metadata?: any;
}

interface TeamActivityProps {
  teamId: string;
  limit?: number;
}

export default function TeamActivity({ teamId, limit = 10 }: TeamActivityProps) {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (teamId) {
      fetchActivities();
    }
  }, [teamId]);

  const fetchActivities = async () => {
    try {
      setLoading(true);
      
      // Fetch recent matches
      const { data: matches, error: matchError } = await supabase
        .from('matches')
        .select(`
          id,
          status,
          scheduled_time,
          team1_score,
          team2_score,
          created_at,
          teams!team1_id(name),
          teams!team2_id(name)
        `)
        .or(`team1_id.eq.${teamId},team2_id.eq.${teamId}`)
        .order('created_at', { ascending: false })
        .limit(5);

      if (matchError) throw matchError;

      // Fetch recent team member changes
      const { data: memberChanges, error: memberError } = await supabase
        .from('team_members')
        .select(`
          id,
          joined_at,
          left_at,
          profiles(username, full_name)
        `)
        .eq('team_id', teamId)
        .order('joined_at', { ascending: false })
        .limit(5);

      if (memberError) throw memberError;

      // Convert to activity format
      const matchActivities: Activity[] = matches?.map(match => {
        const isTeam1 = match.team1_id === teamId;
        const opponentName = isTeam1 ? match.teams?.name : match.teams?.name;
        
        if (match.status === 'completed') {
          const teamScore = isTeam1 ? match.team1_score : match.team2_score;
          const opponentScore = isTeam1 ? match.team2_score : match.team1_score;
          const result = teamScore > opponentScore ? 'Won' : teamScore < opponentScore ? 'Lost' : 'Drew';
          
          return {
            id: `match-${match.id}`,
            type: 'match',
            title: `${result} against ${opponentName}`,
            description: `Final score: ${teamScore}-${opponentScore}`,
            timestamp: match.created_at,
            metadata: { matchId: match.id, result, score: `${teamScore}-${opponentScore}` }
          };
        } else if (match.status === 'scheduled') {
          return {
            id: `match-scheduled-${match.id}`,
            type: 'match_scheduled',
            title: `Match scheduled against ${opponentName}`,
            description: `Scheduled for ${new Date(match.scheduled_time).toLocaleDateString()}`,
            timestamp: match.created_at,
            metadata: { matchId: match.id, scheduledTime: match.scheduled_time }
          };
        }
        
        return null;
      }).filter(Boolean) || [];

      const memberActivities: Activity[] = memberChanges?.map(member => {
        const memberName = member.profiles?.full_name || member.profiles?.username || 'Unknown';
        
        if (member.left_at) {
          return {
            id: `member-left-${member.id}`,
            type: 'member_left',
            title: `${memberName} left the team`,
            description: `Left on ${new Date(member.left_at).toLocaleDateString()}`,
            timestamp: member.left_at,
            metadata: { memberId: member.id, memberName }
          };
        } else {
          return {
            id: `member-joined-${member.id}`,
            type: 'member_joined',
            title: `${memberName} joined the team`,
            description: `Joined on ${new Date(member.joined_at).toLocaleDateString()}`,
            timestamp: member.joined_at,
            metadata: { memberId: member.id, memberName }
          };
        }
      }) || [];

      // Combine and sort activities
      const allActivities = [...matchActivities, ...memberActivities]
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        .slice(0, limit);

      setActivities(allActivities);
    } catch (error) {
      console.error('Error fetching team activities:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchActivities();
    setRefreshing(false);
  };

  const getActivityIcon = (type: Activity['type']) => {
    switch (type) {
      case 'match':
        return 'football';
      case 'match_scheduled':
        return 'calendar';
      case 'member_joined':
        return 'person-add';
      case 'member_left':
        return 'person-remove';
      case 'settings_changed':
        return 'settings';
      default:
        return 'information-circle';
    }
  };

  const getActivityColor = (type: Activity['type']) => {
    switch (type) {
      case 'match':
        return '#2563EB';
      case 'match_scheduled':
        return '#D97706';
      case 'member_joined':
        return '#059669';
      case 'member_left':
        return '#DC2626';
      case 'settings_changed':
        return '#7C3AED';
      default:
        return '#6B7280';
    }
  };

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffInHours = Math.floor((now.getTime() - time.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) {
      return 'Just now';
    } else if (diffInHours < 24) {
      return `${diffInHours}h ago`;
    } else {
      const diffInDays = Math.floor(diffInHours / 24);
      if (diffInDays < 7) {
        return `${diffInDays}d ago`;
      } else {
        return time.toLocaleDateString();
      }
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>Loading activities...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Recent Activity</Text>
        <TouchableOpacity onPress={onRefresh} disabled={refreshing}>
          <Ionicons 
            name="refresh" 
            size={20} 
            color={refreshing ? '#9CA3AF' : '#6B7280'} 
          />
        </TouchableOpacity>
      </View>
      
      <ScrollView 
        style={styles.activitiesList}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {activities.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="time" size={48} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>No Recent Activity</Text>
            <Text style={styles.emptyDescription}>
              Team activities will appear here as they happen
            </Text>
          </View>
        ) : (
          activities.map((activity) => (
            <View key={activity.id} style={styles.activityItem}>
              <View style={[styles.activityIcon, { backgroundColor: getActivityColor(activity.type) + '20' }]}>
                <Ionicons 
                  name={getActivityIcon(activity.type)} 
                  size={20} 
                  color={getActivityColor(activity.type)} 
                />
              </View>
              <View style={styles.activityContent}>
                <Text style={styles.activityTitle}>{activity.title}</Text>
                <Text style={styles.activityDescription}>{activity.description}</Text>
                <Text style={styles.activityTime}>{formatTimeAgo(activity.timestamp)}</Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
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
    marginTop: 16,
  },
  activitiesList: {
    flex: 1,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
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
  activityIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  activityDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  activityTime: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
});