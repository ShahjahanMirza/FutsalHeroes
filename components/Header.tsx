import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { authService } from '../services/supabase';

interface HeaderProps {
  title?: string;
  showBackButton?: boolean;
  showBack?: boolean; // Alternative prop name for consistency
  onBackPress?: () => void;
  hideRightSection?: boolean;
}

export default function Header({ title, showBackButton = false, showBack = false, onBackPress, hideRightSection = false }: HeaderProps) {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    loadUserData();
  }, []);



  const loadUserData = async () => {
    try {
      const userData = await authService.getUserWithProfile();
      setUser(userData);
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };



  const handleProfilePress = () => {
    router.push('/(tabs)/profile');
  };

  const getAvatarSource = () => {
    if (user?.avatar_base64) {
      return { uri: `data:image/jpeg;base64,${user.avatar_base64}` };
    } else if (user?.avatar_url) {
      return { uri: user.avatar_url };
    }
    return null;
  };

  const getAvatarLetter = () => {
    if (user?.full_name) {
      return user.full_name.charAt(0).toUpperCase();
    }
    return 'U';
  };

  return (
    <LinearGradient
      colors={['#1e40af', '#3b82f6']}
      style={styles.header}
    >
      <View style={styles.headerContent}>
        {/* Left Section */}
        <View style={styles.leftSection}>
          {(showBackButton || showBack) ? (
            <TouchableOpacity 
              onPress={onBackPress || (() => router.back())} 
              style={styles.backButton}
            >
              <Ionicons name="arrow-back" size={24} color="white" />
            </TouchableOpacity>
          ) : (
            <View style={styles.logoContainer}>
              <Text style={styles.logoText}>FutsalHeroes</Text>
            </View>
          )}
        </View>

        {/* Center Section */}
        <View style={styles.centerSection}>
          {title && (
            <Text style={styles.titleText}>{title}</Text>
          )}
        </View>

        {/* Right Section */}
        {!hideRightSection && (
          <View style={styles.rightSection}>
            {/* Profile */}
            <TouchableOpacity
              onPress={handleProfilePress}
              style={styles.profileButton}
            >
              {getAvatarSource() ? (
                <Image source={getAvatarSource()!} style={styles.profileImage} />
              ) : (
                <View style={styles.profilePlaceholder}>
                  <Text style={styles.profilePlaceholderText}>
                    {getAvatarLetter()}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        )}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingTop: 20,
    paddingBottom: 15,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  leftSection: {
    flex: 1,
    alignItems: 'flex-start',
  },
  centerSection: {
    flex: 2,
    alignItems: 'center',
  },
  rightSection: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 15,
  },
  backButton: {
    padding: 5,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 150,
  },
  logoText: {
    color: 'white',
    fontSize: 25,
    fontWeight: 'bold',
  },
  titleText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },

  profileButton: {
    padding: 2,
  },
  profileImage: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'white',
  },
  profilePlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },
  profilePlaceholderText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
});