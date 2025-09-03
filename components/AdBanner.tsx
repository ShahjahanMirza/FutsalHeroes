import React from 'react';
import { View, StyleSheet } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
import { adMobService } from '../services/admobService';

interface AdBannerProps {
  isPremium: boolean;
  size?: BannerAdSize;
  style?: any;
}

const AdBanner: React.FC<AdBannerProps> = ({ 
  isPremium, 
  size = BannerAdSize.BANNER, 
  style 
}) => {
  // Don't render anything if user is premium
  if (!adMobService.shouldShowAds(isPremium)) {
    return null;
  }

  return (
    <View style={[styles.container, style]}>
      <BannerAd
        unitId={adMobService.getBannerAdUnitId(false)} // Use test ads for now
        size={size}
        requestOptions={adMobService.getAdRequestOptions()}
        onAdLoaded={() => {
          console.log('Banner ad loaded');
        }}
        onAdFailedToLoad={(error) => {
          console.error('Banner ad failed to load:', error);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f5f5f5',
    marginVertical: 10,
  },
});

export default AdBanner;
