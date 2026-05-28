import React from 'react';
import { View } from 'react-native';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import useAuth from '../hooks/useAuth';
import AuthNavigator from './AuthNavigator';
import AppNavigator from './AppNavigator';
import useTheme from '../hooks/useTheme';

export const navigationRef = createNavigationContainerRef();

/**
 * Root Application Navigator.
 * Orchestrates navigation flows between Authentication / Onboarding stacks and
 * the protected App stack based on user credentials and onboarding status.
 * Renders a blank loading state during checks to prevent screen flash.
 */
export default function RootNavigator() {
  const { user, isLoading, onboardingComplete } = useAuth();
  const { theme } = useTheme();

  if (isLoading) {
    return <View style={{ flex: 1, backgroundColor: theme.colors.background }} />;
  }

  return (
    <NavigationContainer ref={navigationRef}>
      {user ? (
        <AppNavigator />
      ) : (
        <AuthNavigator 
          initialRouteName={onboardingComplete ? 'Login' : 'Onboarding'} 
        />
      )}
    </NavigationContainer>
  );
}
