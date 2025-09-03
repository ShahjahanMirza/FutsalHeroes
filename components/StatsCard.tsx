import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import PerformanceChart from './PerformanceChart';
import { createShadow } from '../utils/shadows';

interface StatItem {
  label: string;
  value: number | string;
  icon: string;
  color: string;
  trend?: 'up' | 'down' | 'stable';
  trendValue?: string;
}

interface StatsCardProps {
  title: string;
  stats: StatItem[];
  showChart?: boolean;
  chartData?: any[];
  chartType?: 'bar' | 'radial';
  onPress?: () => void;
  gradient?: string[];
}

export default function StatsCard({
  title,
  stats,
  showChart = false,
  chartData,
  chartType = 'bar',
  onPress,
  gradient = ['#2563eb', '#059669']
}: StatsCardProps) {
  const getTrendIcon = (trend?: string) => {
    switch (trend) {
      case 'up':
        return 'trending-up';
      case 'down':
        return 'trending-down';
      default:
        return 'remove';
    }
  };

  const getTrendColor = (trend?: string) => {
    switch (trend) {
      case 'up':
        return '#10b981';
      case 'down':
        return '#ef4444';
      default:
        return '#6b7280';
    }
  };

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8} style={styles.container}>
      <LinearGradient
        colors={gradient}
        style={styles.card}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>{title}</Text>
          {onPress && (
            <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.8)" />
          )}
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          {stats.map((stat, index) => (
            <View key={index} style={styles.statItem}>
              <View style={styles.statHeader}>
                <View style={[styles.statIcon, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                  <Ionicons name={stat.icon as any} size={16} color="white" />
                </View>
                {stat.trend && (
                  <View style={styles.trendContainer}>
                    <Ionicons 
                      name={getTrendIcon(stat.trend) as any} 
                      size={12} 
                      color={getTrendColor(stat.trend)} 
                    />
                    {stat.trendValue && (
                      <Text style={[styles.trendText, { color: getTrendColor(stat.trend) }]}>
                        {stat.trendValue}
                      </Text>
                    )}
                  </View>
                )}
              </View>
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>

        {/* Performance Chart */}
        {showChart && chartData && (
          <View style={styles.chartContainer}>
            <PerformanceChart 
              data={chartData} 
              title="Performance Overview" 
              type={chartType}
            />
          </View>
        )}

        {/* Decorative Elements */}
        <View style={styles.decorativeElements}>
          <View style={[styles.decorativeCircle, styles.circle1]} />
          <View style={[styles.decorativeCircle, styles.circle2]} />
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
}

// Specialized Stats Cards
export function MatchStatsCard({ matchesPlayed, wins, losses, draws, winRate, onPress }: {
  matchesPlayed: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  onPress?: () => void;
}) {
  const stats = [
    {
      label: 'Matches',
      value: matchesPlayed,
      icon: 'calendar-outline',
      color: '#3b82f6',
    },
    {
      label: 'Wins',
      value: wins,
      icon: 'trophy-outline',
      color: '#10b981',
      trend: 'up' as const,
      trendValue: `${winRate}%`,
    },
    {
      label: 'Losses',
      value: losses,
      icon: 'close-circle-outline',
      color: '#ef4444',
    },
    {
      label: 'Draws',
      value: draws,
      icon: 'remove-circle-outline',
      color: '#f59e0b',
    },
  ];

  const chartData = [
    { label: 'Wins', value: wins, maxValue: matchesPlayed, color: '#10b981' },
    { label: 'Losses', value: losses, maxValue: matchesPlayed, color: '#ef4444' },
    { label: 'Draws', value: draws, maxValue: matchesPlayed, color: '#f59e0b' },
  ];

  return (
    <StatsCard
      title="Match Statistics"
      stats={stats}
      showChart
      chartData={chartData}
      chartType="radial"
      onPress={onPress}
      gradient={['#1e40af', '#059669']}
    />
  );
}

export function ScoringStatsCard({ goals, assists, saves, avgGoalsPerMatch, onPress }: {
  goals: number;
  assists: number;
  saves: number;
  avgGoalsPerMatch: number;
  onPress?: () => void;
}) {
  const stats = [
    {
      label: 'Goals',
      value: goals,
      icon: 'football-outline',
      color: '#10b981',
      trend: 'up' as const,
      trendValue: `${avgGoalsPerMatch}/match`,
    },
    {
      label: 'Assists',
      value: assists,
      icon: 'hand-left-outline',
      color: '#f59e0b',
    },
    {
      label: 'Saves',
      value: saves,
      icon: 'shield-outline',
      color: '#3b82f6',
    },
    {
      label: 'Avg/Match',
      value: avgGoalsPerMatch.toFixed(1),
      icon: 'stats-chart-outline',
      color: '#8b5cf6',
    },
  ];

  const chartData = [
    { label: 'Goals', value: goals, maxValue: Math.max(goals, assists, saves), color: '#10b981' },
    { label: 'Assists', value: assists, maxValue: Math.max(goals, assists, saves), color: '#f59e0b' },
    { label: 'Saves', value: saves, maxValue: Math.max(goals, assists, saves), color: '#3b82f6' },
  ];

  return (
    <StatsCard
      title="Scoring & Performance"
      stats={stats}
      showChart
      chartData={chartData}
      chartType="bar"
      onPress={onPress}
      gradient={['#059669', '#f59e0b']}
    />
  );
}

export function TimeStatsCard({ totalTimePlayed, avgTimePerMatch, longestMatch, onPress }: {
  totalTimePlayed: number; // in minutes
  avgTimePerMatch: number; // in minutes
  longestMatch: number; // in minutes
  onPress?: () => void;
}) {
  const formatTime = (minutes: number) => {
    if (minutes === 0) return 'N/A';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  const calculateSessions = () => {
    if (avgTimePerMatch === 0 || totalTimePlayed === 0) return 0;
    return Math.round(totalTimePlayed / avgTimePerMatch);
  };

  const stats = [
    {
      label: 'Total Time',
      value: formatTime(totalTimePlayed),
      icon: 'time-outline',
      color: '#8b5cf6',
    },
    {
      label: 'Avg/Match',
      value: formatTime(avgTimePerMatch),
      icon: 'speedometer-outline',
      color: '#10b981',
    },
    {
      label: 'Longest',
      value: formatTime(longestMatch),
      icon: 'trophy-outline',
      color: '#f59e0b',
    },
    {
      label: 'Sessions',
      value: calculateSessions(),
      icon: 'calendar-outline',
      color: '#3b82f6',
    },
  ];

  return (
    <StatsCard
      title="Time Statistics"
      stats={stats}
      onPress={onPress}
      gradient={['#8b5cf6', '#ec4899']}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  card: {
    borderRadius: 20,
    padding: 20,
    position: 'relative',
    overflow: 'hidden',
    ...createShadow({
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 8,
    }),
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statItem: {
    width: '48%',
    marginBottom: 16,
  },
  statHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  statIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trendContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  trendText: {
    fontSize: 10,
    fontWeight: '600',
    marginLeft: 2,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  chartContainer: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    padding: 16,
    marginTop: 8,
  },
  decorativeElements: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: -1,
  },
  decorativeCircle: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 50,
  },
  circle1: {
    width: 120,
    height: 120,
    top: -60,
    right: -60,
  },
  circle2: {
    width: 80,
    height: 80,
    bottom: -40,
    left: -40,
  },
});