import React from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { NativeAd, NativeAdView, HeadlineView, TaglineView, AdvertiserView, CallToActionView, IconView } from 'react-native-google-mobile-ads';
import { adMobService } from '../services/admobService';

interface AdNativeProps {
  isPremium: boolean;
  style?: any;
}

const AdNative: React.FC<AdNativeProps> = ({ isPremium, style }) => {
  // Don't render anything if user is premium
  if (!adMobService.shouldShowAds(isPremium)) {
    return null;
  }

  return (
    <View style={[styles.container, style]}>
      <Text style={styles.adLabel}>Advertisement</Text>
      <NativeAd
        unitId={adMobService.getNativeAdUnitId(false)} // Use test ads for now
        requestOptions={adMobService.getAdRequestOptions()}
        onAdLoaded={() => {
          console.log('Native ad loaded');
        }}
        onAdFailedToLoad={(error) => {
          console.error('Native ad failed to load:', error);
        }}
      >
        <NativeAdView style={styles.nativeAdView}>
          <View style={styles.adContent}>
            <View style={styles.adHeader}>
              <IconView style={styles.adIcon} />
              <View style={styles.adText}>
                <HeadlineView style={styles.adHeadline} />
                <AdvertiserView style={styles.adAdvertiser} />
              </View>
            </View>
            <TaglineView style={styles.adTagline} />
            <CallToActionView style={styles.adCallToAction} />
          </View>
        </NativeAdView>
      </NativeAd>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 12,
    marginVertical: 10,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  adLabel: {
    fontSize: 10,
    color: '#6c757d',
    textAlign: 'center',
    marginBottom: 8,
    fontWeight: '500',
  },
  nativeAdView: {
    flex: 1,
  },
  adContent: {
    flex: 1,
  },
  adHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  adIcon: {
    width: 40,
    height: 40,
    borderRadius: 4,
    marginRight: 12,
  },
  adText: {
    flex: 1,
  },
  adHeadline: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#212529',
    marginBottom: 2,
  },
  adAdvertiser: {
    fontSize: 12,
    color: '#6c757d',
  },
  adTagline: {
    fontSize: 14,
    color: '#495057',
    marginBottom: 12,
    lineHeight: 20,
  },
  adCallToAction: {
    backgroundColor: '#007bff',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
});

export default AdNative;
