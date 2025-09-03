import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { authService } from '../services/supabase';

export default function HomePage() {
  const { user, loading } = useAuth();
  const [checkingProfile, setCheckingProfile] = useState(false);

  useEffect(() => {
    if (!loading) {
      const checkUserAndRedirect = async () => {
        if (user) {
          setCheckingProfile(true);
          try {
            // Check if user has a complete profile
            const isRegistered = await authService.isUserRegistered();
            
            if (isRegistered) {
              // User is authenticated and has profile, redirect to main app
              router.replace('/(tabs)/leaderboard');
            } else {
              // User is authenticated but no profile, redirect to auth to complete registration
              router.replace('/auth/login');
            }
          } catch (error) {
            console.error('Error checking user profile:', error);
            // On error, redirect to auth
            router.replace('/auth/login');
          } finally {
            setCheckingProfile(false);
          }
        } else {
          // User is not authenticated, redirect to auth
          router.replace('/auth/login');
        }
      };

      const timer = setTimeout(checkUserAndRedirect, 1500);
      return () => clearTimeout(timer);
    }
  }, [user, loading]);

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Ionicons name="football" size={32} color="#FFFFFF" />
        </View>
        <Text style={styles.title}>FutsalHeroes</Text>
        <Text style={styles.subtitle}>
          {loading || checkingProfile ? 'Loading your futsal journey...' : 'Welcome back!'}
        </Text>
        <ActivityIndicator size="large" color="#3B82F6" style={styles.loader} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
  },
  iconContainer: {
    width: 64,
    height: 64,
    backgroundColor: '#3B82F6',
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#3B82F6',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 20,
  },
  loader: {
    marginTop: 10,
  },
});