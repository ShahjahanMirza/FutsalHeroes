import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { adMobService } from '../services/admobService';

interface UseAppOpenAdProps {
  isPremium: boolean;
  enabled?: boolean;
}

export const useAppOpenAd = ({ isPremium, enabled = true }: UseAppOpenAdProps) => {
  const appState = useRef(AppState.currentState);
  const lastAdShownTime = useRef(0);
  const MIN_AD_INTERVAL = 30000; // 30 seconds minimum between app open ads

  useEffect(() => {
    if (!enabled) return;

    const handleAppStateChange = async (nextAppState: AppStateStatus) => {
      // Show app open ad when app comes to foreground
      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === 'active'
      ) {
        const now = Date.now();
        const timeSinceLastAd = now - lastAdShownTime.current;

        // Only show ad if enough time has passed and user is not premium
        if (
          timeSinceLastAd > MIN_AD_INTERVAL &&
          adMobService.shouldShowAds(isPremium)
        ) {
          try {
            const adShown = await adMobService.showAppOpenAd(isPremium);
            if (adShown) {
              lastAdShownTime.current = now;
            }
          } catch (error) {
            console.error('Error showing app open ad:', error);
          }
        }
      }

      appState.current = nextAppState;
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription?.remove();
    };
  }, [isPremium, enabled]);

  const showAppOpenAd = async () => {
    if (!adMobService.shouldShowAds(isPremium)) {
      return false;
    }

    try {
      const adShown = await adMobService.showAppOpenAd(isPremium);
      if (adShown) {
        lastAdShownTime.current = Date.now();
      }
      return adShown;
    } catch (error) {
      console.error('Error showing app open ad manually:', error);
      return false;
    }
  };

  return {
    showAppOpenAd,
  };
};

export default useAppOpenAd;
