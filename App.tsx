import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import RootNavigator from './navigation/RootNavigator';
// import { adMobService } from './services/admobService';
// import { useAppOpenAd } from './components/useAppOpenAd';

function AppContent() {
  const { user, isPremium } = useAuth();
  
  // Initialize app open ads
  // useAppOpenAd({ 
  //   isPremium: isPremium || false, 
  //   enabled: true 
  // });

  useEffect(() => {
    // Initialize AdMob when app starts
    // adMobService.initialize();
  }, []);

  return (
    <>
      <RootNavigator />
      <StatusBar style="auto" />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
