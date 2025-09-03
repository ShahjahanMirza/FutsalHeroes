import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Share,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';
import * as Clipboard from 'expo-clipboard';
import { createShadow } from '../utils/shadows';

interface QRGeneratorProps {
  visible: boolean;
  onClose: () => void;
  teamCode: string;
  teamName: string;
}

export default function QRGenerator({ visible, onClose, teamCode, teamName }: QRGeneratorProps) {
  const handleShare = async () => {
    try {
      await Share.share({
        message: `Join my team "${teamName}" on FutsalHeroes!\n\nTeam Code: ${teamCode}\n\nDownload the app and use this code to join our team.`,
        title: `Join ${teamName} on FutsalHeroes`,
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to share team code');
    }
  };

  const handleCopyCode = async () => {
    try {
      await Clipboard.setStringAsync(teamCode);
      Alert.alert(
        'Team Code Copied',
        `Team code "${teamCode}" has been copied to clipboard`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to copy team code to clipboard');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Team QR Code</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#374151" />
            </TouchableOpacity>
          </View>

          {/* Team Info */}
          <View style={styles.teamInfo}>
            <Text style={styles.teamName}>{teamName}</Text>
            <Text style={styles.subtitle}>Share this QR code or team code with players</Text>
          </View>

          {/* QR Code */}
          <View style={styles.qrContainer}>
            <View style={styles.qrCodeWrapper}>
              <QRCode
                value={teamCode}
                size={200}
                color="#111827"
                backgroundColor="white"
                logo={require('../assets/app_icon.png')}
                logoSize={40}
                logoBackgroundColor="white"
                logoMargin={2}
                logoBorderRadius={20}
              />
            </View>
          </View>

          {/* Team Code */}
          <View style={styles.codeContainer}>
            <Text style={styles.codeLabel}>Team Code</Text>
            <View style={styles.codeBox}>
              <Text style={styles.codeText}>{teamCode}</Text>
              <TouchableOpacity onPress={handleCopyCode} style={styles.copyButton}>
                <Ionicons name="copy-outline" size={20} color="#2563EB" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity style={styles.shareButton} onPress={handleShare}>
              <Ionicons name="share-outline" size={20} color="white" />
              <Text style={styles.shareButtonText}>Share Team Code</Text>
            </TouchableOpacity>
          </View>

          {/* Instructions */}
          <View style={styles.instructions}>
            <Text style={styles.instructionTitle}>How to join:</Text>
            <Text style={styles.instructionText}>
              1. Open FutsalHeroes app{'\n'}
              2. Go to Teams section{'\n'}
              3. Tap "Join Team"{'\n'}
              4. Scan this QR code or enter the team code
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 24,
    width: '90%',
    maxWidth: 400,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  closeButton: {
    padding: 4,
  },
  teamInfo: {
    alignItems: 'center',
    marginBottom: 24,
  },
  teamName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  qrContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  qrCodeWrapper: {
    padding: 20,
    backgroundColor: 'white',
    borderRadius: 16,
    ...createShadow({
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 8,
      elevation: 5,
    }),
  },
  codeContainer: {
    marginBottom: 24,
  },
  codeLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  codeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  codeText: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    letterSpacing: 2,
  },
  copyButton: {
    padding: 8,
  },
  actionButtons: {
    marginBottom: 24,
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 8,
  },
  shareButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  instructions: {
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 12,
  },
  instructionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  instructionText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
});