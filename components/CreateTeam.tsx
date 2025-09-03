import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { supabase, authService } from '../services/supabase';

interface CreateTeamProps {
  visible: boolean;
  onClose: () => void;
  onTeamCreated: () => void;
  currentUserId: string | null;
}

const LOCATIONS = [
  'Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Faisalabad',
  'Multan', 'Peshawar', 'Quetta', 'Sialkot', 'Gujranwala',
  'Hyderabad', 'Bahawalpur', 'Sargodha', 'Sukkur', 'Larkana',
  'Sheikhupura', 'Jhang', 'Rahim Yar Khan', 'Gujrat', 'Kasur',
  'Mardan', 'Mingora', 'Dera Ghazi Khan', 'Sahiwal', 'Nawabshah',
  'Okara', 'Mirpur Khas', 'Chiniot', 'Kamoke', 'Mandi Bahauddin',
  'Jhelum', 'Sadiqabad', 'Jacobabad', 'Shikarpur', 'Khanewal',
  'Hafizabad', 'Kohat', 'Muzaffargarh', 'Khanpur', 'Gojra',
];

const FORMATIONS = [
  '1-1-2', '1-2-1', '2-1-1', '1-2-2', '2-1-2', '2-2-1', 
];

export default function CreateTeam({ visible, onClose, onTeamCreated, currentUserId }: CreateTeamProps) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    location: '',
    formation: '4-2-0',
    teamImage: null as string | null,
  });
  const [loading, setLoading] = useState(false);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [showFormationPicker, setShowFormationPicker] = useState(false);

  const generateTeamCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  const pickImage = async () => {
    try {
      // Request permission
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (permissionResult.granted === false) {
        Alert.alert('Permission Required', 'Permission to access camera roll is required!');
        return;
      }

      // Launch image picker
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets[0].base64) {
        setFormData({ ...formData, teamImage: result.assets[0].base64 });
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const validateForm = () => {
    if (!formData.name.trim()) {
      Alert.alert('Error', 'Team name is required');
      return false;
    }
    if (formData.name.length < 3) {
      Alert.alert('Error', 'Team name must be at least 3 characters');
      return false;
    }
    if (!formData.location) {
      Alert.alert('Error', 'Please select a location');
      return false;
    }
    if (!formData.formation) {
      Alert.alert('Error', 'Please select a formation');
      return false;
    }
    return true;
  };

  const handleCreateTeam = async () => {
    // Check authentication using authService
    const user = await authService.getCurrentUser();
    if (!user || !currentUserId) {
      Alert.alert('Error', 'User not authenticated. Please sign in and try again.');
      return;
    }
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      const teamCode = generateTeamCode();
      
      // Get current user's name for captain_name
      const { data: userData, error: userError } = await supabase
        .from('players')
        .select('name')
        .eq('user_id', currentUserId)
        .single();

      if (userError) {
        console.error('Error fetching user data:', userError);
      }

      const captainName = userData?.name || 'Captain';
      
      // Create team
      const { data: team, error: teamError } = await supabase
        .from('teams')
        .insert({
          name: formData.name,
          description: formData.description || '',
          location: formData.location,
          level: 1, // Default level, will be calculated based on team performance
          captain_id: currentUserId,
          captain_name: captainName,
          player_count: 1,
          wins: 0,
          losses: 0,
          draws: 0,
          goals_scored: 0,
          goals_conceded: 0,
          matches: 0,
          win_rate: 0,
          rank: 0,
          formation: formData.formation,
          shorts_color: '#2563EB', // Default blue color
          goals: 0,
          join_code: teamCode,
          avatar_base64: formData.teamImage,
        })
        .select()
        .single();

      if (teamError) {
        Alert.alert('Error', 'Failed to create team. Please try again.');
        return;
      }

      // Add the creator as the captain to team_members
      const { error: memberError } = await supabase
        .from('team_members')
        .insert({
          team_id: team.id,
          user_id: currentUserId,
          role: 'Captain'
        });

      if (memberError) {
        Alert.alert('Warning', 'Team created but failed to add you as captain. Please contact support.');
      }

      Alert.alert(
        'Success', 
        `Team "${formData.name}" created successfully! Join code: ${team.join_code}`,
        [
          {
            text: 'OK',
            onPress: () => {
              handleClose();
              onTeamCreated();
            }
          }
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to create team. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({
      name: '',
      description: '',
      location: '',
      formation: '4-2-0',
      teamImage: null,
    });
    setShowLocationPicker(false);
    setShowFormationPicker(false);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Create Team</Text>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#374151" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {/* Team Name */}
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Team Name *</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Enter team name"
                value={formData.name}
                onChangeText={(text) => setFormData({ ...formData, name: text })}
                maxLength={30}
              />
              <Text style={styles.charCount}>{formData.name.length}/30</Text>
            </View>

            {/* Description */}
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Description</Text>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                placeholder="Tell players about your team..."
                value={formData.description}
                onChangeText={(text) => setFormData({ ...formData, description: text })}
                multiline
                numberOfLines={3}
                maxLength={200}
              />
              <Text style={styles.charCount}>{formData.description.length}/200</Text>
            </View>

            {/* Location */}
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Location *</Text>
              <TouchableOpacity
                style={styles.pickerButton}
                onPress={() => setShowLocationPicker(true)}
              >
                <Text style={[styles.pickerText, !formData.location && styles.placeholderText]}>
                  {formData.location || 'Select location'}
                </Text>
                <Ionicons name="chevron-down" size={20} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            {/* Formation */}
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Formation *</Text>
              <TouchableOpacity
                style={styles.pickerButton}
                onPress={() => setShowFormationPicker(true)}
              >
                <Text style={[styles.pickerText, !formData.formation && styles.placeholderText]}>
                  {formData.formation || 'Select formation'}
                </Text>
                <Ionicons name="chevron-down" size={20} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            {/* Team Image */}
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Team Image</Text>
              <TouchableOpacity style={styles.imageUploadButton} onPress={pickImage}>
                {formData.teamImage ? (
                  <View style={styles.imagePreviewContainer}>
                    <Image
                      source={{ uri: `data:image/jpeg;base64,${formData.teamImage}` }}
                      style={styles.imagePreview}
                    />
                    <View style={styles.imageOverlay}>
                      <Ionicons name="camera" size={20} color="white" />
                      <Text style={styles.imageOverlayText}>Change Image</Text>
                    </View>
                  </View>
                ) : (
                  <View style={styles.imageUploadPlaceholder}>
                    <Ionicons name="camera" size={32} color="#9CA3AF" />
                    <Text style={styles.imageUploadText}>Upload Team Image</Text>
                    <Text style={styles.imageUploadSubtext}>Tap to select from gallery</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>

          </ScrollView>

          {/* Create Button */}
          <TouchableOpacity
            style={[styles.createButton, loading && styles.createButtonDisabled]}
            onPress={handleCreateTeam}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <>
                <Ionicons name="add" size={20} color="white" />
                <Text style={styles.createButtonText}>Create Team</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Location Picker Modal */}
        <Modal visible={showLocationPicker} animationType="slide" transparent={true}>
          <View style={styles.pickerOverlay}>
            <View style={styles.pickerContent}>
              <View style={styles.pickerHeader}>
                <Text style={styles.pickerTitle}>Select Location</Text>
                <TouchableOpacity onPress={() => setShowLocationPicker(false)}>
                  <Ionicons name="close" size={24} color="#374151" />
                </TouchableOpacity>
              </View>
              <ScrollView style={styles.pickerList}>
                {LOCATIONS.map((location) => (
                  <TouchableOpacity
                    key={location}
                    style={styles.pickerItem}
                    onPress={() => {
                      setFormData({ ...formData, location });
                      setShowLocationPicker(false);
                    }}
                  >
                    <Text style={styles.pickerItemText}>{location}</Text>
                    {formData.location === location && (
                      <Ionicons name="checkmark" size={20} color="#2563EB" />
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* Formation Picker Modal */}
        <Modal visible={showFormationPicker} animationType="slide" transparent={true}>
          <View style={styles.pickerOverlay}>
            <View style={styles.pickerContent}>
              <View style={styles.pickerHeader}>
                <Text style={styles.pickerTitle}>Select Formation</Text>
                <TouchableOpacity onPress={() => setShowFormationPicker(false)}>
                  <Ionicons name="close" size={24} color="#374151" />
                </TouchableOpacity>
              </View>
              <ScrollView style={styles.pickerList}>
                {FORMATIONS.map((formation) => (
                  <TouchableOpacity
                    key={formation}
                    style={styles.pickerItem}
                    onPress={() => {
                      setFormData({ ...formData, formation });
                      setShowFormationPicker(false);
                    }}
                  >
                    <Text style={styles.pickerItemText}>{formation}</Text>
                    {formData.formation === formation && (
                      <Ionicons name="checkmark" size={20} color="#2563EB" />
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>

      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 24,
    paddingHorizontal: 24,
    paddingBottom: 40,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  closeButton: {
    padding: 4,
  },
  scrollContent: {
    maxHeight: 400,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#F9FAFB',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  charCount: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'right',
    marginTop: 4,
  },
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#F9FAFB',
  },
  pickerText: {
    fontSize: 16,
    color: '#111827',
  },
  placeholderText: {
    color: '#9CA3AF',
  },

  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 24,
    gap: 8,
  },
  createButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  pickerContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 24,
    maxHeight: '70%',
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  pickerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  pickerList: {
    paddingHorizontal: 24,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  pickerItemText: {
    fontSize: 16,
    color: '#111827',
  },
  imageUploadButton: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    overflow: 'hidden',
  },
  imageUploadPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  imageUploadText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
    marginTop: 8,
  },
  imageUploadSubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 4,
  },
  imagePreviewContainer: {
    position: 'relative',
    height: 120,
  },
  imagePreview: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  imageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    gap: 6,
  },
  imageOverlayText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
  },
});