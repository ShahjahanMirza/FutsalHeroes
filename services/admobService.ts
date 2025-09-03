import mobileAds, {
  BannerAd,
  BannerAdSize,
  TestIds,
  InterstitialAd,
  AdEventType,
  RewardedInterstitialAd,
  RewardedAdEventType,
  AppOpenAd,
} from 'react-native-google-mobile-ads';

// AdMob Ad Unit IDs
export const AD_UNIT_IDS = {
  BANNER: 'ca-app-pub-9887684288050967/6303717067',
  REWARDED_INTERSTITIAL: 'ca-app-pub-9887684288050967/5252675066',
  NATIVE: 'ca-app-pub-9887684288050967/8479256593',
  APP_OPEN: 'ca-app-pub-9887684288050967/8918240292',
};

// Use test ads in development
export const getAdUnitId = (adType: keyof typeof AD_UNIT_IDS, isProduction = false) => {
  if (!isProduction) {
    switch (adType) {
      case 'BANNER':
        return TestIds.BANNER;
      case 'REWARDED_INTERSTITIAL':
        return TestIds.REWARDED_INTERSTITIAL;
      case 'NATIVE':
        return TestIds.GAM_NATIVE;
      case 'APP_OPEN':
        return TestIds.APP_OPEN;
      default:
        return TestIds.BANNER;
    }
  }
  return AD_UNIT_IDS[adType];
};

class AdMobService {
  private interstitialAd: InterstitialAd | null = null;
  private rewardedInterstitialAd: RewardedInterstitialAd | null = null;
  private appOpenAd: AppOpenAd | null = null;
  private isInitialized = false;

  async initialize() {
    if (this.isInitialized) return;
    
    try {
      await mobileAds().initialize();
      this.isInitialized = true;
      console.log('AdMob initialized successfully');
      
      // Pre-load ads
      this.loadRewardedInterstitialAd();
      this.loadAppOpenAd();
    } catch (error) {
      console.error('Failed to initialize AdMob:', error);
    }
  }

  // Check if user is premium (should be called before showing any ad)
  shouldShowAds(isPremium: boolean): boolean {
    return !isPremium;
  }

  // Banner Ad Methods
  getBannerAdUnitId(isProduction = false): string {
    return getAdUnitId('BANNER', isProduction);
  }

  // Rewarded Interstitial Ad Methods
  private loadRewardedInterstitialAd() {
    const adUnitId = getAdUnitId('REWARDED_INTERSTITIAL', false);
    this.rewardedInterstitialAd = RewardedInterstitialAd.createForAdRequest(adUnitId, {
      requestNonPersonalizedAdsOnly: false,
    });

    this.rewardedInterstitialAd.addAdEventListener(RewardedAdEventType.LOADED, () => {
      console.log('Rewarded interstitial ad loaded');
    });

    this.rewardedInterstitialAd.addAdEventListener(RewardedAdEventType.EARNED_REWARD, (reward) => {
      console.log('User earned reward:', reward);
    });

    this.rewardedInterstitialAd.load();
  }

  async showRewardedInterstitialAd(isPremium: boolean): Promise<boolean> {
    if (!this.shouldShowAds(isPremium)) {
      console.log('User is premium, skipping rewarded interstitial ad');
      return false;
    }

    if (!this.rewardedInterstitialAd?.loaded) {
      console.log('Rewarded interstitial ad not loaded');
      return false;
    }

    try {
      await this.rewardedInterstitialAd.show();
      // Reload for next time
      this.loadRewardedInterstitialAd();
      return true;
    } catch (error) {
      console.error('Failed to show rewarded interstitial ad:', error);
      return false;
    }
  }

  // App Open Ad Methods
  private loadAppOpenAd() {
    const adUnitId = getAdUnitId('APP_OPEN', false);
    this.appOpenAd = AppOpenAd.createForAdRequest(adUnitId, {
      requestNonPersonalizedAdsOnly: false,
    });

    this.appOpenAd.addAdEventListener(AdEventType.LOADED, () => {
      console.log('App open ad loaded');
    });

    this.appOpenAd.addAdEventListener(AdEventType.CLOSED, () => {
      console.log('App open ad closed');
      // Reload for next time
      this.loadAppOpenAd();
    });

    this.appOpenAd.load();
  }

  async showAppOpenAd(isPremium: boolean): Promise<boolean> {
    if (!this.shouldShowAds(isPremium)) {
      console.log('User is premium, skipping app open ad');
      return false;
    }

    if (!this.appOpenAd?.loaded) {
      console.log('App open ad not loaded');
      return false;
    }

    try {
      await this.appOpenAd.show();
      return true;
    } catch (error) {
      console.error('Failed to show app open ad:', error);
      return false;
    }
  }

  // Native Ad Unit ID
  getNativeAdUnitId(isProduction = false): string {
    return getAdUnitId('NATIVE', isProduction);
  }

  // Utility method to get ad request options
  getAdRequestOptions() {
    return {
      requestNonPersonalizedAdsOnly: false,
    };
  }
}

export const adMobService = new AdMobService();
export default adMobService;
