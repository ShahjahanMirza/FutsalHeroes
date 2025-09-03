import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  Dimensions,
  StyleSheet,
  Text,
  ActivityIndicator,
} from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

interface VideoPlayerProps {
  uri: string;
  isActive: boolean;
  onPlaybackStatusUpdate?: (status: any) => void;
  onLoad?: () => void;
  onError?: (error: any) => void;
}

export default function VideoPlayer({
  uri,
  isActive,
  onPlaybackStatusUpdate,
  onLoad,
  onError,
}: VideoPlayerProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [showControls, setShowControls] = useState(false);
  const [duration, setDuration] = useState(0);
  const [position, setPosition] = useState(0);
  const [hasError, setHasError] = useState(false);

  // Validate and potentially transform the URI
  const validateUri = (uri: string) => {
    if (!uri) {
      console.warn('VideoPlayer: Empty URI provided');
      return null;
    }
    
    // Log the URI for debugging
    console.log('VideoPlayer: Loading video from URI:', uri);
    
    // Check if it's a valid URL
    try {
      new URL(uri);
      return uri;
    } catch (error) {
      console.error('VideoPlayer: Invalid URI format:', uri, error);
      return null;
    }
  };

  const validUri = validateUri(uri);
  
  const player = validUri ? useVideoPlayer(validUri, (player) => {
    player.loop = true;
    player.muted = !isActive; // Mute thumbnails, unmute active videos
  }) : null;

  useEffect(() => {
    if (!player) {
      setIsLoading(false);
      setHasError(true);
      if (onError) {
        onError(new Error('Invalid video URI'));
      }
      return;
    }

    const subscription = player.addListener('statusChange', (status) => {
      if (status.isLoaded) {
        setIsLoading(false);
        setHasError(false);
        setDuration(status.duration || 0);
        setPosition(status.currentTime || 0);

        // Auto-play if this is an active video (modal)
        if (isActive && !player.playing) {
          player.play();
        }

        if (onPlaybackStatusUpdate) {
          onPlaybackStatusUpdate({
            isLoaded: true,
            durationMillis: status.duration ? status.duration * 1000 : 0,
            positionMillis: status.currentTime ? status.currentTime * 1000 : 0,
            didJustFinish: false,
          });
        }

        if (onLoad) {
          onLoad();
        }
      } else if (status.error) {
        console.error('VideoPlayer: Playback error:', status.error);
        setIsLoading(false);
        setHasError(true);
        if (onError) {
          onError(status.error);
        }
      }
    });

    return () => {
      subscription?.remove();
    };
  }, [player, onPlaybackStatusUpdate, onLoad, onError]);

  useEffect(() => {
    if (player) {
      player.muted = !isActive; // Update muted state
      if (isActive) {
        player.play();
      } else {
        player.pause();
      }
    }
  }, [isActive, player]);

  const handlePlayPause = () => {
    if (player) {
      if (player.playing) {
        player.pause();
      } else {
        player.play();
      }
    }
  };

  const handleVideoPress = () => {
    setShowControls(true);
    setTimeout(() => setShowControls(false), 3000);
  };

  const formatTime = (milliseconds: number) => {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const progressPercentage = duration > 0 ? (position / duration) * 100 : 0;

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.videoContainer}
        onPress={handleVideoPress}
        activeOpacity={1}
      >
        {player && !hasError ? (
          <VideoView
            style={styles.video}
            player={player}
            allowsFullscreen={false}
            allowsPictureInPicture={false}
          />
        ) : (
          <View style={styles.errorContainer}>
            <Ionicons name="videocam-off" size={48} color="#666" />
            <Text style={styles.errorText}>
              {hasError ? 'Video failed to load' : 'Invalid video URL'}
            </Text>
          </View>
        )}

        {/* Loading Indicator */}
        {isLoading && !hasError && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="white" />
          </View>
        )}

        {/* Play/Pause Button */}
        {player && (showControls || !player.playing) && !isLoading && !hasError && (
          <View style={styles.controlsContainer}>
            <TouchableOpacity
              style={styles.playButton}
              onPress={handlePlayPause}
            >
              <Ionicons
                name={player.playing ? 'pause' : 'play'}
                size={32}
                color="white"
              />
            </TouchableOpacity>
          </View>
        )}

        {/* Progress Bar */}
        {player && showControls && duration > 0 && !hasError && (
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${progressPercentage}%` },
                ]}
              />
            </View>
            <Text style={styles.timeText}>
              {formatTime(position)} / {formatTime(duration)}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: width,
    height: height,
    backgroundColor: '#000',
  },
  videoContainer: {
    flex: 1,
    position: 'relative',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  controlsContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButton: {
    width: 64,
    height: 64,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressContainer: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressBar: {
    flex: 1,
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 2,
    marginRight: 10,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#007AFF',
    borderRadius: 2,
  },
  timeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '500',
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f5f5f5',
  },
  errorText: {
    marginTop: 10,
    color: '#666',
    fontSize: 14,
    textAlign: 'center',
  },
});