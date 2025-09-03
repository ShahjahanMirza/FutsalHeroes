import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Dimensions, TouchableOpacity, Alert, RefreshControl, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { supabase, authService, profileService } from '../../services/supabase';
import ShortsCard from '../../components/ShortsCard';
import VideoUploadModal from '../../components/VideoUploadModal';
import PremiumCard from '../../components/PremiumCard';
import { useFocusEffect } from '@react-navigation/native';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
const TAB_BAR_HEIGHT = 76; // 60px height + 16px padding (8px top + 8px bottom)
const TOP_SECTION_HEIGHT = 60; // Upload button section height
const AVAILABLE_VIDEO_HEIGHT = screenHeight - TAB_BAR_HEIGHT - TOP_SECTION_HEIGHT;

interface Short {
  id: string;
  title: string;
  video_url: string;
  thumbnail_url?: string;
  duration: number;
  user_id: string;
  user_name: string;
  user_avatar?: string;
  team_name?: string;
  likes_count: number;
  comments_count: number;
  shares_count: number;
  views_count: number;
  upload_type: 'player' | 'team';
  is_liked?: boolean;
  created_at: string;
}

export default function ShortsScreen() {
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const [showUploadMenu, setShowUploadMenu] = useState(false);
  const [showVideoUpload, setShowVideoUpload] = useState(false);
  const [uploadType, setUploadType] = useState<'player' | 'team'>('player');
  const [isPremium, setIsPremium] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const [shorts, setShorts] = useState<Short[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);

  const fetchShorts = async () => {
    try {
      // Fetch from shorts table with random ordering for TikTok-like experience
      const { data, error } = await supabase
        .from('shorts')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;

      // Shuffle the results for random order (TikTok-like)
      const shuffledData = data ? [...data].sort(() => Math.random() - 0.5) : [];

      const transformedShorts: Short[] = shuffledData.map(short => ({
        id: short.id.toString(),
        title: short.title,
        video_url: short.video_url,
        thumbnail_url: short.thumbnail_url,
        duration: short.duration,
        user_id: short.user_id,
        user_name: short.user_name || 'Unknown User',
        user_avatar: short.user_avatar,
        team_name: short.upload_type === 'team' ? short.team_name : undefined,
        likes_count: short.likes_count || 0,
        comments_count: short.comments_count || 0,
        shares_count: short.shares_count || 0,
        views_count: short.views_count || 0,
        upload_type: short.upload_type,
        is_liked: false,
        created_at: short.created_at
      }));

      setShorts(transformedShorts);
      if (currentUser) await checkUserLikes(transformedShorts);
    } catch (error) {
      console.error('Error fetching shorts:', error);
      Alert.alert('Error', 'Failed to load videos. Please try again.');
    }
  };

  const checkUserLikes = async (videoList: Short[]) => {
    if (!currentUser) return;
    try {
      const { data, error } = await supabase
        .from('shorts_likes')
        .select('short_id')
        .eq('user_id', currentUser.id)
        .in('short_id', videoList.map(v => v.id));

      if (error) throw error;
      
      const likedVideoIds = data?.map(like => like.short_id) || [];
      setShorts(prev => prev.map(short => ({ 
        ...short, 
        is_liked: likedVideoIds.includes(short.id) 
      })));
    } catch (error) {
      console.error('Error checking user likes:', error);
    }
  };

  const toggleLike = async (videoId: string) => {
    if (!currentUser) return;
    
    // Check if user is premium
    if (!isPremium) {
      Alert.alert(
        'Premium Feature',
        'Liking videos is a premium feature. Upgrade to premium to interact with videos.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Upgrade', onPress: () => router.push('/premium') }
        ]
      );
      return;
    }

    try {
      const video = shorts.find(s => s.id === videoId);
      if (!video) return;

      if (video.is_liked) {
        // Unlike the video
        const { error } = await supabase
          .from('shorts_likes')
          .delete()
          .eq('short_id', videoId)
          .eq('user_id', currentUser.id);

        if (error) throw error;

        setShorts(prev => prev.map(short => 
          short.id === videoId 
            ? { ...short, is_liked: false, likes_count: Math.max(0, short.likes_count - 1) } 
            : short
        ));
      } else {
        // Like the video
        const { error } = await supabase
          .from('shorts_likes')
          .insert({ 
            short_id: videoId, 
            user_id: currentUser.id 
          });

        if (error) throw error;

        setShorts(prev => prev.map(short => 
          short.id === videoId 
            ? { ...short, is_liked: true, likes_count: short.likes_count + 1 } 
            : short
        ));
      }
    } catch (error) {
      console.error('Error toggling like:', error);
      Alert.alert('Error', 'Failed to update like. Please try again.');
    }
  };

  const incrementViewCount = async (videoId: string) => {
    try {
      // Record the view in shorts_views table
      const { error: viewError } = await supabase
        .from('shorts_views')
        .insert({
          short_id: videoId,
          user_id: currentUser?.id || null,
          ip_address: null, // You can implement IP tracking if needed
          user_agent: null, // You can implement user agent tracking if needed
          view_date: new Date().toISOString()
        });

      if (viewError && viewError.code !== '23505') { // Ignore duplicate key errors
        console.error('Error recording view:', viewError);
      }

      // Get current view count and increment it
      const { data: currentData, error: fetchError } = await supabase
        .from('shorts')
        .select('views_count')
        .eq('id', videoId)
        .single();

      if (fetchError) throw fetchError;

      // Update the view count in the shorts table
      const { error: updateError } = await supabase
        .from('shorts')
        .update({ 
          views_count: (currentData?.views_count || 0) + 1,
          updated_at: new Date().toISOString()
        })
        .eq('id', videoId);

      if (updateError) throw updateError;

      // Update local state
      setShorts(prev => prev.map(short => 
        short.id === videoId 
          ? { ...short, views_count: short.views_count + 1 } 
          : short
      ));
    } catch (error) {
      console.error('Error incrementing view count:', error);
    }
  };

  const handleComment = (videoId: string) => {
    if (!isPremium) {
      Alert.alert(
        'Premium Feature',
        'Commenting on videos is a premium feature. Upgrade to premium to interact with videos.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Upgrade', onPress: () => router.push('/premium') }
        ]
      );
      return;
    }
    // Navigate to comments screen or open comments modal
    router.push(`/comments/${videoId}`);
  };

  const handleShare = (videoId: string) => {
    if (!isPremium) {
      Alert.alert(
        'Premium Feature',
        'Sharing videos is a premium feature. Upgrade to premium to interact with videos.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Upgrade', onPress: () => router.push('/premium') }
        ]
      );
      return;
    }
    // Implement share functionality
    Alert.alert('Share', 'Share functionality will be implemented here');
  };

  const handleUserPress = (userId: string) => {
    if (!isPremium) {
      Alert.alert(
        'Premium Feature',
        'Viewing user profiles is a premium feature. Upgrade to premium to view profiles.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Upgrade', onPress: () => router.push('/premium') }
        ]
      );
      return;
    }
    router.push(`/profile/${userId}`);
  };

  const deleteShort = async (videoId: string) => {
    if (!currentUser) return;

    const video = shorts.find(s => s.id === videoId);
    if (!video || video.user_id !== currentUser.id) {
      Alert.alert('Error', 'You can only delete your own videos.');
      return;
    }

    Alert.alert(
      'Delete Video',
      'Are you sure you want to delete this video? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              // Delete from database
              const { error } = await supabase
                .from('shorts')
                .delete()
                .eq('id', videoId)
                .eq('user_id', currentUser.id);

              if (error) throw error;

              // Remove from local state
              setShorts(prev => prev.filter(short => short.id !== videoId));
              
              Alert.alert('Success', 'Video deleted successfully.');
            } catch (error) {
              console.error('Error deleting video:', error);
              Alert.alert('Error', 'Failed to delete video. Please try again.');
            }
          }
        }
      ]
    );
  };

  const handleUpload = () => {
    if (!isPremium) {
      Alert.alert(
        'Premium Feature',
        'Video upload is a premium feature. Upgrade to premium to upload videos.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Upgrade', onPress: () => router.push('/premium') }
        ]
      );
      return;
    }
    setShowUploadMenu(true);
  };

  const handleUploadType = (type: 'player' | 'team') => {
    setUploadType(type);
    setShowUploadMenu(false);
    setShowVideoUpload(true);
  };

  const handleUploadSuccess = () => {
    fetchShorts();
    Alert.alert('Success', 'Your video has been uploaded successfully!');
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchShorts();
    setRefreshing(false);
  };

  useFocusEffect(
    React.useCallback(() => {
      const initialize = async () => {
        setLoading(true);
        const user = await authService.getCurrentUser();
        setCurrentUser(user);
        if (user && user.id) {
          const premiumStatus = await profileService.checkPremiumStatus(user.id);
          setIsPremium(premiumStatus);
          if (premiumStatus) {
            await fetchShorts();
          }
        } else {
          setIsPremium(false);
        }
        setLoading(false);
      };
      initialize();

      // Cleanup function to pause videos when leaving the page
      return () => {
        // This will be called when the screen loses focus
        setCurrentVideoIndex(-1); // This will pause all videos
      };
    }, [])
  );

  useEffect(() => {
    if (shorts.length > 0 && currentVideoIndex < shorts.length) {
      const currentShort = shorts[currentVideoIndex];
      incrementViewCount(currentShort.id);
    }
  }, [currentVideoIndex, shorts]);

  const renderShort = ({ item, index }: { item: Short; index: number }) => (
    <ShortsCard 
      video={item} 
      isActive={index === currentVideoIndex} 
      onLike={() => toggleLike(item.id)} 
      onComment={() => handleComment(item.id)} 
      onShare={() => handleShare(item.id)} 
      onUserPress={() => handleUserPress(item.user_id)}
      onDelete={item.user_id === currentUser?.id ? () => deleteShort(item.id) : undefined}
      isGridView={false}
    />
  );

  const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      setCurrentVideoIndex(viewableItems[0].index || 0);
    }
  }).current;

  const viewabilityConfig = useRef({ 
    itemVisiblePercentThreshold: 80,
    minimumViewTime: 100
  }).current;

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!isPremium) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.premiumContainer}>
          <PremiumCard 
            onUpgrade={() => router.push('/payment')}
            showCloseButton={false}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Upload Button at Top */}
      <View style={styles.topSection}>
        <TouchableOpacity style={styles.uploadButtonTop} onPress={handleUpload}>
          <Ionicons name="add" size={24} color="white" />
          <Text style={styles.uploadButtonText}>Upload Video</Text>
        </TouchableOpacity>
      </View>

      {shorts.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="videocam-outline" size={64} color="#666" />
          <Text style={styles.emptyStateTitle}>No Videos Yet</Text>
          <Text style={styles.emptyStateText}>Be the first to upload a video!</Text>
          <TouchableOpacity style={styles.emptyStateButton} onPress={handleUpload}>
            <Ionicons name="add" size={20} color="white" />
            <Text style={styles.emptyStateButtonText}>Upload Video</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={shorts}
          renderItem={renderShort}
          keyExtractor={(item) => item.id.toString()}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#fff" />}
          style={styles.videoList}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          snapToInterval={AVAILABLE_VIDEO_HEIGHT}
          snapToAlignment="start"
          decelerationRate="fast"
          getItemLayout={(data, index) => ({
            length: AVAILABLE_VIDEO_HEIGHT,
            offset: AVAILABLE_VIDEO_HEIGHT * index,
            index,
          })}
        />
      )}

      {showUploadMenu && (
        <View style={styles.uploadMenuOverlay}>
          <TouchableOpacity style={styles.uploadMenuBackdrop} onPress={() => setShowUploadMenu(false)} />
          <View style={styles.uploadMenu}>
            <Text style={styles.uploadMenuTitle}>Upload Video</Text>
            <TouchableOpacity style={styles.uploadOption} onPress={() => handleUploadType('player')}>
              <Ionicons name="person" size={24} color="#007AFF" />
              <Text style={styles.uploadOptionText}>As Player</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.uploadOption} onPress={() => handleUploadType('team')}>
              <Ionicons name="people" size={24} color="#007AFF" />
              <Text style={styles.uploadOptionText}>As Team</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelButton} onPress={() => setShowUploadMenu(false)}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <VideoUploadModal visible={showVideoUpload} onClose={() => setShowVideoUpload(false)} onUploadSuccess={handleUploadSuccess} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  topSection: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
    height: TOP_SECTION_HEIGHT,
    justifyContent: 'center',
  },
  uploadButtonTop: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  uploadButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: 'white', fontSize: 16, marginTop: 10 },
  premiumContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  videoList: { 
    flex: 1,
    height: AVAILABLE_VIDEO_HEIGHT
  },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 },
  emptyStateTitle: { color: 'white', fontSize: 24, fontWeight: 'bold', marginTop: 20, textAlign: 'center' },
  emptyStateText: { color: '#999', fontSize: 16, marginTop: 10, textAlign: 'center' },
  emptyStateButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#007AFF', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 25, marginTop: 30 },
  emptyStateButtonText: { color: 'white', fontSize: 16, fontWeight: '600', marginLeft: 8 },
  uploadMenuOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'flex-end', zIndex: 1000 },
  uploadMenuBackdrop: { flex: 1 },
  uploadMenu: { backgroundColor: 'white', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20 },
  uploadMenuTitle: { fontSize: 18, fontWeight: 'bold', textAlign: 'center', marginBottom: 20 },
  uploadOption: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  uploadOptionText: { fontSize: 16, marginLeft: 15, color: '#333' },
  cancelButton: { paddingVertical: 15, alignItems: 'center', marginTop: 10 },
  cancelButtonText: { fontSize: 16, color: '#FF3B30', fontWeight: '500' },
});