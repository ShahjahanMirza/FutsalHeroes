import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

interface Badge {
  id: string;
  name: string;
  description: string;
  category: 'scoring' | 'assist' | 'goalkeeper' | 'teamwork' | 'special';
  tier: 'common' | 'rare' | 'epic' | 'legendary';
  icon: string;
  requirement: string;
  progress?: number;
  maxProgress?: number;
  earned: boolean;
  earnedDate?: string;
}

interface BadgeSystemProps {
  badges: Badge[];
  onBadgePress?: (badge: Badge) => void;
}

export default function BadgeSystem({ badges, onBadgePress }: BadgeSystemProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedBadge, setSelectedBadge] = useState<Badge | null>(null);
  const [showBadgeModal, setShowBadgeModal] = useState(false);

  const categories = [
    { id: 'all', name: 'All', icon: 'grid-outline' },
    { id: 'scoring', name: 'Scoring', icon: 'football-outline' },
    { id: 'assist', name: 'Assist', icon: 'hand-left-outline' },
    { id: 'goalkeeper', name: 'Goalkeeper', icon: 'shield-outline' },
    { id: 'teamwork', name: 'Teamwork', icon: 'people-outline' },
    { id: 'special', name: 'Special', icon: 'star-outline' },
  ];

  const getTierColors = (tier: string) => {
    switch (tier) {
      case 'common':
        return ['#9ca3af', '#6b7280'];
      case 'rare':
        return ['#3b82f6', '#1d4ed8'];
      case 'epic':
        return ['#8b5cf6', '#7c3aed'];
      case 'legendary':
        return ['#f59e0b', '#d97706'];
      default:
        return ['#9ca3af', '#6b7280'];
    }
  };

  const getTierName = (tier: string) => {
    return tier.charAt(0).toUpperCase() + tier.slice(1);
  };

  const formatBadgeName = (name: string) => {
    return name.split(' ').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    ).join(' ');
  };

  const filteredBadges = selectedCategory === 'all' 
    ? badges 
    : badges.filter(badge => badge.category === selectedCategory);

  const earnedBadges = badges.filter(badge => badge.earned);
  const totalBadges = badges.length;

  const handleBadgePress = (badge: Badge) => {
    setSelectedBadge(badge);
    setShowBadgeModal(true);
    onBadgePress?.(badge);
  };

  const renderBadge = (badge: Badge) => {
    const tierColors = getTierColors(badge.tier);
    const isEarned = badge.earned;
    
    return (
      <TouchableOpacity
        key={badge.id}
        onPress={() => handleBadgePress(badge)}
        style={styles.badgeContainer}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={isEarned ? tierColors : ['#f3f4f6', '#e5e7eb']}
          style={[styles.badge, !isEarned && styles.unearnedBadge]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          {/* Tier Indicator */}
          <View style={[styles.tierIndicator, { backgroundColor: isEarned ? 'rgba(255,255,255,0.2)' : '#d1d5db' }]}>
            <Text style={[styles.tierText, { color: isEarned ? 'white' : '#6b7280' }]}>
              {getTierName(badge.tier).charAt(0)}
            </Text>
          </View>

          {/* Badge Icon */}
          <View style={styles.badgeIconContainer}>
            <Ionicons 
              name={badge.icon as any} 
              size={32} 
              color={isEarned ? 'white' : '#9ca3af'} 
            />
          </View>

          {/* Badge Name */}
          <Text style={[styles.badgeName, { color: isEarned ? 'white' : '#6b7280' }]}>
            {formatBadgeName(badge.name)}
          </Text>

          {/* Progress Bar (if not earned) */}
          {!isEarned && badge.progress !== undefined && badge.maxProgress && (
            <View style={styles.progressContainer}>
              <View style={styles.progressBar}>
                <View 
                  style={[styles.progressFill, { width: `${(badge.progress / badge.maxProgress) * 100}%` }]} 
                />
              </View>
              <Text style={styles.progressText}>
                {badge.progress}/{badge.maxProgress}
              </Text>
            </View>
          )}

          {/* Earned Indicator */}
          {isEarned && (
            <View style={styles.earnedIndicator}>
              <Ionicons name="checkmark" size={16} color="white" />
            </View>
          )}
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header Stats */}
      <View style={styles.headerStats}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{earnedBadges.length}</Text>
          <Text style={styles.statLabel}>Earned</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{totalBadges}</Text>
          <Text style={styles.statLabel}>Total</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{Math.round((earnedBadges.length / totalBadges) * 100)}%</Text>
          <Text style={styles.statLabel}>Complete</Text>
        </View>
      </View>

      {/* Category Filter */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.categoryFilter}
        contentContainerStyle={styles.categoryFilterContent}
      >
        {categories.map((category) => (
          <TouchableOpacity
            key={category.id}
            onPress={() => setSelectedCategory(category.id)}
            style={[
              styles.categoryButton,
              selectedCategory === category.id && styles.activeCategoryButton
            ]}
          >
            <Ionicons 
              name={category.icon as any} 
              size={20} 
              color={selectedCategory === category.id ? 'white' : '#6b7280'} 
            />
            <Text style={[
              styles.categoryButtonText,
              selectedCategory === category.id && styles.activeCategoryButtonText
            ]}>
              {category.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Badges Grid */}
      <ScrollView 
        style={styles.badgesContainer}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.badgesGrid}>
          {filteredBadges.map(renderBadge)}
        </View>
      </ScrollView>

      {/* Badge Detail Modal */}
      <Modal
        visible={showBadgeModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowBadgeModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.badgeModal}>
            {selectedBadge && (
              <>
                <TouchableOpacity 
                  onPress={() => setShowBadgeModal(false)}
                  style={styles.closeButton}
                >
                  <Ionicons name="close" size={24} color="#6b7280" />
                </TouchableOpacity>

                <LinearGradient
                  colors={getTierColors(selectedBadge.tier)}
                  style={styles.modalBadge}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <Ionicons 
                    name={selectedBadge.icon as any} 
                    size={64} 
                    color="white" 
                  />
                </LinearGradient>

                <Text style={styles.modalBadgeName}>{formatBadgeName(selectedBadge.name)}</Text>
                <Text style={styles.modalBadgeTier}>{getTierName(selectedBadge.tier)} Badge</Text>
                <Text style={styles.modalBadgeDescription}>{selectedBadge.description}</Text>
                
                <View style={styles.modalRequirement}>
                  <Text style={styles.modalRequirementLabel}>Requirement:</Text>
                  <Text style={styles.modalRequirementText}>{selectedBadge.requirement}</Text>
                </View>

                {selectedBadge.earned ? (
                  <View style={styles.earnedStatus}>
                    <Ionicons name="checkmark-circle" size={24} color="#10b981" />
                    <Text style={styles.earnedText}>Earned on {selectedBadge.earnedDate}</Text>
                  </View>
                ) : (
                  selectedBadge.progress !== undefined && selectedBadge.maxProgress && (
                    <View style={styles.modalProgress}>
                      <Text style={styles.modalProgressLabel}>Progress</Text>
                      <View style={styles.modalProgressBar}>
                        <View 
                          style={[styles.modalProgressFill, { width: `${(selectedBadge.progress / selectedBadge.maxProgress) * 100}%` }]} 
                        />
                      </View>
                      <Text style={styles.modalProgressText}>
                        {selectedBadge.progress} / {selectedBadge.maxProgress}
                      </Text>
                    </View>
                  )
                )}
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  headerStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
  },
  statLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  categoryFilter: {
    marginBottom: 16,
  },
  categoryFilterContent: {
    paddingHorizontal: 16,
  },
  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
    height: 36,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  activeCategoryButton: {
    backgroundColor: '#2563eb',
  },
  categoryButtonText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#6b7280',
    marginLeft: 6,
  },
  activeCategoryButtonText: {
    color: 'white',
  },
  badgesContainer: {
    flex: 1,
  },
  badgesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  badgeContainer: {
    width: '48%',
    marginBottom: 16,
  },
  badge: {
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    minHeight: 140,
    position: 'relative',
  },
  unearnedBadge: {
    opacity: 0.6,
  },
  tierIndicator: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tierText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  badgeIconContainer: {
    marginBottom: 8,
  },
  badgeName: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 8,
  },
  progressContainer: {
    width: '100%',
    marginTop: 8,
  },
  progressBar: {
    width: '100%',
    height: 4,
    backgroundColor: '#e5e7eb',
    borderRadius: 2,
    marginBottom: 4,
  },
  progressFill: {
    height: 4,
    backgroundColor: '#2563eb',
    borderRadius: 2,
  },
  progressText: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
  },
  earnedIndicator: {
    position: 'absolute',
    top: 8,
    left: 8,
    width: 24,
    height: 24,
    backgroundColor: '#10b981',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  badgeModal: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 350,
    alignItems: 'center',
  },
  closeButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    zIndex: 1,
  },
  modalBadge: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  modalBadgeName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 4,
  },
  modalBadgeTier: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 16,
  },
  modalBadgeDescription: {
    fontSize: 16,
    color: '#374151',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 24,
  },
  modalRequirement: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
    width: '100%',
    marginBottom: 16,
  },
  modalRequirementLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 4,
  },
  modalRequirementText: {
    fontSize: 14,
    color: '#6b7280',
  },
  earnedStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ecfdf5',
    borderRadius: 12,
    padding: 12,
    width: '100%',
  },
  earnedText: {
    fontSize: 14,
    color: '#065f46',
    marginLeft: 8,
  },
  modalProgress: {
    width: '100%',
  },
  modalProgressLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
    textAlign: 'center',
  },
  modalProgressBar: {
    width: '100%',
    height: 8,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    marginBottom: 8,
  },
  modalProgressFill: {
    height: 8,
    backgroundColor: '#2563eb',
    borderRadius: 4,
  },
  modalProgressText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
});