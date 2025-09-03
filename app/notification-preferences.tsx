import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { authService, notificationService, NotificationPreferences } from '../services/supabase';
import Header from '../components/Header';

const NotificationPreferencesScreen = () => {
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    loadUser();
  }, []);

  useEffect(() => {
    if (user?.id) {
      loadPreferences();
    }
  }, [user]);

  const loadUser = async () => {
    try {
      const userData = await authService.getCurrentUser();
      setUser(userData);
    } catch (error) {
      console.error('Error loading user:', error);
    }
  };

  const loadPreferences = async () => {
    if (!user?.id) return;

    try {
      setLoading(true);
      const prefs = await notificationService.getNotificationPreferences(user.id);
      setPreferences(prefs);
    } catch (error) {
      console.error('Error loading preferences:', error);
      Alert.alert('Error', 'Failed to load notification preferences');
    } finally {
      setLoading(false);
    }
  };

  const updatePreference = async (key: keyof NotificationPreferences, value: boolean) => {
    if (!preferences || !user?.id) return;

    const updatedPreferences = {
      ...preferences,
      [key]: value,
    };

    setPreferences(updatedPreferences);

    try {
      setSaving(true);
      await notificationService.updateNotificationPreferences(user.id, updatedPreferences);
    } catch (error) {
      console.error('Error updating preferences:', error);
      Alert.alert('Error', 'Failed to update notification preferences');
      // Revert the change
      setPreferences(preferences);
    } finally {
      setSaving(false);
    }
  };

  const renderPreferenceItem = (
    title: string,
    description: string,
    key: keyof NotificationPreferences,
    icon?: string
  ) => (
    <View style={styles.preferenceItem}>
      <View style={styles.preferenceContent}>
        <Text style={styles.preferenceTitle}>{title}</Text>
        <Text style={styles.preferenceDescription}>{description}</Text>
      </View>
      <Switch
        value={preferences?.[key] || false}
        onValueChange={(value) => updatePreference(key, value)}
        trackColor={{ false: '#E0E0E0', true: '#4A90E2' }}
        thumbColor={preferences?.[key] ? '#FFF' : '#FFF'}
        disabled={saving}
      />
    </View>
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <Header title="Notification Settings" showBack />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4A90E2" />
          <Text style={styles.loadingText}>Loading preferences...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header title="Notification Settings" showBack />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Match Notifications */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Match Notifications</Text>
          {renderPreferenceItem(
            'Match Invitations',
            'Get notified when you receive match invitations',
            'match_invitations'
          )}
          {renderPreferenceItem(
            'Match Results',
            'Get notified about match results and scores',
            'match_results'
          )}
        </View>

        {/* Team Notifications */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Team Notifications</Text>
          {renderPreferenceItem(
            'Team Invitations',
            'Get notified when you receive team invitations',
            'team_invitations'
          )}
          {renderPreferenceItem(
            'Team Updates',
            'Get notified about team changes and announcements',
            'team_updates'
          )}
        </View>

        {/* Achievement Notifications */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Badges</Text>
          {renderPreferenceItem(
            'Badge Unlocked',
            'Get notified when you unlock new badges',
            'badge_notifications'
          )}
        </View>



        {/* System Notifications */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>System</Text>
          {renderPreferenceItem(
            'System Notifications',
            'Get notified about app updates and important announcements',
            'system_notifications'
          )}
        </View>

        {/* Delivery Methods */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Delivery Methods</Text>
          {renderPreferenceItem(
            'Push Notifications',
            'Receive notifications on your device',
            'push_notifications'
          )}
          {renderPreferenceItem(
            'Email Notifications',
            'Receive notifications via email',
            'email_notifications'
          )}
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            You can change these settings at any time. Some notifications may still be sent for important account or security updates.
          </Text>
        </View>
      </ScrollView>

      {saving && (
        <View style={styles.savingOverlay}>
          <ActivityIndicator size="small" color="#4A90E2" />
          <Text style={styles.savingText}>Saving...</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  section: {
    backgroundColor: '#FFF',
    marginTop: 16,
    marginHorizontal: 16,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  preferenceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  preferenceContent: {
    flex: 1,
    marginRight: 16,
  },
  preferenceTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  preferenceDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  footer: {
    margin: 16,
    padding: 16,
    backgroundColor: '#FFF',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  footerText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    textAlign: 'center',
  },
  savingOverlay: {
    position: 'absolute',
    top: 100,
    right: 16,
    backgroundColor: '#FFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  savingText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#666',
  },
});

export default NotificationPreferencesScreen;