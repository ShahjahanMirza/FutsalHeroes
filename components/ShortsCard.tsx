import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Dimensions,
  StyleSheet,
  Image,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { VideoView, useVideoPlayer } from 'expo-video';
import { LinearGradient } from 'expo-linear-gradient';
import { rgbaArrayToRGBAColor } from 'react-native-reanimated/lib/typescript/Colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
const TAB_BAR_HEIGHT = 76; // 60px height + 16px padding (8px top + 8px bottom)
const TOP_SECTION_HEIGHT = 60; // Upload button section height
const AVAILABLE_VIDEO_HEIGHT = screenHeight - TAB_BAR_HEIGHT - TOP_SECTION_HEIGHT;

interface ShortsCardProps {
  video: {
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
  };
  isActive: boolean;
  onLike: (videoId: string) => void;
  onComment: (videoId: string) => void;
  onShare: (videoId: string) => void;
  onUserPress: (userId: string) => void;
  onDelete?: () => void;
  isGridView?: boolean;
}

export default function ShortsCard({
  video,
  isActive,
  onLike,
  onComment,
  onShare,
  onUserPress,
  onDelete,
  isGridView = false,
}: ShortsCardProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);

  const player = useVideoPlayer(video.video_url, (player) => {
    player.loop = true;
    player.muted = false;
  });

  React.useEffect(() => {
    const subscription = player.addListener('statusChange', (status) => {
      if (status.isLoaded) {
        setIsLoading(false);
      }
    });

    return () => {
      subscription?.remove();
    };
  }, [player]);

  React.useEffect(() => {
    if (isActive && !isLoading) {
      player.play();
      setIsPlaying(true);
    } else {
      player.pause();
      setIsPlaying(false);
    }
  }, [isActive, isLoading, player]);

  const togglePlayPause = () => {
    if (isPlaying) {
      player.pause();
      setIsPlaying(false);
    } else {
      player.play();
      setIsPlaying(true);
    }
  };

  const formatCount = (count: number): string => {
    if (count >= 1000000) {
      return `${(count / 1000000).toFixed(1)}M`;
    } else if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}K`;
    }
    return count.toString();
  };

  const handleLike = () => {
    onLike(video.id);
  };

  const handleComment = () => {
    onComment(video.id);
  };

  const handleShare = () => {
    onShare(video.id);
  };

  const handleUserPress = () => {
    onUserPress(video.user_id);
  };

  if (isGridView) {
    return (
      <View style={styles.gridContainer}>
        {/* Video Player */}
        <TouchableOpacity 
          style={styles.gridVideoContainer} 
          onPress={togglePlayPause}
          activeOpacity={1}
        >
          <VideoView
            style={styles.gridVideo}
            player={player}
            allowsFullscreen={false}
            allowsPictureInPicture={false}
            nativeControls={false}
          />
          
          {/* Play/Pause Indicator */}
          {!isPlaying && (
            <View style={styles.gridPlayPauseIndicator}>
              <Ionicons name="play" size={30} color="rgba(255, 255, 255, 0.8)" />
            </View>
          )}
        </TouchableOpacity>

        {/* Video Info Overlay */}
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.8)']}
          style={styles.gridBottomGradient}
        >
          <TouchableOpacity onPress={handleUserPress}>
            <Text style={styles.gridUserName} numberOfLines={1}>{video.user_name}</Text>
            <Text style={styles.gridVideoTitle} numberOfLines={2}>{video.title}</Text>
            <View style={styles.gridStatsRow}>
              <Text style={styles.gridViewsCount}>{formatCount(video.views_count)} views</Text>
              <TouchableOpacity onPress={handleLike} style={styles.gridLikeButton}>
                <Ionicons 
                  name={video.is_liked ? "heart" : "heart-outline"} 
                  size={16} 
                  color={video.is_liked ? "#FF3B30" : "white"} 
                />
                <Text style={styles.gridLikeCount}>{formatCount(video.likes_count)}</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Video Player with Touch Controls */}
      <TouchableOpacity 
        style={styles.videoContainer} 
        onPress={togglePlayPause}
        activeOpacity={1}
      >
        <VideoView
          style={styles.video}
          player={player}
          allowsFullscreen={false}
          allowsPictureInPicture={false}
          nativeControls={false}
        />
        
        {/* Play/Pause Indicator */}
        {!isPlaying && (
          <View style={styles.playPauseIndicator}>
            <Ionicons name="play" size={60} color="rgba(255, 255, 255, 0.8)" />
          </View>
        )}
      </TouchableOpacity>

      {/* User Info Overlay - Bottom Left */}
      <LinearGradient
        colors={['transparent', 'transparent']}
        style={styles.bottomGradient}
      >
        <TouchableOpacity style={styles.userProfile} onPress={handleUserPress}>
          <Image
            source={{ uri: video.user_avatar || 'https://via.placeholder.com/40' }}
            style={styles.userAvatar}
          />
          <View style={styles.userDetails}>
            <Text style={styles.userName}>{video.user_name}</Text>
            <Text style={styles.uploadType}>
              {video.upload_type === 'team' ? `🏆 ${video.team_name || 'Team'}` : '👤 Player'}
            </Text>
            <Text style={styles.videoTitle}>{video.title}</Text>
            <Text style={styles.viewsCount}>{formatCount(video.views_count)} views</Text>
          </View>
        </TouchableOpacity>
      </LinearGradient>

      {/* Like Button - Right Side */}
      <View style={styles.likeButton}>
        <TouchableOpacity style={styles.interactionButton} onPress={handleLike}>
          <Ionicons 
            name={video.is_liked ? "heart" : "heart-outline"} 
            size={32} 
            color={video.is_liked ? "#FF3B30" : "white"} 
          />
          <Text style={styles.interactionCount}>{formatCount(video.likes_count)}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: AVAILABLE_VIDEO_HEIGHT,
    width: screenWidth,
    backgroundColor: '#000',
    position: 'relative',
  },
  videoContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#000',
  },
  video: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    backgroundColor: '#000',
  },
  playPauseIndicator: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -30 }, { translateY: -30 }],
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
    borderRadius: 10,
    width: 60,
    height: 60,
  },
  bottomGradient: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 80,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: 'transparent',
  },
  userProfile: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  userAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
    backgroundColor: '#333',
    borderWidth: 2,
    borderColor: 'white',
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  uploadType: {
    color: '#ccc',
    fontSize: 12,
    marginTop: 2,
  },
  videoTitle: {
    color: 'white',
    fontSize: 14,
    marginTop: 8,
    marginBottom: 5,
    lineHeight: 18,
  },
  viewsCount: {
    color: '#ccc',
    fontSize: 12,
  },
  likeButton: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    borderRadius: 25,
    width: 50,
    height: 50,
  },
  interactionButton: {
    alignItems: 'center',
    backgroundColor: 'transparent',
    borderRadius: 25,
    padding: 10,
  },
  interactionCount: {
    color: 'white',
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  // Grid View Styles
  gridContainer: {
    flex: 1,
    backgroundColor: '#000',
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  gridVideoContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  gridVideo: {
    width: '100%',
    height: '100%',
    backgroundColor: '#000',
  },
  gridPlayPauseIndicator: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -15 }, { translateY: -15 }],
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 15,
    width: 30,
    height: 30,
  },
  gridBottomGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 8,
  },
  gridUserName: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  gridVideoTitle: {
    color: 'white',
    fontSize: 11,
    marginBottom: 4,
    lineHeight: 14,
  },
  gridStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  gridViewsCount: {
    color: '#ccc',
    fontSize: 10,
    flex: 1,
  },
  gridLikeButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  gridLikeCount: {
    color: 'white',
    fontSize: 10,
    marginLeft: 2,
  },
});