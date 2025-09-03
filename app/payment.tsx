import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, ScrollView, SafeAreaView, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { authService, profileService, supabase } from '../services/supabase';

const PaymentScreen = () => {
  const [name, setName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [image, setImage] = useState<string | null>(null);

  const handleChoosePhoto = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (permissionResult.granted === false) {
      Alert.alert("Permission Denied", "You've refused to allow this app to access your photos!");
      return;
    }

    const pickerResult = await ImagePicker.launchImageLibraryAsync();
    if (pickerResult.canceled === true) {
      return;
    }

    if (pickerResult.assets && pickerResult.assets.length > 0) {
        setImage(pickerResult.assets[0].uri);
    }
  };

  const handleSubmit = async () => {
    if (!name || !phoneNumber || !image) {
      Alert.alert('Missing Information', 'Please fill out all fields and upload a screenshot.');
      return;
    }

    try {
      // Show loading state
      Alert.alert('Processing...', 'Submitting your payment information. Please wait.');

      const base64Image = await FileSystem.readAsStringAsync(image, {
        encoding: FileSystem.EncodingType.Base64,
      });

      console.log('Invoking edge function with:', { from_name: name, from_phone: phoneNumber });

      // Invoke the Supabase Edge Function (simple database storage)
      const { data, error } = await supabase.functions.invoke('store-payment-simple', {
        body: {
          from_name: name,
          from_phone: phoneNumber,
          attachment: base64Image,
        },
      });

      console.log('Edge function response:', { data, error });

      if (error) {
        console.error('Edge function error:', error);
        throw new Error(error.message || 'Failed to send payment information');
      }

      if (data?.status === 'error') {
        throw new Error(data.error || 'Failed to process payment');
      }

      // Grant premium access
      const user = await authService.getCurrentUser();
      if (user) {
        await profileService.updateUserToPremium(user.id);
        Alert.alert(
          'Success!', 
          'Your payment information has been submitted successfully! Your premium access has been granted temporarily. We will verify your payment within 24 hours.',
          [{ text: 'OK', onPress: () => router.back() }]
        );
      } else {
        Alert.alert('Authentication Error', 'Could not find user session. Please log in again.');
      }

    } catch (error) {
      console.error('Error submitting payment:', error);
      Alert.alert(
        'Submission Failed', 
        `There was an error submitting your payment: ${error.message}\n\nPlease try again or contact support if the issue persists.`,
        [{ text: 'OK' }]
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.title}>Upgrade to Premium</Text>
        <Text style={styles.subtitle}>Unlock exclusive features and take your game to the next level.</Text>

        <View style={styles.featuresContainer}>
          <Text style={styles.featuresTitle}>Premium Features:</Text>
          <View style={styles.featureItem}>
            <Ionicons name="videocam-outline" size={20} color="#a855f7" style={styles.featureIcon} />
            <Text style={styles.featureText}>Upload and showcase your skills in the Shorts section.</Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons name="stats-chart-outline" size={20} color="#a855f7" style={styles.featureIcon} />
            <Text style={styles.featureText}>Access in-depth statistics for every player on the leaderboard.</Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons name="trophy-outline" size={20} color="#a855f7" style={styles.featureIcon} />
            <Text style={styles.featureText}>Display your team's achievements and track your progress.</Text>
          </View>
        </View>

        <View style={styles.paymentContainer}>
          <Text style={styles.paymentTitle}>Payment Instructions:</Text>
          <Text style={styles.paymentText}>Transfer the payment to the following account:</Text>
          <View style={styles.accountDetails}>
            <Text style={styles.accountProvider}>Easypaisa / Nayapay / Sadapay</Text>
            <Text style={styles.accountNumber}>0331 8325446</Text>
          </View>
          <Text style={styles.paymentText}>After payment, please fill out the form below and upload a screenshot of the transaction.</Text>
        </View>

        <View style={styles.formContainer}>
          <TextInput
            style={styles.input}
            placeholder="Your Full Name"
            placeholderTextColor="#9ca3af"
            value={name}
            onChangeText={setName}
          />
          <TextInput
            style={styles.input}
            placeholder="Your Phone Number"
            placeholderTextColor="#9ca3af"
            value={phoneNumber}
            onChangeText={setPhoneNumber}
            keyboardType="phone-pad"
          />

          <TouchableOpacity style={styles.uploadButton} onPress={handleChoosePhoto}>
            <Ionicons name="cloud-upload-outline" size={24} color="#fff" />
            <Text style={styles.uploadButtonText}>{image ? 'Image Selected' : 'Upload Screenshot'}</Text>
          </TouchableOpacity>

          {image && <Text style={styles.imageSelectedText}>Image ready for upload!</Text>}

          <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
            <Text style={styles.submitButtonText}>Submit Payment</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111827',
  },
  scrollContainer: {
    padding: 20,
  },
  backButton: {
    position: 'absolute',
    top: 20,
    left: 20,
    zIndex: 1,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginTop: 40,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#d1d5db',
    textAlign: 'center',
    marginBottom: 30,
  },
  featuresContainer: {
    backgroundColor: '#1f2937',
    borderRadius: 10,
    padding: 20,
    marginBottom: 20,
  },
  featuresTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 15,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  featureIcon: {
    marginRight: 10,
  },
  featureText: {
    fontSize: 16,
    color: '#d1d5db',
    flex: 1,
  },
  paymentContainer: {
    backgroundColor: '#1f2937',
    borderRadius: 10,
    padding: 20,
    marginBottom: 20,
  },
  paymentTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 10,
  },
  paymentText: {
    fontSize: 16,
    color: '#d1d5db',
    lineHeight: 24,
  },
  accountDetails: {
    backgroundColor: '#374151',
    borderRadius: 8,
    padding: 15,
    marginVertical: 15,
    alignItems: 'center',
  },
  accountProvider: {
    fontSize: 16,
    color: '#fff',
  },
  accountNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 5,
  },
  formContainer: {
    backgroundColor: '#1f2937',
    borderRadius: 10,
    padding: 20,
  },
  input: {
    backgroundColor: '#374151',
    color: '#fff',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 8,
    fontSize: 16,
    marginBottom: 15,
  },
  uploadButton: {
    backgroundColor: '#a855f7',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
  },
  uploadButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  imageSelectedText: {
    color: '#a855f7',
    textAlign: 'center',
    marginBottom: 15,
  },
  submitButton: {
    backgroundColor: '#10b981',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default PaymentScreen;
