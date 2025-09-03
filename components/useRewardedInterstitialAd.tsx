import { useState, useEffect } from 'react';
import { Alert } from 'react-native';
import { adMobService } from '../services/admobService';

interface UseRewardedInterstitialAdProps {
  isPremium: boolean;
  onRewardEarned?: () => void;
  onAdClosed?: () => void;
}

export const useRewardedInterstitialAd = ({
  isPremium,
  onRewardEarned,
  onAdClosed,
}: UseRewardedInterstitialAdProps) => {
  const [isLoading, setIsLoading] = useState(false);

  const showRewardedAd = async () => {
    if (!adMobService.shouldShowAds(isPremium)) {
      // If user is premium, just call the reward callback directly
      onRewardEarned?.();
      return;
    }

    setIsLoading(true);
    
    try {
      const adShown = await adMobService.showRewardedInterstitialAd(isPremium);
      
      if (adShown) {
        // Ad was shown successfully, reward will be handled by the service
        onRewardEarned?.();
      } else {
        // Ad failed to show, but still give reward to non-premium users
        Alert.alert(
          'Ad Unavailable',
          'The rewarded ad is currently unavailable, but you can still proceed.',
          [
            {
              text: 'OK',
              onPress: () => onRewardEarned?.(),
            },
          ]
        );
      }
    } catch (error) {
      console.error('Error showing rewarded ad:', error);
      // Still allow the action for non-premium users even if ad fails
      Alert.alert(
        'Ad Error',
        'There was an error loading the ad, but you can still proceed.',
        [
          {
            text: 'OK',
            onPress: () => onRewardEarned?.(),
          },
        ]
      );
    } finally {
      setIsLoading(false);
      onAdClosed?.();
    }
  };

  return {
    showRewardedAd,
    isLoading,
  };
};

export default useRewardedInterstitialAd;
