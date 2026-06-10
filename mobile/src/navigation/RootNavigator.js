import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import useAuth from '../hooks/useAuth';
import AuthNavigator from './AuthNavigator';
import AppNavigator from './AppNavigator';
import SeedBrainScreen from '../screens/onboarding/SeedBrainScreen';
import useTheme from '../hooks/useTheme';

export const navigationRef = createNavigationContainerRef();

/**
 * Root Application Navigator.
 * Orchestrates navigation flows between Authentication / Onboarding stacks and
 * the protected App stack based on user credentials and onboarding status.
 *
 * Flow: Auth (Onboarding → Login/Register) → SeedBrain (post-login) → App
 * SeedBrain is now shown AFTER login so the user has auth tokens for /upload.
 */
export default function RootNavigator() {
  const { user, isLoading, onboardingComplete } = useAuth();
  const { theme } = useTheme();

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0F0F12', justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color="#6C5CE7" size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer ref={navigationRef}>
      {user ? (
        onboardingComplete ? (
          <AppNavigator />
        ) : (
          <SeedBrainScreen />
        )
      ) : (
        <AuthNavigator 
          initialRouteName={onboardingComplete ? 'Login' : 'Onboarding'} 
        />
      )}
    </NavigationContainer>
  );
}
