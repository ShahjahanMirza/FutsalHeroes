import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { createShadow } from '../utils/shadows';

interface PlayerCardProps {
  playerName: string;
  level: number;
  rank: string;
  xp: number;
  xpToNext: number;
  avatar?: string;
  onPress?: () => void;
}

export default function PlayerCard({
  playerName,
  level,
  rank,
  xp,
  xpToNext,
  avatar,
  onPress
}: PlayerCardProps) {
  const xpProgress = (xp / (xp + xpToNext)) * 100;
  
  const getRankColor = (rank: string) => {
    switch (rank.toLowerCase()) {
      case 'bronze':
        return ['#cd7f32', '#8b4513'];
      case 'silver':
        return ['#c0c0c0', '#808080'];
      case 'gold':
        return ['#ffd700', '#b8860b'];
      case 'platinum':
        return ['#e5e4e2', '#71706e'];
      case 'diamond':
        return ['#b9f2ff', '#4fc3f7'];
      case 'master':
        return ['#9c27b0', '#673ab7'];
      case 'grandmaster':
        return ['#ff5722', '#e91e63'];
      default:
        return ['#2563eb', '#059669'];
    }
  };

  const rankColors = getRankColor(rank);

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
      <LinearGradient
        colors={rankColors}
        style={styles.playerCard}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        {/* Rank Badge */}
        <View style={styles.rankBadge}>
          <Text style={styles.rankText}>{rank.toUpperCase()}</Text>
        </View>

        {/* Player Avatar */}
        <View style={styles.avatarContainer}>
          <View style={styles.avatar}>
            {avatar ? (
              <Text style={styles.avatarText}>{playerName.charAt(0).toUpperCase()}</Text>
            ) : (
              <Ionicons name="person" size={32} color="white" />
            )}
          </View>
          <View style={styles.levelBadge}>
            <Text style={styles.levelText}>{level}</Text>
          </View>
        </View>

        {/* Player Info */}
        <View style={styles.playerInfo}>
          <Text style={styles.playerName}>{playerName}</Text>
          <Text style={styles.playerTitle}>FutHeroes Player</Text>
        </View>

        {/* XP Progress */}
        <View style={styles.xpSection}>
          <View style={styles.xpHeader}>
            <Text style={styles.xpLabel}>Level Progress</Text>
            <Text style={styles.xpText}>
              {xp} / {xp + xpToNext} XP
            </Text>
          </View>
          <View style={styles.xpBarContainer}>
            <View style={[styles.xpBar, { width: `${xpProgress}%` }]} />
          </View>
          <Text style={styles.nextLevelText}>
            {xpToNext} XP to Level {level + 1}
          </Text>
        </View>

        {/* Decorative Elements */}
        <View style={styles.decorativeElements}>
          <View style={[styles.decorativeCircle, styles.circle1]} />
          <View style={[styles.decorativeCircle, styles.circle2]} />
          <View style={[styles.decorativeCircle, styles.circle3]} />
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  playerCard: {
    borderRadius: 20,
    padding: 24,
    marginBottom: 24,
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
  rankBadge: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  rankText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  avatarContainer: {
    alignItems: 'center',
    marginBottom: 16,
    position: 'relative',
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  avatarText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
  },
  levelBadge: {
    position: 'absolute',
    bottom: -8,
    right: -8,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },
  levelText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  playerInfo: {
    alignItems: 'center',
    marginBottom: 20,
  },
  playerName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
    marginBottom: 4,
  },
  playerTitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
  },
  xpSection: {
    marginBottom: 8,
  },
  xpHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  xpLabel: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
  },
  xpText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
  },
  xpBarContainer: {
    width: '100%',
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 4,
    marginBottom: 8,
  },
  xpBar: {
    height: 8,
    backgroundColor: 'white',
    borderRadius: 4,
  },
  nextLevelText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 12,
    textAlign: 'center',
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
    width: 100,
    height: 100,
    top: -50,
    left: -50,
  },
  circle2: {
    width: 80,
    height: 80,
    bottom: -40,
    right: -40,
  },
  circle3: {
    width: 60,
    height: 60,
    top: 20,
    right: -30,
  },
});